// Booking blockers (docs/qa-checklist.md group 1): Coming Soon enforced on the server, rental packages
// priced as "package incl. N km + extra km", and pay-after-service as the only method until online
// payment is switched on.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import { startStack, daysFromNow, uid } from "./helpers/stack.mjs";

let s;
before(async () => { s = await startStack({ env: { ONLINE_PAYMENTS: "" } }); });
after(async () => { await s?.stop(); });

const date = () => daysFromNow(3).toISOString().slice(0, 10);
const place = { address: "1 Test Rd", city: "Patna", pincode: "800001" };
const book = (user, body) =>
  s.api("POST", "/bookings", { token: user.token, body: { scheduledDate: date(), scheduledTime: "10:00", location: place, paymentMethod: "cod", ...body } });
const quote = (user, body) => s.api("POST", "/bookings/quote", { token: user.token, body });
const setCategory = (service, fields) => s.db.collection("categories").updateOne({ _id: service.category }, { $set: fields });

test("a service in a Coming Soon or inactive category can't be quoted or booked, even by direct link", async () => {
  const user = await s.createUser();
  const service = await s.createService({ price: 700 });
  const body = { serviceId: service.slug, packageTitle: "Standard" };

  await setCategory(service, { comingSoon: true });
  const q = await quote(user, body);
  assert.equal(q.status, 409, q.text);
  assert.match(q.body.message, /coming soon/i);
  assert.equal((await book(user, body)).status, 409);
  assert.equal(await s.db.collection("bookings").countDocuments({ service: service._id }), 0);

  await setCategory(service, { comingSoon: false, active: false });
  assert.equal((await book(user, body)).status, 409);

  await setCategory(service, { active: true });
  const ok = await book(user, body);
  assert.equal(ok.status, 201, ok.text);
  assert.equal(ok.body.amount, 700);
});

async function rentalService(packages, extra = {}) {
  const service = await s.createService();
  await s.db.collection("services").updateOne({ _id: service._id }, { $set: { serviceMode: "RENTAL", packages, ...extra } });
  return service;
}

test("a rental package costs its price up to its included km, then the extra-km rate per km beyond", async () => {
  const user = await s.createUser();
  const service = await rentalService([
    { title: "City Full Day", price: 1849, features: [], includedKm: 80, extraKmRate: 12 },
    { title: "Flat transfer", price: 649, features: [] },
  ]);
  const fare = async (packageTitle, distanceKm) => {
    const r = await quote(user, { serviceId: service.slug, packageTitle, distanceKm });
    assert.equal(r.status, 200, r.text);
    return r.body;
  };

  assert.equal((await fare("City Full Day")).amount, 1849, "no route yet: the package price");
  assert.equal((await fare("City Full Day", 80)).amount, 1849, "within the included km");
  const over = await fare("City Full Day", 100.4);
  assert.equal(over.amount, 1849 + 21 * 12, "21 km beyond 80 (part km rounds up) at ₹12");
  assert.deepEqual(
    [over.rentalFare.baseFare, over.rentalFare.includedKm, over.rentalFare.extraKm, over.rentalFare.extraKmRate, over.rentalFare.extraCharge],
    [1849, 80, 21, 12, 252]
  );
  assert.equal((await fare("Flat transfer", 300)).amount, 649, "a package without an extra-km rate stays flat");
  assert.equal((await quote(user, { serviceId: service.slug, distanceKm: 50 })).status, 400, "a packaged rental needs a package");

  const created = await book(user, { serviceId: service.slug, packageTitle: "City Full Day", distanceKm: 100.4 });
  assert.equal(created.status, 201, created.text);
  assert.equal(created.body.amount, 2101);
  assert.equal(created.body.fareConfirmed, false);
  const stored = await s.db.collection("bookings").findOne({ _id: new mongoose.Types.ObjectId(created.body._id) });
  assert.deepEqual([stored.rentalFare.includedKm, stored.rentalFare.extraKmRate, stored.rentalFare.distanceKm], [80, 12, 100.4]);
});

