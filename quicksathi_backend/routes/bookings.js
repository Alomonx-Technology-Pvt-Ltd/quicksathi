import { Router } from "express";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Service from "../models/Service.js";
import Notification from "../models/Notification.js";
import { quote, redeemCoupon, releaseCoupon, releaseCouponIfUnpaid, assertFutureSlot, isRental, PricingError } from "../services/pricing.js";
import { changeStatus, saveBooking, BookingStateError } from "../services/bookingStatus.js";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/admin.js";
import { sendBookingConfirmationEmail, sendBookingStatusEmail } from "../services/emailService.js";
import { onlinePaymentsEnabled, ONLINE_PAYMENTS_OFF_MESSAGE } from "../config/payments.js";

const router = Router();

/**
 * Safely cast a value to ObjectId. Returns ObjectId or undefined.
 */
function toObjectId(val) {
  if (!val) return undefined;
  if (val instanceof mongoose.Types.ObjectId) return val;
  if (mongoose.Types.ObjectId.isValid(val)) return new mongoose.Types.ObjectId(val);
  return undefined;
}

// POST /api/bookings/quote — price a booking exactly as creation would (no side effects).
router.post("/quote", protect, async (req, res) => {
  try {
    const q = await quote({ ...pickQuoteInput(req.body), userId: req.user._id });
    res.json({
      originalAmount: q.originalAmount,
      discountAmount: q.discountAmount,
      amount: q.amount,
      packageTitle: q.pkg?.title || "",
      isRental: isRental(q.service),
      rentalFare: q.rentalFare,
      coupon: q.coupon ? { code: q.coupon.code, title: q.coupon.title } : null,
    });
  } catch (error) {
    if (error instanceof PricingError) return res.status(error.status).json({ message: error.message, ...error.extra });
    res.status(500).json({ message: error.message });
  }
});

const pickQuoteInput = (body = {}) => ({
  serviceId: body.serviceId,
  packageIndex: body.packageIndex,
  packageTitle: body.packageTitle,
  distanceKm: body.distanceKm,
  couponCode: body.couponCode,
});

