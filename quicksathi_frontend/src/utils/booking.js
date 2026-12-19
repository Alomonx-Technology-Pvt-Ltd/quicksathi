// Where a "Book" button goes for a catalogue service (always the DB record, never translated copy).
// A service with several packages opens its detail page so the customer picks one: the server
// refuses a packaged booking without a package, and the booking page has no package picker.
export function bookingPathFor(service) {
  const id = service.slug || service._id || service.id;
  const packages = service.packages || [];
  if (packages.length > 1) return `/service/${id}`;
  const params = new URLSearchParams({ name: service.name });
  if (packages.length === 1) {
    params.set("package", packages[0].title);
    params.set("price", String(packages[0].price || 0));
  } else {
    params.set("price", String(service.startingPrice || 0));
  }
  return `/booking/${id}?${params.toString()}`;
}

// Display estimate for a rental package; mirrors rentalPackageFare in the backend's services/pricing.js,
// which stays the authority (the payment page shows the server quote).
export function rentalPackageFare(pkg, distanceKm) {
  const km = Number(distanceKm) > 0 ? Number(distanceKm) : 0;
  const base = Number(pkg?.price) || 0;
  const includedKm = pkg?.includedKm > 0 ? pkg.includedKm : 0;
  const extraKmRate = pkg?.extraKmRate > 0 ? pkg.extraKmRate : 0;
  const extraKm = extraKmRate > 0 ? Math.max(0, Math.ceil(km - includedKm)) : 0;
  const extraCharge = extraKm * extraKmRate;
  return { baseFare: base, includedKm, extraKmRate, distanceKm: km, extraKm, extraCharge, total: base + extraCharge };
}

// Estimate for any rental: by package when one is chosen, else per km for a rental without packages.
export function rentalEstimate(service, pkg, distanceKm) {
  if (pkg) return rentalPackageFare(pkg, distanceKm);
  const km = Number(distanceKm) > 0 ? Number(distanceKm) : 0;
  const rate = service?.perKmRate > 0 ? service.perKmRate : 0;
  const total = rate && km ? Math.round(km * rate) : Number(service?.startingPrice) || 0;
  return { baseFare: total, includedKm: 0, extraKmRate: 0, distanceKm: km, extraKm: 0, extraCharge: 0, perKmRate: rate, total };
}