test("a stale service-level per-km rate no longer replaces a rental package price (₹7,999 car was ₹100 for 10 km)", async () => {
  const user = await s.createUser();
  const service = await rentalService([{ title: "5 Seater Wedding Car", price: 7999, features: [] }], { perKmRate: 10 });
  const r = await quote(user, { serviceId: service.slug, packageTitle: "5 Seater Wedding Car", distanceKm: 10 });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.amount, 7999);
});

test("the final rental fare may add extra km at the package rate, and no more than the trip limit allows", async () => {
  const customer = await s.createUser();
  const { provider, user: providerUser } = await s.createProvider();
  const service = await rentalService([{ title: "Outstation — Sedan", price: 3000, features: [], includedKm: 250, extraKmRate: 12 }], { provider: provider._id });
  const created = await book(customer, { serviceId: service.slug, packageTitle: "Outstation — Sedan", distanceKm: 200 });
  assert.equal(created.status, 201, created.text);
  assert.equal(created.body.amount, 3000);
  const id = created.body._id;
  await s.db.collection("bookings").updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $set: { status: "in_progress", provider: provider._id } });

  const cap = 3000 + (3000 - 250) * 12;
  const confirm = (amount) => s.api("POST", `/providers/bookings/${id}/fare`, { token: providerUser.token, body: { amount } });
  assert.equal((await confirm(cap + 1)).status, 400);
  const ok = await confirm(3000 + 120 * 12); // the trip ran 370 km
  assert.equal(ok.status, 200, ok.text);
});

test("pay after service is the only method until ONLINE_PAYMENTS is on", async () => {
  const options = await s.api("GET", "/payments/options");
  assert.equal(options.status, 200);
  assert.deepEqual(options.body, { online: false, payAfterService: true });

  const user = await s.createUser();
  const service = await s.createService({ price: 900 });
  const online = await book(user, { serviceId: service.slug, packageTitle: "Standard", paymentMethod: "razorpay" });
  assert.equal(online.status, 400);
  assert.match(online.body.message, /pay after service/i);

  const cod = await book(user, { serviceId: service.slug, packageTitle: "Standard" });
  assert.equal(cod.status, 201, cod.text);
  const order = await s.api("POST", "/payments/create-order", { token: user.token, body: { bookingId: cod.body._id } });
  assert.equal(order.status, 400);

  // An online booking made before the switch was turned off can still move to cash.
  const legacy = await s.createBooking({ user, service, paymentMethod: "razorpay", amount: 900 });
  const switched = await s.api("POST", "/payments/cod-confirm", { token: user.token, body: { bookingId: String(legacy._id) } });
  assert.equal(switched.status, 200, switched.text);
});

test("catalogue loader writes a rental package's km terms and rejects invalid ones", async () => {
  const V = uid("V_").toUpperCase();
  await s.db.collection("categories").insertOne({ name: `Cat ${V}`, slug: V.toLowerCase(), vertical: V, active: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qs-rental-"));
  try {
    const slug = uid("svc-rent-");
    const write = (pkg) => {
      const file = path.join(tmp, `${uid("c")}.json`);
      fs.writeFileSync(file, JSON.stringify([{ slug, vertical: V, name: "Car", serviceMode: "RENTAL", packages: [pkg], faqs: [], tags: [] }]));
      return file;
    };
    const bad = await s.runScript(["seed/loadCatalogue.js", "--file", write({ title: "Day", price: 1849, includedKm: 80, extraKmRate: -1 }), "--apply"]);
    assert.notEqual(bad.code, 0);
    assert.match(bad.out, /invalid extraKmRate/);

    const ok = await s.runScript(["seed/loadCatalogue.js", "--file", write({ title: "Day", price: 1849, includedKm: 80, extraKmRate: 12 }), "--apply"]);
    assert.equal(ok.code, 0, ok.out);
    const pkg = (await s.db.collection("services").findOne({ slug })).packages[0];
    assert.deepEqual([pkg.price, pkg.includedKm, pkg.extraKmRate], [1849, 80, 12]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
