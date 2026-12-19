// Server-authoritative pricing. The client never sends an amount; everything here is derived
// from the catalog (Service) and the coupon store.
import mongoose from "mongoose";
import Service from "../models/Service.js";
import Category from "../models/Category.js";
import Coupon from "../models/Coupon.js";

export class PricingError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MAX_RENTAL_KM = 3000;
// A rental priced by package (no per-km rate) has no distance to cap the final fare with: allow up to
// this multiple of the booked estimate (extra hours/km), which still catches an extra zero typed by mistake.
const PACKAGE_RENTAL_FARE_MULTIPLE = 3;

/** Resolve a serviceId given as ObjectId, slug or exact name. Public-visible services only. */
export async function resolveService(serviceId) {
  if (!serviceId || typeof serviceId !== "string") return null;
  const visible = { available: true, approvalStatus: "approved" };

  if (mongoose.Types.ObjectId.isValid(serviceId)) {
    const byId = await Service.findOne({ _id: serviceId, ...visible });
    if (byId) return byId;
  }
  return Service.findOne({
    ...visible,
    $or: [
      { slug: serviceId.toLowerCase() },
      { name: { $regex: new RegExp(`^${escapeRegex(serviceId)}$`, "i") } },
    ],
  });
}

/**
 * Rental package fare, the way Indian cab sites quote it: the package price covers `includedKm`;
 * every km beyond that costs `extraKmRate`. Without a distance (no route yet) the estimate is the
 * package price. The distance is client-reported, so this is an ESTIMATE: the provider confirms the
 * final fare and the customer pays cash (see confirmFare in bookingStatus.js).
 */
export function rentalPackageFare(pkg, distanceKm) {
  const km = Number(distanceKm) > 0 ? Math.min(Number(distanceKm), MAX_RENTAL_KM) : 0;
  const includedKm = pkg.includedKm > 0 ? pkg.includedKm : 0;
  const extraKmRate = pkg.extraKmRate > 0 ? pkg.extraKmRate : 0;
  const extraKm = extraKmRate > 0 ? Math.max(0, Math.ceil(km - includedKm)) : 0;
  const extraCharge = extraKm * extraKmRate;
  return { baseFare: pkg.price, includedKm, extraKmRate, distanceKm: km, extraKm, extraCharge, total: pkg.price + extraCharge };
}

/**
 * Catalog price for the chosen package. Rentals add extra-km charges to their package; a rental with
 * no packages at all is priced per km (`perKmRate`) from the route distance.
 */
export function basePriceFor(service, { packageIndex, packageTitle, distanceKm } = {}) {
  const packages = service.packages || [];
  let pkg = null;

  const idx = Number.isInteger(Number(packageIndex)) && packageIndex !== "" && packageIndex != null ? Number(packageIndex) : null;
  if (idx !== null && packages[idx]) pkg = packages[idx];
  else if (typeof packageTitle === "string" && packageTitle) pkg = packages.find((p) => p.title === packageTitle) || null;

  // startingPrice is only the price of a service WITHOUT packages; a packaged service is booked as one
  // of its packages, otherwise the booking would have no package at a "from" price.
  if (packages.length && !pkg) {
    throw new PricingError(400, "Choose one of this service's packages");
  }

  let price;
  let rentalFare = null;
  const km = Number(distanceKm);
  if (isRental(service) && pkg) {
    rentalFare = rentalPackageFare(pkg, km);
    price = rentalFare.total;
  } else if (isRental(service) && service.perKmRate > 0 && km > 0) {
    price = Math.round(Math.min(km, MAX_RENTAL_KM) * service.perKmRate);
  } else {
    price = pkg ? pkg.price : service.startingPrice;
  }
  if (!Number.isFinite(price) || price <= 0) {
    throw new PricingError(400, "This service has no bookable price");
  }
  return { price, pkg, rentalFare };
}

export const isRental = (service) => service?.serviceMode === "RENTAL";

/**
 * Highest final fare a provider/admin may confirm for a rental, to catch typos (never 0: confirmFare
 * rejects a missing cap):
 * - package with an extra-km rate: the package plus extra km up to the trip limit;
 * - rental without packages: the per-km rate over the trip limit;
 * - otherwise a multiple of the booking's estimate (extra hours, tolls).
 */
export function maxRentalFare(service, booking) {
  const fare = booking?.rentalFare;
  if (fare?.extraKmRate > 0) {
    return Math.round(fare.baseFare + Math.max(0, MAX_RENTAL_KM - (fare.includedKm || 0)) * fare.extraKmRate);
  }
  if (!service?.packages?.length && service?.perKmRate > 0) return Math.round(MAX_RENTAL_KM * service.perKmRate);
  const estimate = booking?.originalAmount || booking?.amount || 0;
  return Math.round(estimate * PACKAGE_RENTAL_FARE_MULTIPLE);
}

/**
 * A service in a category that is inactive or marked Coming Soon is listed but not bookable.
 * The frontend hides its Book buttons; this is the rule for direct links and API calls.
 */
async function assertCategoryBookable(service) {
  const category = await Category.findById(service.category).select("name active comingSoon").lean();
  if (!category || category.active === false) {
    throw new PricingError(409, "This service isn't available for booking right now.");
  }
  if (category.comingSoon) {
    throw new PricingError(409, `${category.name} is coming soon. Booking isn't open yet.`, { comingSoon: true });
  }
}

