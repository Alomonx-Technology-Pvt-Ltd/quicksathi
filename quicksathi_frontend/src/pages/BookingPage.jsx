import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLocation } from "../context/LocationContext";
import api from "../config/api";
import { rentalEstimate } from "../utils/booking";
import LocationSearch from "../components/carRental/LocationSearch";
import RouteMap from "../components/carRental/RouteMap";
import {
  Navigation,
  MapPin,
  CalendarDays,
  Clock,
  Route,
  IndianRupee,
  ShieldCheck,
  CheckCircle2,
  Car,
  Crosshair,
  Loader2,
} from "lucide-react";

const BookingPage = () => {
  const { serviceId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const serviceName = searchParams.get("name") || "Service";
  const packageTitle = searchParams.get("package") || "";
  const initialPrice = parseInt(searchParams.get("price") || "0", 10);
  const initialRoute = searchParams.get("route") || "";
  const initialPickup = searchParams.get("pickup") || "";
  const initialDropoff = searchParams.get("dropoff") || "";

  // Service details from backend if available
  const [service, setService] = useState(null);
  const [loadingService, setLoadingService] = useState(false);

  // Rental identification — uses word-boundary regex to avoid false positives (e.g. "Care" ≠ "car")
  const RENTAL_KEYWORDS = /\b(rental|car|cab|taxi|bike|vehicle)\b/i;
  const isRentalParam =
    searchParams.has("route") ||
    searchParams.has("distance") ||
    RENTAL_KEYWORDS.test(serviceName);

  const [isRental, setIsRental] = useState(isRentalParam);

  // ── Standard form data (for non-rental services) ──
  const [formData, setFormData] = useState({
    date: searchParams.get("date") || "",
    time: searchParams.get("time") || "",
    address: searchParams.get("address") || "",
    city: searchParams.get("city") || "",
    pincode: searchParams.get("pincode") || "",
    notes: searchParams.get("notes") || "",
  });

  // ── Auto-fill from user profile (saved address) ──
  useEffect(() => {
    if (!isAuthenticated) return;
    const autoFill = async () => {
      try {
        const { data } = await api.get("/auth/me");
        const u = data.user;
        setFormData((prev) => ({
          ...prev,
          address: prev.address || u.address || "",
          city: prev.city || u.city || "",
          pincode: prev.pincode || u.pincode || "",
        }));
      } catch {
        // Profile fetch failed — no auto-fill, that's fine
      }
    };
    autoFill();
  }, [isAuthenticated]);

  // ── Route & Map state (for vehicle rental services) ──
  const [pickup, setPickup] = useState(
    searchParams.get("pickupLat") && searchParams.get("pickupLon")
      ? {
          lat: parseFloat(searchParams.get("pickupLat")),
          lon: parseFloat(searchParams.get("pickupLon")),
          name: initialPickup,
          shortName: initialPickup,
        }
      : null
  );
  const [dropoff, setDropoff] = useState(
    searchParams.get("dropoffLat") && searchParams.get("dropoffLon")
      ? {
          lat: parseFloat(searchParams.get("dropoffLat")),
          lon: parseFloat(searchParams.get("dropoffLon")),
          name: initialDropoff,
          shortName: initialDropoff,
        }
      : null
  );
  const [pickupName, setPickupName] = useState(initialPickup);
  const [dropoffName, setDropoffName] = useState(initialDropoff);
  const [routeInfo, setRouteInfo] = useState(
    searchParams.get("distanceKm")
      ? {
          distanceKm: parseInt(searchParams.get("distanceKm"), 10),
          durationMin: Math.round(
            (parseInt(searchParams.get("distanceKm"), 10) / 45) * 60
          ),
        }
      : null
  );

  const [error, setError] = useState("");
  const [gpsCoords, setGpsCoords] = useState(null);

  const { detectExactLocation, detecting } = useLocation();

  // Auto-detect exact street/road/gully address for standard booking
  const handleAutoDetectAddress = async () => {
    const loc = await detectExactLocation(true);
    if (loc) {
      setFormData((prev) => ({
        ...prev,
        address: loc.street || loc.fullLocation,
        city: loc.city || prev.city,
        pincode: loc.pincode || prev.pincode,
      }));
      setGpsCoords({
        lat: loc.lat,
        lon: loc.lon,
        accuracy: loc.accuracy,
        road: loc.road,
      });
    }
  };

  // Fetch service from backend to confirm rental status and its packages
  useEffect(() => {
    if (!serviceId) return;
    const fetchServiceData = async () => {
      try {
        setLoadingService(true);
        const { data } = await api.get(`/services/${serviceId}`);
        if (data) {
          setService(data);
          const rentalDetected = data.serviceMode === "RENTAL";

          if (rentalDetected) setIsRental(true);
        }
      } catch {
        // Fallback: rely on query params and serviceName heuristics
      } finally {
        setLoadingService(false);
      }
    };
    fetchServiceData();
  }, [serviceId]);

  // Route calculation callback from RouteMap
  const handleRouteCalculated = useCallback((info) => {
    setRouteInfo(info);
  }, []);

  // Rentals: the chosen package covers its included km; extra km are added at the package rate.
  // A rental without packages is priced per km. The payment page shows the server's quote.
  const distanceKm = routeInfo?.distanceKm || 0;
  const rentalPkg = service?.packages?.find((p) => p.title === packageTitle) || null;
  const rentalFare = rentalEstimate(service, rentalPkg, distanceKm);
  const needsPackage = Boolean(service?.packages?.length) && !rentalPkg;
  const calculatedRentalPrice = service && !needsPackage ? rentalFare.total : initialPrice;

  const finalAmount = isRental ? calculatedRentalPrice : initialPrice || service?.startingPrice || 0;

  // Format duration
  const formatDuration = (min) => {
    if (!min) return "–";
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (isRental) {
      if (!pickupName || !dropoffName) {
        setError("Please enter both Pickup Location and Destination.");
        return;
      }
      if (!formData.date) {
        setError("Please select a trip date.");
        return;
      }
      if (needsPackage) {
        setError("Choose a vehicle package on the service page first.");
        return;
      }

      const params = new URLSearchParams({
        serviceId: serviceId || "",
        name: serviceName,
        package: packageTitle,
        price: finalAmount.toString(),
        date: formData.date,
        time: formData.time || "09:00",
        address: `${pickupName} to ${dropoffName}`,
        city: pickupName.split(",")[0] || "Patna",
        pincode: formData.pincode || "",
        pickup: pickupName,
        dropoff: dropoffName,
        ...(pickup?.lat ? { pickupLat: pickup.lat.toString(), pickupLon: pickup.lon.toString(), lat: pickup.lat.toString(), lon: pickup.lon.toString() } : {}),
        ...(dropoff?.lat ? { dropoffLat: dropoff.lat.toString(), dropoffLon: dropoff.lon.toString() } : {}),
        ...(pickup?.accuracy ? { accuracy: pickup.accuracy.toString() } : {}),
        ...(pickup?.road ? { road: pickup.road } : {}),
        notes: [
          `Route: ${pickupName} → ${dropoffName}`,
          distanceKm > 0 ? `Distance: ${distanceKm} km` : null,
          rentalFare.extraKmRate > 0
            ? `Package covers ${rentalFare.includedKm} km, then ₹${rentalFare.extraKmRate}/km`
            : rentalFare.perKmRate
            ? `Rate: ₹${rentalFare.perKmRate}/km`
            : null,
          formData.notes ? `Notes: ${formData.notes}` : null,
        ]
          .filter(Boolean)
          .join(" | "),
        route: `${pickupName} → ${dropoffName}`,
        distance: `${distanceKm} km`,
      });

      navigate(`/payment?${params.toString()}`);
    } else {
      // Standard Non-Rental booking
      if (!formData.date) {
        setError("Please select a service date.");
        return;
      }
      if (!formData.time) {
        setError("Please select a preferred time.");
        return;
      }
      if (!formData.address.trim()) {
        setError("Please enter your service address.");
        return;
      }
      if (!formData.city.trim()) {
        setError("Please enter your city.");
        return;
      }
      if (formData.pincode && !/^\d{6}$/.test(formData.pincode.trim())) {
        setError("Pincode must be exactly 6 digits (e.g. 800001).");
        return;
      }

      const params = new URLSearchParams({
        serviceId: serviceId || "",
        name: serviceName,
        package: packageTitle,
        price: finalAmount.toString(),
        date: formData.date,
        time: formData.time,
        address: formData.address,
        city: formData.city,
        pincode: formData.pincode,
        notes: formData.notes,
        ...(gpsCoords?.lat ? { lat: gpsCoords.lat.toString(), lon: gpsCoords.lon.toString() } : {}),
        ...(gpsCoords?.accuracy ? { accuracy: gpsCoords.accuracy.toString() } : {}),
        ...(gpsCoords?.road ? { road: gpsCoords.road } : {}),
      });

      navigate(`/payment?${params.toString()}`);
    }
  };

  if (!isAuthenticated) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6 pt-20"
        style={{ backgroundColor: "var(--color-bg)" }}
      >
        <div className="text-center">
          <h2
            className="text-2xl font-normal mb-4"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--color-text-dark)",
            }}
          >
            Please sign in to book
          </h2>
          <Link
            to="/login"
            className="px-6 py-3 rounded-full text-sm font-semibold no-underline"
            style={{
              fontFamily: "var(--font-body)",
              backgroundColor: "var(--color-primary)",
              color: "#fff",
            }}
          >
            Sign In / Sign Up
          </Link>
        </div>
      </div>
    );
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  return (
    <div
      className="min-h-screen pt-24 pb-20 px-4 sm:px-8"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <div className="max-w-4xl mx-auto">
        {/* Breadcrumb */}
        <nav
          className="flex items-center gap-2 text-xs mb-8"
          style={{ fontFamily: "var(--font-body)" }}
        >
          <Link
            to="/"
            className="no-underline"
            style={{ color: "var(--color-text-mid)" }}
          >
            Home
          </Link>
          <span style={{ color: "var(--color-accent)" }}>/</span>
          <Link
            to={isRental ? "/services?q=rental" : "/services"}
            className="no-underline"
            style={{ color: "var(--color-text-mid)" }}
          >
            {isRental ? "Car Rentals" : "Services"}
          </Link>
          <span style={{ color: "var(--color-accent)" }}>/</span>
          <span style={{ color: "var(--color-text-dark)" }}>Checkout & Booking</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ═══════════════════════════════════════════════════════════════════
              LEFT COLUMN: BOOKING FORM
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-2">
              {isRental ? (
                <Car size={26} strokeWidth={2} style={{ color: "#1a3a6b" }} />
              ) : null}
              <h1
                className="text-2xl sm:text-3xl font-semibold m-0"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-dark)",
                }}
              >
                {isRental ? "Trip Route & Checkout" : "Schedule Your Booking"}
              </h1>
            </div>

            <p
              className="text-sm mb-6 m-0"
              style={{
                fontFamily: "var(--font-body)",
                color: "var(--color-text-mid)",
              }}
            >
              {isRental
                ? "Enter your pickup and destination to view live route, distance, and real-time calculated pricing."
                : "Fill in your appointment details and complete your booking."}
            </p>

            {error && (
              <div
                className="px-4 py-3 rounded-xl text-sm mb-6"
                style={{
                  backgroundColor: "rgba(220,38,38,0.08)",
                  color: "#dc2626",
                  border: "1px solid rgba(220,38,38,0.15)",
                  fontFamily: "var(--font-body)",
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {/* ── RENTAL-SPECIFIC FORM: Route & Destination Search ── */}
              {isRental ? (
                <div
                  className="rounded-2xl p-5 border flex flex-col gap-4"
                  style={{
                    backgroundColor: "var(--color-bg-white)",
                    borderColor: "var(--color-border)",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
                  }}
                >
                  <h3
                    className="text-sm font-semibold uppercase tracking-wider m-0 flex items-center gap-2"
                    style={{
                      fontFamily: "var(--font-body)",
                      color: "#1a3a6b",
                    }}
                  >
                    <Route size={16} /> Select Route Points
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Pickup */}
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Pickup Location *
                      </label>
                      <LocationSearch
                        placeholder="e.g. Patna, Airport, Station"
                        value={pickupName}
                        icon={Navigation}
                        accentColor="#16a34a"
                        onSelect={(loc) => {
                          setPickup(loc);
                          setPickupName(loc.shortName || loc.name);
                        }}
                        onClear={() => {
                          setPickup(null);
                          setPickupName("");
                          setRouteInfo(null);
                        }}
                      />
                    </div>

                    {/* Destination */}
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Destination *
                      </label>
                      <LocationSearch
                        placeholder="e.g. Ranchi, Gaya, Muzaffarpur"
                        value={dropoffName}
                        icon={MapPin}
                        accentColor="#dc2626"
                        onSelect={(loc) => {
                          setDropoff(loc);
                          setDropoffName(loc.shortName || loc.name);
                        }}
                        onClear={() => {
                          setDropoff(null);
                          setDropoffName("");
                          setRouteInfo(null);
                        }}
                      />
                    </div>
                  </div>

                  {/* Real-time Map inside Checkout */}
                  <div className="mt-2">
                    <RouteMap
                      pickup={pickup}
                      dropoff={dropoff}
                      onRouteCalculated={handleRouteCalculated}
                      onPickupChange={(newLoc) => {
                        setPickup(newLoc);
                        setPickupName(newLoc.shortName || newLoc.name);
                      }}
                    />
                  </div>

                  {/* Date & Time Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Trip Date *
                      </label>
                      <div className="relative">
                        <CalendarDays
                          size={16}
                          strokeWidth={1.8}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: "#1a3a6b" }}
                        />
                        <input
                          type="date"
                          name="date"
                          min={today}
                          value={formData.date}
                          onChange={handleChange}
                          required
                          className="w-full pl-10 pr-4 py-3 rounded-xl text-sm border outline-none"
                          style={{
                            fontFamily: "var(--font-body)",
                            borderColor: "var(--color-border)",
                            backgroundColor: "var(--color-bg-white)",
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Pickup Time
                      </label>
                      <div className="relative">
                        <Clock
                          size={16}
                          strokeWidth={1.8}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: "#1a3a6b" }}
                        />
                        <input
                          type="time"
                          name="time"
                          value={formData.time}
                          onChange={handleChange}
                          className="w-full pl-10 pr-4 py-3 rounded-xl text-sm border outline-none"
                          style={{
                            fontFamily: "var(--font-body)",
                            borderColor: "var(--color-border)",
                            backgroundColor: "var(--color-bg-white)",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                      style={{
                        fontFamily: "var(--font-body)",
                        color: "var(--color-text-mid)",
                      }}
                    >
                      Trip Notes / Special Instructions
                    </label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder="e.g. Flight/train timing, luggage count, landmark..."
                      rows={2}
                      className="w-full px-4 py-3 rounded-xl text-sm border outline-none resize-y"
                      style={{
                        fontFamily: "var(--font-body)",
                        borderColor: "var(--color-border)",
                        backgroundColor: "var(--color-bg-white)",
                      }}
                    />
                  </div>
                </div>
              ) : (
                /* ── STANDARD FORM FOR ALL OTHER SERVICES (UNTOUCHED) ── */
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-2"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Date *
                      </label>
                      <input
                        type="date"
                        name="date"
                        min={today}
                        value={formData.date}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 rounded-xl text-sm border outline-none"
                        style={{
                          fontFamily: "var(--font-body)",
                          borderColor: "var(--color-border)",
                          backgroundColor: "var(--color-bg-white)",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-2"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Time
                      </label>
                      <input
                        type="time"
                        name="time"
                        value={formData.time}
                        onChange={handleChange}
                        className="w-full px-4 py-3 rounded-xl text-sm border outline-none"
                        style={{
                          fontFamily: "var(--font-body)",
                          borderColor: "var(--color-border)",
                          backgroundColor: "var(--color-bg-white)",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider m-0"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Address (Street / Gully / House) *
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoDetectAddress}
                        disabled={detecting}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border-0 cursor-pointer transition-all hover:bg-orange-50 disabled:opacity-50"
                        style={{
                          backgroundColor: "rgba(255,107,0,0.12)",
                          color: "#c2410c",
                          fontFamily: "var(--font-body)",
                        }}
                      >
                        {detecting ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Crosshair size={12} strokeWidth={2.2} />
                        )}
                        {detecting ? "Locating GPS…" : "📍 Detect Exact GPS Address"}
                      </button>
                    </div>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      placeholder="e.g. Flat 302, Gali No. 4, Boring Canal Road"
                      className="w-full px-4 py-3 rounded-xl text-sm border outline-none"
                      style={{
                        fontFamily: "var(--font-body)",
                        borderColor: "var(--color-border)",
                        backgroundColor: "var(--color-bg-white)",
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-2"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        City *
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        required
                        placeholder="City"
                        className="w-full px-4 py-3 rounded-xl text-sm border outline-none"
                        style={{
                          fontFamily: "var(--font-body)",
                          borderColor: "var(--color-border)",
                          backgroundColor: "var(--color-bg-white)",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-semibold uppercase tracking-wider mb-2"
                        style={{
                          fontFamily: "var(--font-body)",
                          color: "var(--color-text-mid)",
                        }}
                      >
                        Pincode
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        value={formData.pincode}
                        onChange={handleChange}
                        placeholder="Pincode"
                        className="w-full px-4 py-3 rounded-xl text-sm border outline-none"
                        style={{
                          fontFamily: "var(--font-body)",
                          borderColor: "var(--color-border)",
                          backgroundColor: "var(--color-bg-white)",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-2"
                      style={{
                        fontFamily: "var(--font-body)",
                        color: "var(--color-text-mid)",
                      }}
                    >
                      Notes
                    </label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder="Any special requirements..."
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl text-sm border outline-none resize-y"
                      style={{
                        fontFamily: "var(--font-body)",
                        borderColor: "var(--color-border)",
                        backgroundColor: "var(--color-bg-white)",
                      }}
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full py-4 rounded-2xl text-base font-semibold border-0 cursor-pointer transition-all duration-200 hover:opacity-90 mt-2 shadow-lg"
                style={{
                  fontFamily: "var(--font-body)",
                  backgroundColor: isRental ? "#1a3a6b" : "var(--color-primary)",
                  color: "#fff",
                }}
              >
                {isRental
                  ? `Proceed to Payment (₹${finalAmount.toLocaleString()})`
                  : "Proceed to Payment"}
              </button>
            </form>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              RIGHT COLUMN: REAL-TIME SUMMARY CARD
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-1">
            <div
              className="sticky top-24 rounded-2xl p-6 border flex flex-col gap-4"
              style={{
                backgroundColor: "var(--color-bg-white)",
                borderColor: "var(--color-border)",
                boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
              }}
            >
              <h3
                className="text-base font-semibold m-0"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-dark)",
                }}
              >
                Booking Summary
              </h3>

              <div
                className="flex flex-col gap-3 pb-4"
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <div
                  className="flex justify-between text-sm"
                  style={{ fontFamily: "var(--font-body)" }}
                >
                  <span style={{ color: "var(--color-text-mid)" }}>Service</span>
                  <span
                    className="font-semibold text-right"
                    style={{ color: "var(--color-text-dark)" }}
                  >
                    {serviceName}
                  </span>
                </div>

                {packageTitle && !isRental && (
                  <div
                    className="flex justify-between text-sm"
                    style={{ fontFamily: "var(--font-body)" }}
                  >
                    <span style={{ color: "var(--color-text-mid)" }}>Package</span>
                    <span
                      className="font-semibold"
                      style={{ color: "var(--color-text-dark)" }}
                    >
                      {packageTitle}
                    </span>
                  </div>
                )}

                {/* Rental Details in Summary */}
                {isRental && (
                  <>
                    {pickupName && dropoffName && (
                      <div
                        className="flex flex-col gap-1 text-xs pt-1"
                        style={{ fontFamily: "var(--font-body)" }}
                      >
                        <span
                          className="font-semibold uppercase tracking-wider"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Route
                        </span>
                        <span
                          className="font-medium"
                          style={{ color: "var(--color-text-dark)" }}
                        >
                          {pickupName} → {dropoffName}
                        </span>
                      </div>
                    )}

                    {packageTitle && (
                      <div
                        className="flex justify-between gap-3 text-xs pt-1"
                        style={{ fontFamily: "var(--font-body)" }}
                      >
                        <span style={{ color: "var(--color-text-mid)" }}>Package</span>
                        <span className="font-semibold text-right" style={{ color: "var(--color-text-dark)" }}>
                          {packageTitle}
                        </span>
                      </div>
                    )}

                    {(rentalFare.extraKmRate > 0 || rentalFare.perKmRate > 0) && (
                      <div
                        className="flex justify-between gap-3 text-xs"
                        style={{ fontFamily: "var(--font-body)" }}
                      >
                        <span style={{ color: "var(--color-text-mid)" }}>Rate</span>
                        <span className="font-semibold text-right" style={{ color: "var(--color-text-dark)" }}>
                          {rentalFare.extraKmRate > 0
                            ? `${rentalFare.includedKm} km included, then ₹${rentalFare.extraKmRate}/km`
                            : `₹${rentalFare.perKmRate} / km`}
                        </span>
                      </div>
                    )}

                    {rentalFare.extraKm > 0 && (
                      <div
                        className="flex justify-between gap-3 text-xs"
                        style={{ fontFamily: "var(--font-body)" }}
                      >
                        <span style={{ color: "var(--color-text-mid)" }}>
                          Extra {rentalFare.extraKm} km × ₹{rentalFare.extraKmRate}
                        </span>
                        <span className="font-semibold" style={{ color: "var(--color-text-dark)" }}>
                          ₹{rentalFare.extraCharge.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <div
                      className="flex justify-between text-xs"
                      style={{ fontFamily: "var(--font-body)" }}
                    >
                      <span style={{ color: "var(--color-text-mid)" }}>
                        Calculated Distance
                      </span>
                      <span
                        className="font-bold"
                        style={{ color: "#16a34a" }}
                      >
                        {distanceKm > 0 ? `${distanceKm} km` : "Calculating..."}
                      </span>
                    </div>

                    {routeInfo?.durationMin ? (
                      <div
                        className="flex justify-between text-xs"
                        style={{ fontFamily: "var(--font-body)" }}
                      >
                        <span style={{ color: "var(--color-text-mid)" }}>
                          Est. Duration
                        </span>
                        <span
                          className="font-medium"
                          style={{ color: "var(--color-text-dark)" }}
                        >
                          {formatDuration(routeInfo.durationMin)}
                        </span>
                      </div>
                    ) : null}
                  </>
                )}
              </div>

              {/* Total Calculation */}
              <div
                className="flex items-center justify-between text-lg font-bold"
                style={{ fontFamily: "var(--font-display)" }}
              >
                <span style={{ color: "var(--color-text-dark)" }}>Total</span>
                <span
                  className="text-xl"
                  style={{
                    color: isRental ? "#1a3a6b" : "var(--color-primary)",
                  }}
                >
                  ₹{finalAmount.toLocaleString()}
                </span>
              </div>

              {isRental && distanceKm > 0 && (
                <p
                  className="text-[11px] m-0"
                  style={{
                    fontFamily: "var(--font-body)",
                    color: "var(--color-text-muted)",
                  }}
                >
                  * Estimate for {distanceKm} km. The driver confirms the final fare at the end of the trip; pay in cash.
                </p>
              )}

              {/* Safety Badge */}
              <div
                className="mt-2 flex items-center gap-2 p-3 rounded-xl"
                style={{
                  backgroundColor: "rgba(26,58,107,0.04)",
                  border: "1px solid rgba(26,58,107,0.08)",
                }}
              >
                <ShieldCheck size={16} style={{ color: "#1a3a6b" }} />
                <span
                  className="text-[11px] font-medium"
                  style={{
                    fontFamily: "var(--font-body)",
                    color: "#1a3a6b",
                  }}
                >
                  100% Verified Fleet & Transparent Billing
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingPage;