// POST /api/bookings — Create a booking. The price is computed here from the catalog;
// any `amount` sent by the client is ignored.
router.post("/", protect, async (req, res) => {
  let redeemed = null;
  try {
    const { scheduledDate, scheduledTime, location, notes, paymentMethod } = req.body;

    if (!paymentMethod || !["razorpay", "cod"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Payment method must be 'razorpay' or 'cod'" });
    }
    if (paymentMethod === "razorpay" && !onlinePaymentsEnabled()) {
      return res.status(400).json({ message: ONLINE_PAYMENTS_OFF_MESSAGE });
    }
    const parsedDate = assertFutureSlot(scheduledDate, scheduledTime);

    const q = await quote({ ...pickQuoteInput(req.body), userId: req.user._id });
    const { service, pkg, coupon } = q;
    // Rentals: estimated fare, confirmed by the provider and paid in cash (owner decision 2026-10-11).
    if (isRental(service) && paymentMethod !== "cod") {
      return res.status(400).json({ message: "Rentals are paid in cash once the driver confirms the final fare." });
    }
    // Razorpay can't take less than ₹1: a coupon that covers the whole price means "pay after service".
    if (paymentMethod === "razorpay" && q.amount < 1) {
      return res.status(400).json({ message: "Nothing to pay online for this booking. Choose pay after service." });
    }

    const bookingObjectId = new mongoose.Types.ObjectId();
    if (coupon && q.discountAmount > 0) {
      const ok = await redeemCoupon(coupon, { userId: req.user._id, bookingId: bookingObjectId, discountApplied: q.discountAmount });
      if (!ok) return res.status(400).json({ message: "This coupon can't be used (already redeemed or fully used)." });
      redeemed = coupon._id;
    }

    let booking;
    try {
      booking = await Booking.create({
        _id: bookingObjectId,
        user: req.user._id,
        service: service._id,
        provider: toObjectId(service.provider),
        serviceName: service.name,
        packageTitle: pkg?.title || "",
        // Allotted time for the live timer comes from the catalog, never from the request.
        durationMinutes: pkg?.durationMinutes || service.durationMinutes || 60,
        scheduledDate: parsedDate,
        scheduledTime,
        location,
        notes,
        originalAmount: q.originalAmount,
        rentalFare: q.rentalFare || undefined,
        amount: q.amount,
        couponCode: coupon && q.discountAmount > 0 ? coupon.code : "",
        discountAmount: q.discountAmount,
        paymentMethod,
        fareConfirmed: !isRental(service),
        // Money is never marked received at creation. Online payments become "paid" only via
        // verified Razorpay confirmation (see routes/payments.js).
        paymentStatus: "pending",
        status: "pending",
      });
    } catch (err) {
      if (redeemed) await releaseCoupon(redeemed, bookingObjectId);
      throw err;
    }

    // Send confirmation email asynchronously (does not block HTTP response)
    if (req.user?.email) {
      sendBookingConfirmationEmail({
        to: req.user.email,
        name: req.user.name,
        booking,
      }).catch((err) => console.error("Email notification error:", err?.message || err));
    }

    res.status(201).json(customerView(booking));
  } catch (error) {
    if (error instanceof PricingError) return res.status(error.status).json({ message: error.message, ...error.extra });
    console.error("Booking creation error:", error);
    res.status(500).json({ message: error.message });
  }
});

// The doorstep start code is shown to the customer only while the job is confirmed and not yet started.
function customerView(booking) {
  const out = booking.toObject();
  if (out.status !== "confirmed") delete out.startOtp;
  delete out.startOtpAttempts;
  return out;
}

// GET /api/bookings — Get current user's bookings
router.get("/", protect, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const bookings = await Booking.find(filter)
      .select("+startOtp")
      .populate("service", "name thumbnail startingPrice slug")
      .populate("provider", "businessName phone email")
      .sort("-createdAt");

    res.json(bookings.map(customerView));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/bookings/:id — Get single booking
router.get("/:id", protect, async (req, res) => {
  try {
    // ── Validate ObjectId to avoid CastError ──
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID format" });
    }

    const booking = await Booking.findById(req.params.id)
      .select("+startOtp")
      .populate("service")
      .populate("user", "name email phone");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Only allow owner or admin to view
    const isOwner = booking.user._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const out = customerView(booking);
    if (!isOwner) delete out.startOtp; // the start code is for the customer only
    res.json(out);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/bookings/:id/cancel — Cancel a booking
router.patch("/:id/cancel", protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID format" });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Customers can only cancel before the job starts; admins can also cancel a job in progress.
    changeStatus(booking, "cancelled", {
      actorId: req.user._id,
      role: req.user.role === "admin" ? "admin" : "customer",
      reason: req.body?.reason,
    });
    await saveBooking(booking);
    await releaseCouponIfUnpaid(booking);

    // Create In-Website Notification
    try {
      await Notification.create({
        recipient: booking.user,
        title: "Booking Cancelled ❌",
        message: `Your booking ${booking.bookingId || "request"} has been cancelled by ${booking.cancelledBy}. Reason: ${booking.cancelReason || "No reason specified"}`,
        type: "booking",
      });
    } catch (notifError) {
      console.error("Failed to create cancellation notification:", notifError);
    }

    // Send cancellation email notification asynchronously
    (async () => {
      try {
        const bookedUser = await User.findById(booking.user).select("name email");
        if (bookedUser?.email) {
          await sendBookingStatusEmail({
            to: bookedUser.email,
            name: bookedUser.name,
            booking,
            status: "cancelled",
          });
        }
      } catch (emailErr) {
        console.error("Booking cancellation email error:", emailErr?.message || emailErr);
      }
    })();

    res.json(booking);
  } catch (error) {
    if (error instanceof BookingStateError) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: error.message });
  }
});

// Admin-only status change shared by PATCH /api/bookings/:id/status and PATCH /api/admin/bookings/:id/status.
// Providers use PATCH /api/providers/bookings/:id/status, which is scoped to their own bookings.
export const adminUpdateBookingStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID format" });
    }
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const status = req.body?.status;
    changeStatus(booking, status, { actorId: req.user._id, role: "admin", reason: req.body?.reason });
    await saveBooking(booking);
    await releaseCouponIfUnpaid(booking);

    try {
      await Notification.create({
        recipient: booking.user,
        title: `Booking Update: ${status.toUpperCase()} 🔄`,
        message: `The status of your booking ${booking.bookingId || ""} for ${booking.serviceName} has been updated to "${status}".`,
        type: "booking",
      });
    } catch (notifError) {
      console.error("Failed to create status update notification:", notifError);
    }

    (async () => {
      try {
        const bookedUser = await User.findById(booking.user).select("name email");
        if (bookedUser?.email) {
          await sendBookingStatusEmail({ to: bookedUser.email, name: bookedUser.name, booking, status });
        }
      } catch (emailErr) {
        console.error("Booking status email error:", emailErr?.message || emailErr);
      }
    })();

    res.json(booking);
  } catch (error) {
    if (error instanceof BookingStateError) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: error.message });
  }
};
router.patch("/:id/status", protect, adminOnly, adminUpdateBookingStatus);

export default router;
