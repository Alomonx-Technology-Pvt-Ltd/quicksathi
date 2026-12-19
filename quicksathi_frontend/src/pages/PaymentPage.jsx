import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api from "../config/api";
import { Ticket, Check, X, Tag, ChevronDown, ChevronUp, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { payForBooking } from "../utils/razorpayCheckout";
import { usePaymentOptions } from "../utils/paymentOptions";

const PaymentPage = () => {
  const [searchParams] = useSearchParams();
  // Pay after service is the default; online payment shows only when the server offers it.
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const { online: onlineAvailable } = usePaymentOptions();
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const { user } = useAuth();
  const [createdBooking, setCreatedBooking] = useState(null); // booking saved on the server, awaiting payment
  const [payError, setPayError] = useState("");

  // Coupon / Offer States
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [availableOffers, setAvailableOffers] = useState([]);
  const [showOffersList, setShowOffersList] = useState(false);

  const serviceName = searchParams.get("name") || "Service";
  const packageTitle = searchParams.get("package") || "";
  const urlPrice = parseInt(searchParams.get("price") || "0", 10); // display fallback only; the server prices the booking
  const distanceKm = parseFloat(searchParams.get("distance") || "") || undefined;
  const date = searchParams.get("date") || "";

  const route = searchParams.get("route") || "";
  const distance = searchParams.get("distance") || "";

  // Extract all remaining data needed for booking
  const serviceId = searchParams.get("serviceId");
  const time = searchParams.get("time") || "";
  const address = searchParams.get("address") || "";
  const city = searchParams.get("city") || "";
  const pincode = searchParams.get("pincode") || "";
  const notes = searchParams.get("notes") || "";
  const latParam = searchParams.get("lat") || searchParams.get("pickupLat");
  const lonParam = searchParams.get("lon") || searchParams.get("pickupLon");
  const road = searchParams.get("road") || "";
  const accuracyParam = searchParams.get("accuracy");

  // One booking per checkout: remember the booking this page created (per tab), so a refresh or
  // Back/Forward shows that booking instead of creating a duplicate.
  const draftKey = `tb_checkout:${searchParams.toString()}`;
  useEffect(() => {
    let savedId;
    try {
      savedId = sessionStorage.getItem(draftKey);
    } catch {
      return; // storage blocked: nothing to restore
    }
    if (!savedId) return;
    let cancelled = false;
    api
      .get(`/bookings/${savedId}`)
      .then(({ data }) => {
        if (cancelled) return;
        if (!data || data.status === "cancelled") {
          sessionStorage.removeItem(draftKey);
          return;
        }
        setCreatedBooking(data);
        if (data.paymentMethod === "cod" || data.paymentStatus === "paid") setSuccess(true);
      })
      .catch(() => {
        if (!cancelled) sessionStorage.removeItem(draftKey);
      });
    return () => { cancelled = true; };
  }, [draftKey]);

  // Fetch active public coupons
  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const { data } = await api.get("/coupons/active");
        if (Array.isArray(data)) setAvailableOffers(data);
      } catch {
        // Silently skip if unavailable
      }
    };
    fetchOffers();
  }, []);

  // The server is the only source of price. Re-quote when the coupon changes.
  const [quoted, setQuoted] = useState(null);
  useEffect(() => {
    let cancelled = false;
    api
      .post("/bookings/quote", { serviceId, packageTitle, distanceKm, couponCode: appliedCoupon?.code || "" })
      .then(({ data }) => { if (!cancelled) setQuoted(data); })
      .catch(() => { if (!cancelled) setQuoted(null); });
    return () => { cancelled = true; };
  }, [serviceId, packageTitle, distanceKm, appliedCoupon]);

  const handleApplyCoupon = async (codeToApply) => {
    const targetCode = (codeToApply || couponInput).trim();
    if (!targetCode) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    setCouponLoading(true);
    setCouponError("");
    setCouponSuccess("");

    try {
      const { data } = await api.post("/coupons/validate", {
        code: targetCode,
        serviceId,
        packageTitle,
        distanceKm,
      });

      if (data.valid) {
        setAppliedCoupon(data.coupon);
        setDiscountAmount(data.discountAmount || 0);
        setCouponSuccess(data.savingsMessage || `Coupon '${data.coupon.code}' applied successfully!`);
        setCouponInput(data.coupon.code);
        setShowOffersList(false);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to apply coupon.";
      setCouponError(msg);
      setAppliedCoupon(null);
      setDiscountAmount(0);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponInput("");
    setCouponError("");
    setCouponSuccess("");
  };

  const price = quoted ? quoted.originalAmount : urlPrice;
  const finalAmount = Math.max(0, price - discountAmount);

  // Rentals: estimated fare, cash only, no coupons (the driver confirms the final fare).
  const rental = Boolean(quoted?.isRental);
  const rentalFare = createdBooking?.rentalFare || quoted?.rentalFare || null;
  const method = rental || !onlineAvailable ? "cod" : paymentMethod;
  // Once the booking exists its price is fixed on the server: show that and lock the coupon box.
  const locked = Boolean(createdBooking);
  const shownPrice = locked ? createdBooking.originalAmount : price;
  const shownDiscount = locked ? createdBooking.discountAmount : discountAmount;
  const shownTotal = locked ? createdBooking.amount : finalAmount;
  const shownCoupon = locked ? createdBooking.couponCode : appliedCoupon?.code;

  const handlePayment = async () => {
    setProcessing(true);
    setPayError("");

    try {
      // Create the booking once; retries pay for the same booking instead of creating duplicates.
      let booking = createdBooking;
      if (!booking) {
        const { data } = await api.post("/bookings", {
          serviceId,
          scheduledDate: date,
          scheduledTime: time,
          location: {
            address,
            city,
            pincode,
            ...(latParam ? { lat: parseFloat(latParam) } : {}),
            ...(lonParam ? { lon: parseFloat(lonParam) } : {}),
            ...(road ? { road } : {}),
            ...(accuracyParam ? { accuracy: parseFloat(accuracyParam) } : {}),
          },
          notes,
          paymentMethod: method,
          packageTitle,
          distanceKm,
          couponCode: appliedCoupon ? appliedCoupon.code : "",
        });
        booking = data;
        setCreatedBooking(data);
        try {
          sessionStorage.setItem(draftKey, data._id);
        } catch {
          // Private mode without storage: a refresh may create a second booking, as before.
        }
      }

      if (method === "razorpay") {
        const result = await payForBooking(booking, user);
        if (result.status === "paid") {
          setSuccess(true);
        } else if (result.status === "dismissed") {
          setPayError(
            (result.error ? `${result.error}. ` : "") +
              "Payment not completed. Your booking is saved. Tap Pay to try again, or finish it later from My Bookings."
          );
        } else {
          setPayError(result.error || "Payment failed. Please try again.");
        }
      } else {
        // Cash on delivery. If this booking was first created for online payment, switch it.
        if (booking.paymentMethod !== "cod") await api.post("/payments/cod-confirm", { bookingId: booking._id });
        setSuccess(true);
      }
    } catch (err) {
      console.error("Booking failed:", err);
      setPayError(err.response?.data?.message || "Failed to create booking. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  if (success) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6 pt-20"
        style={{ backgroundColor: "var(--color-bg)" }}
      >
        <div className="text-center max-w-md">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ backgroundColor: "rgba(34,197,94,0.1)" }}
          >
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#22c55e"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2
            className="text-2xl font-normal mb-3"
            style={{ fontFamily: "var(--font-display)", color: "var(--color-text-dark)" }}
          >
            Booking Confirmed!
          </h2>
          <p
            className="text-sm mb-2"
            style={{ fontFamily: "var(--font-body)", color: "var(--color-text-mid)" }}
          >
            Your booking for <strong>{serviceName}</strong> has been confirmed.
          </p>
          {appliedCoupon && (
            <p className="text-xs font-semibold text-emerald-600 mb-2">
              🎉 Coupon {appliedCoupon.code} applied: You saved ₹{discountAmount.toLocaleString()}!
            </p>
          )}
          {createdBooking?.bookingId && (
            <p className="text-xs font-semibold mb-2" style={{ fontFamily: "var(--font-body)", color: "var(--color-text-dark)" }}>
              Booking ID: {createdBooking.bookingId}
            </p>
          )}
          <p
            className="text-sm mb-8"
            style={{ fontFamily: "var(--font-body)", color: "var(--color-text-mid)" }}
          >
            {method === "cod"
              ? `Please keep ₹${shownTotal.toLocaleString()} cash ready for the service provider${rental ? " (estimate: the driver confirms the final fare)" : ""}.`
              : `Payment of ₹${shownTotal.toLocaleString()} received.`}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/my-bookings"
              className="px-6 py-3 rounded-full text-sm font-semibold no-underline"
              style={{
                fontFamily: "var(--font-body)",
                backgroundColor: "var(--color-primary)",
                color: "#fff",
              }}
            >
              View My Bookings
            </Link>
            <Link
              to="/"
              className="px-6 py-3 rounded-full text-sm font-semibold no-underline border"
              style={{
                fontFamily: "var(--font-body)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-dark)",
              }}
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen pt-24 pb-20 px-4 sm:px-8"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <div className="max-w-2xl mx-auto">
        <nav
          className="flex items-center gap-2 text-xs mb-8"
          style={{ fontFamily: "var(--font-body)" }}
        >
          <Link to="/" className="no-underline" style={{ color: "var(--color-text-mid)" }}>
            Home
          </Link>
          <span style={{ color: "var(--color-accent)" }}>/</span>
          <span style={{ color: "var(--color-text-dark)" }}>Payment</span>
        </nav>

        <h1
          className="text-2xl font-normal mb-8"
          style={{ fontFamily: "var(--font-display)", color: "var(--color-text-dark)" }}
        >
          Choose Payment Method
        </h1>

        {/* ── Order Summary ── */}
        <div
          className="rounded-2xl p-6 mb-6 border"
          style={{ backgroundColor: "var(--color-bg-white)", borderColor: "var(--color-border)" }}
        >
          <h3
            className="text-sm font-semibold uppercase tracking-wider mb-4"
            style={{ fontFamily: "var(--font-body)", color: "var(--color-text-muted)" }}
          >
            Order Summary
          </h3>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-sm" style={{ fontFamily: "var(--font-body)" }}>
              <span style={{ color: "var(--color-text-mid)" }}>{serviceName}</span>
              <span style={{ color: "var(--color-text-dark)" }}>₹{shownPrice.toLocaleString()}</span>
            </div>
            {packageTitle && (
              <div className="flex justify-between text-sm" style={{ fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--color-text-mid)" }}>Package</span>
                <span style={{ color: "var(--color-text-dark)" }}>{packageTitle}</span>
              </div>
            )}
            {route && (
              <div className="flex justify-between text-sm" style={{ fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--color-text-mid)" }}>Route</span>
                <span className="font-semibold text-right" style={{ color: "var(--color-text-dark)" }}>
                  {route}
                </span>
              </div>
            )}
            {distance && (
              <div className="flex justify-between text-sm" style={{ fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--color-text-mid)" }}>Distance</span>
                <span className="font-bold" style={{ color: "#16a34a" }}>
                  {distance}
                </span>
              </div>
            )}
            {rentalFare?.extraKmRate > 0 && (
              <div className="flex justify-between gap-3 text-sm" style={{ fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--color-text-mid)" }}>Package covers</span>
                <span className="text-right" style={{ color: "var(--color-text-dark)" }}>
                  {rentalFare.includedKm} km, then ₹{rentalFare.extraKmRate}/km
                </span>
              </div>
            )}
            {rentalFare?.extraKm > 0 && (
              <div className="flex justify-between gap-3 text-sm" style={{ fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--color-text-mid)" }}>
                  Extra {rentalFare.extraKm} km × ₹{rentalFare.extraKmRate}
                </span>
                <span style={{ color: "var(--color-text-dark)" }}>₹{rentalFare.extraCharge.toLocaleString()}</span>
              </div>
            )}
            {date && (
              <div className="flex justify-between text-sm" style={{ fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--color-text-mid)" }}>Date</span>
                <span style={{ color: "var(--color-text-dark)" }}>{date}</span>
              </div>
            )}

            {/* Discount line if applied */}
            {shownCoupon && shownDiscount > 0 && (
              <div
                className="flex justify-between text-sm font-medium pt-2 text-emerald-600"
                style={{ fontFamily: "var(--font-body)" }}
              >
                <span className="flex items-center gap-1">
                  <Tag size={13} />
                  <span>Coupon ({shownCoupon})</span>
                </span>
                <span>-₹{shownDiscount.toLocaleString()}</span>
              </div>
            )}

            <div
              className="flex justify-between text-lg font-bold pt-3 mt-2"
              style={{ borderTop: "1px solid var(--color-border)", fontFamily: "var(--font-display)" }}
            >
              <span style={{ color: "var(--color-text-dark)" }}>{rental ? "Estimated fare" : "Total"}</span>
              <div className="text-right">
                {shownCoupon && shownDiscount > 0 && (
                  <span className="text-xs line-through text-slate-400 mr-2">
                    ₹{shownPrice.toLocaleString()}
                  </span>
                )}
                <span style={{ color: "var(--color-primary)" }}>₹{shownTotal.toLocaleString()}</span>
              </div>
            </div>
            {rental && (
              <p className="text-xs m-0 mt-1" style={{ fontFamily: "var(--font-body)", color: "var(--color-text-mid)" }}>
                The driver confirms the final fare at the end of the trip. Pay in cash.
              </p>
            )}
          </div>
        </div>

        {/* ── Offers & Promo Code Box ── (not for rentals; frozen once the booking exists) */}
        {!rental && (
        <div
          className="rounded-2xl p-5 mb-8 border transition-all"
          style={{ backgroundColor: "var(--color-bg-white)", borderColor: "var(--color-border)", ...(locked ? { opacity: 0.6, pointerEvents: "none" } : {}) }}
          aria-disabled={locked}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Ticket size={18} className="text-blue-600" />
              <span className="text-sm font-semibold" style={{ color: "var(--color-text-dark)" }}>
                Coupons & Offers
              </span>
            </div>
            {availableOffers.length > 0 && (
              <button
                type="button"
                onClick={() => setShowOffersList(!showOffersList)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 bg-transparent border-0 cursor-pointer flex items-center gap-1"
              >
                <span>{showOffersList ? "Hide Offers" : "View Offers"}</span>
                {showOffersList ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>

          {appliedCoupon ? (
            /* Applied Coupon Chip */
            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-2">
                <Check size={16} className="text-emerald-600" />
                <div>
                  <p className="text-xs font-bold text-emerald-800 m-0">
                    {appliedCoupon.code} Applied!
                  </p>
                  <p className="text-[11px] text-emerald-600 m-0">
                    You saved ₹{discountAmount.toLocaleString()} on this order
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="text-xs font-semibold text-red-600 hover:text-red-700 bg-transparent border-0 cursor-pointer flex items-center gap-1"
              >
                <X size={14} />
                <span>Remove</span>
              </button>
            </div>
          ) : (
            /* Coupon Input Field */
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Enter promo / coupon code"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyCoupon();
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm uppercase font-mono tracking-wider outline-none border transition-all"
                  style={{
                    borderColor: couponError ? "#ef4444" : "var(--color-border)",
                    backgroundColor: "transparent",
                    color: "var(--color-text-dark)",
                  }}
                />
              </div>

              <button
                type="button"
                disabled={couponLoading || !couponInput.trim()}
                onClick={() => handleApplyCoupon()}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 border-0 cursor-pointer disabled:opacity-50 transition-transform active:scale-95"
              >
                {couponLoading ? "Checking..." : "Apply"}
              </button>
            </div>
          )}

          {/* Feedback messages */}
          {couponError && (
            <div className="flex items-start gap-1.5 mt-2.5 text-xs text-red-600 font-medium">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>{couponError}</span>
            </div>
          )}
          {couponSuccess && !appliedCoupon && (
            <p className="text-xs text-emerald-600 font-medium mt-2 m-0">{couponSuccess}</p>
          )}

          {/* Available Offers List Collapsible */}
          {showOffersList && availableOffers.length > 0 && (
            <div className="mt-4 pt-3 border-t space-y-2.5" style={{ borderColor: "var(--color-border)" }}>
              <p className="text-xs font-semibold text-slate-500 m-0">Available Coupons:</p>
              {availableOffers.map((offer) => (
                <div
                  key={offer._id || offer.code}
                  className="p-3 rounded-xl border flex items-center justify-between gap-3 bg-slate-50/60"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-blue-100 text-blue-700">
                        {offer.code}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {offer.discountType === "percentage" ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 mb-0 line-clamp-1">{offer.title}</p>
                    {offer.minOrderAmount > 0 && (
                      <p className="text-[10.5px] text-slate-400 mt-0.5 mb-0">
                        Min. order ₹{offer.minOrderAmount.toLocaleString()} • 1 use per user
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApplyCoupon(offer.code)}
                    disabled={couponLoading || (appliedCoupon && appliedCoupon.code === offer.code)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors bg-white hover:bg-blue-50 text-blue-600 border-blue-200"
                  >
                    {appliedCoupon && appliedCoupon.code === offer.code ? "Applied" : "Apply"}
                  </button>
                </div>
              ))}
            </div>
          )}
          {locked && (
            <p className="text-xs mt-3 mb-0" style={{ color: "var(--color-text-mid)" }}>
              The price is fixed for this booking. To use a different coupon, cancel it from My Bookings and book again.
            </p>
          )}
        </div>
        )}

        {/* ── Payment Methods ── */}
        <div className="flex flex-col gap-4 mb-8">
          {/* Razorpay: only when the server offers online payment */}
          {!rental && onlineAvailable && (
          <button
            onClick={() => setPaymentMethod("razorpay")}
            className="text-left p-5 rounded-2xl border cursor-pointer transition-all duration-200"
            style={{
              backgroundColor: paymentMethod === "razorpay" ? "rgba(26,64,139,0.04)" : "var(--color-bg-white)",
              borderColor: paymentMethod === "razorpay" ? "#1a408b" : "var(--color-border)",
              boxShadow: paymentMethod === "razorpay" ? "0 0 0 2px rgba(26,64,139,0.15)" : "none",
            }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: "#1a408b" }}>
                <span className="text-white text-xl">💳</span>
              </div>
              <div className="flex-1">
                <p
                  className="text-sm font-semibold m-0"
                  style={{ fontFamily: "var(--font-body)", color: "var(--color-text-dark)" }}
                >
                  Pay Online (Razorpay)
                </p>
                <p
                  className="text-xs m-0 mt-1"
                  style={{ fontFamily: "var(--font-body)", color: "var(--color-text-mid)" }}
                >
                  UPI, Credit/Debit Card, Net Banking, Wallets
                </p>
              </div>
              <div
                className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                style={{ borderColor: paymentMethod === "razorpay" ? "#1a408b" : "var(--color-border)" }}
              >
                {paymentMethod === "razorpay" && (
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#1a408b" }} />
                )}
              </div>
            </div>
          </button>
          )}

          {/* COD */}
          <button
            onClick={() => setPaymentMethod("cod")}
            className="text-left p-5 rounded-2xl border cursor-pointer transition-all duration-200"
            style={{
              backgroundColor: method === "cod" ? "rgba(34,197,94,0.04)" : "var(--color-bg-white)",
              borderColor: method === "cod" ? "#22c55e" : "var(--color-border)",
              boxShadow: method === "cod" ? "0 0 0 2px rgba(34,197,94,0.15)" : "none",
            }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: "#22c55e" }}>
                <span className="text-white text-xl">💵</span>
              </div>
              <div className="flex-1">
                <p
                  className="text-sm font-semibold m-0"
                  style={{ fontFamily: "var(--font-body)", color: "var(--color-text-dark)" }}
                >
                  Pay after service
                </p>
                <p
                  className="text-xs m-0 mt-1"
                  style={{ fontFamily: "var(--font-body)", color: "var(--color-text-mid)" }}
                >
                  {rental ? "Pay the driver in cash at the end of the trip" : "Pay in cash once the work is done"}
                </p>
              </div>
              <div
                className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                style={{ borderColor: method === "cod" ? "#22c55e" : "var(--color-border)" }}
              >
                {method === "cod" && (
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#22c55e" }} />
                )}
              </div>
            </div>
          </button>
        </div>

        {payError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl p-3 text-sm"
            style={{ backgroundColor: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca" }}
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{payError}</span>
          </div>
        )}

        <button
          onClick={handlePayment}
          disabled={processing}
          className="w-full py-4 rounded-2xl text-base font-semibold border-0 cursor-pointer transition-all duration-200 hover:opacity-90"
          style={{
            fontFamily: "var(--font-body)",
            backgroundColor: "var(--color-primary)",
            color: "#fff",
            boxShadow: "0 4px 20px rgba(11,79,216,0.25)",
            opacity: processing ? 0.7 : 1,
          }}
        >
          {processing
            ? "Processing..."
            : method === "razorpay"
            ? `Pay ₹${shownTotal.toLocaleString()}`
            : `Confirm booking · pay ₹${shownTotal.toLocaleString()}${rental ? " (est.)" : ""} after service`}
        </button>
      </div>
    </div>
  );
};

export default PaymentPage;