export function discountFor(coupon, basePrice) {
  let discount;
  if (coupon.discountType === "percentage") {
    discount = Math.round((basePrice * Math.min(coupon.discountValue, 100)) / 100);
    if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) discount = coupon.maxDiscountAmount;
  } else {
    discount = Math.min(coupon.discountValue, basePrice);
  }
  return Math.max(0, Math.min(discount, basePrice));
}

/** Returns an error message if the coupon can't be used by this user on this price, else null. */
export function couponProblem(coupon, { userId, basePrice, now = new Date() }) {
  if (!coupon.isActive) return "This coupon is currently inactive or disabled.";
  if (coupon.validFrom && new Date(coupon.validFrom) > now) return "This coupon is not valid yet.";
  if (coupon.validUntil && new Date(coupon.validUntil) < now) return "This coupon has expired.";
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return "This coupon has reached its maximum usage limit.";
  }
  if (coupon.usedBy?.some((e) => e.user && String(e.user) === String(userId))) {
    return "You have already used this coupon code. Each coupon can only be applied once per user.";
  }
  if (coupon.minOrderAmount && basePrice < coupon.minOrderAmount) {
    return `Minimum booking amount of ₹${coupon.minOrderAmount.toLocaleString("en-IN")} required to use this coupon.`;
  }
  return null;
}

/**
 * Price a booking request. Throws PricingError (4xx) for unknown service / bad coupon.
 * Pure read: nothing is redeemed here.
 */
export async function quote({ serviceId, packageIndex, packageTitle, distanceKm, couponCode, userId }) {
  const service = await resolveService(serviceId);
  if (!service) throw new PricingError(404, "Service not found");
  await assertCategoryBookable(service);

  const { price: originalAmount, pkg, rentalFare } = basePriceFor(service, { packageIndex, packageTitle, distanceKm });

  let coupon = null;
  let discountAmount = 0;
  const code = typeof couponCode === "string" ? couponCode.trim().toUpperCase() : "";
  if (code) {
    if (isRental(service)) throw new PricingError(400, "Coupons don't apply to rentals.");
    coupon = await Coupon.findOne({ code });
    if (!coupon) throw new PricingError(400, "Invalid coupon code.");
    const problem = couponProblem(coupon, { userId, basePrice: originalAmount });
    if (problem) throw new PricingError(400, problem, { alreadyUsed: /already used/.test(problem) });
    discountAmount = discountFor(coupon, originalAmount);
  }

  return { service, pkg, rentalFare, coupon, originalAmount, discountAmount, amount: originalAmount - discountAmount };
}

/**
 * Atomically redeem a coupon for a user. Returns true on success, false if it was used up /
 * already redeemed by this user in the meantime (concurrent request).
 */
export async function redeemCoupon(coupon, { userId, bookingId, discountApplied }) {
  const updated = await Coupon.findOneAndUpdate(
    {
      _id: coupon._id,
      isActive: true,
      "usedBy.user": { $ne: userId },
      $or: [{ usageLimit: null }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }],
    },
    { $inc: { usedCount: 1 }, $push: { usedBy: { user: userId, bookingId, discountApplied, usedAt: new Date() } } },
    { new: true }
  );
  return Boolean(updated);
}

export async function releaseCoupon(couponId, bookingId) {
  await Coupon.updateOne({ _id: couponId, "usedBy.bookingId": bookingId }, { $inc: { usedCount: -1 }, $pull: { usedBy: { bookingId } } });
}

/**
 * Give the coupon back when a booking is cancelled before any money was collected
 * (unpaid online booking, or cash job cancelled before the visit). Paid/refunded bookings keep it.
 */
export async function releaseCouponIfUnpaid(booking) {
  if (booking.status !== "cancelled") return;
  if (!["pending", "failed"].includes(booking.paymentStatus)) return;
  await Coupon.updateOne(
    { "usedBy.bookingId": booking._id },
    { $inc: { usedCount: -1 }, $pull: { usedBy: { bookingId: booking._id } } }
  );
}

// ── Scheduling (Asia/Kolkata) ──────────────────────────────────────────────

const ist = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function istParts(date) {
  const p = Object.fromEntries(ist.formatToParts(date).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** Throws PricingError(400) unless the slot is today-or-later (and not already past, when today). */
export function assertFutureSlot(scheduledDate, scheduledTime, now = new Date()) {
  const date = new Date(scheduledDate);
  if (!scheduledDate || Number.isNaN(date.getTime())) {
    throw new PricingError(400, "A valid scheduled date is required (e.g. 2025-12-31)");
  }
  const today = istParts(now);
  const wanted = istParts(date);
  if (wanted.day < today.day) throw new PricingError(400, "The scheduled date is in the past");

  if (wanted.day === today.day && typeof scheduledTime === "string") {
    const m = scheduledTime.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
    if (m) {
      let h = Number(m[1]);
      if (m[3]) h = (h % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0);
      if (h * 60 + Number(m[2]) <= today.minutes) throw new PricingError(400, "The scheduled time has already passed");
    }
  }
  return date;
}
