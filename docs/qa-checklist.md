# TiptoBook: test checklist and open questions

Two jobs in this file:

1. **Answer the open questions** (Part 1). Write your answer in the last column. "Not sure" is a fine answer.
2. **Test the flows** (Part 2) on https://tiptobook.com. Tick each row that works.

**When something is wrong,** note: flow number, what you did, what you saw, a screenshot, and phone or computer.
Example: *"C16, phone: 100 km trip showed ₹1,000, expected ₹2,089. Screenshot attached."*

Before you start:

- Bookings you make are real. Put **TEST** in the address and cancel the booking when you finish.
- Use two Google accounts: one as a customer, one as a partner.
- Admin flows (A1–A12) need the admin account. Ask Aditya.
- Part 3 lists problems we already know about. You don't need to report those.

---

## Part 1: Open questions

The site says these things today. Are they true, and what should it say?

### Launch

| # | Question | What the site says now | Answer |
|---|---|---|---|
| Q1 | Are we live? Remove the banner, or keep only "prices may change"? | Banner on every page: "Tiptobook is Coming soon! Prices & services details are subject to change!" Bookings already work. | |
| Q2 | When do the Coming Soon categories open? | Home Salon & Beauty and Construction & Interior Design show "Coming soon". | |
| Q3 | Which cities do we serve at launch? | Every service shows in every city. Default location is Patna. | |

### Numbers and promises to customers

| # | Question | What the site says now | Answer |
|---|---|---|---|
| Q4 | How many customers do we really have? | Home: "1K+ Happy Customers". About: "10K+". Service pages: "200+". | |
| Q5 | Are ratings and review counts real? If not, hide them until real reviews exist? | Foam Jet AC Service: "4.6 Rating (8,853 reviews)". | |
| Q6 | Which of these do we really do? | "100% Satisfaction Guarantee", "Instant Replacement Guarantee", "100% Background Checked", "Verified Experts". Partners only upload an ID and a selfie. | |
| Q7 | Remove the crossed-out "old" prices? | Every price shows a crossed-out price 25% higher (₹499 shows ~~₹624~~). No real old price exists. | |

### Bookings and payments

| # | Question | What the site says now | Answer |
|---|---|---|---|
| Q8 | After booking, what do we promise? Suggestion: "Booking received. We confirm within N hours." What is N? | "Booking Confirmed!" right after booking, before anyone confirms it. | |
| Q9 | What is the reschedule rule, and how does a customer ask? | Contact page: 24 hours before. Terms: 2 hours before. There is no reschedule button. | |
| Q10 | How fast are refunds? (Only for online payments, which are off for now.) | Cancel dialog: "full amount will be refunded". Terms: "within 3–5 working days". Refunds are done by hand. | |
| Q11 | Are these extra-km rates right? | Car rental packages include km, then charge per extra km. Sedan ₹12/km, Ertiga ₹14–15, Innova ₹16–17, Crysta ₹18, Tempo Traveller ₹26, Fortuner ₹25, luxury cars ₹45. One-way trips charge at least 100 km. | |
| Q12 | Do we take a security deposit on car rentals? | Car rental page: "Refundable Security Deposit. Held at pickup and refunded in full within 3-5 days after the car is returned." | |
| Q13 | Are support promises and contacts right? | "We respond within 2 hours", "here to help you 24/7", phone +91 93045 31876, email quicksathi9@gmail.com (old brand name). | |
| Q14 | Is there a mobile app? If not, remove the buttons? | App Store and Google Play buttons in the footer and on Home go to the store front pages. | |

### Partners

| # | Question | What the site says now | Answer |
|---|---|---|---|
| Q15 | Where does this number come from? | "₹20,000 – ₹60,000 average monthly earnings". | |
| Q16 | How do partners get paid, how often, and what commission do we take? | "Direct settlement to your bank account weekly". Today customers pay the partner in cash; there is no payout system. | |
| Q17 | Remove this line? | "Customer payment guaranteed before work starts". Customers pay after the service. | |
| Q18 | Are these real? | "Free partner ID card and official verification badge", "Top-rated partners get 3X more local customer inquiries", "24/7 dedicated partner helpline". | |
| Q19 | Is an email enough when we approve a partner? | "You'll get email & SMS confirmation". We send no SMS. | |
| Q20 | Can a rejected partner apply again? After how long? | Today: never. | |
| Q21 | Add bank/UPI details and a background check to the partner form, or remove them from the policy? | Partner policy asks for both. The form asks for neither. | |

### Language

| # | Question | What the site says now | Answer |
|---|---|---|---|
| Q22 | Should every page work in Hinglish? | Home, categories and service pages switch to Hinglish. Booking, payment and My Bookings stay in English. | |

The chatbot repeats some of these claims. We update it after your answers.

---

## Part 2: Flows to test

Do each flow on a **phone** and a **computer**. A few on a **tablet** too (flagged).

### Customer

| # | Do this | Expected | ✓ |
|---|---|---|---|
| C1 | Sign In → Continue with Google, with a new Google account. | You are signed in. Your name is in the header. A welcome email arrives. | |
| C2 | Sign In → Continue with Phone → enter OTP → enter your name. | Signed in. The header shows your name, not your number. | |
| C3 | Sign out. Sign in again the same way. | Same account. Old bookings are still in My Bookings. | |
| C4 | Sign in with phone, sign out, then sign in with Google (same person). | One account with all bookings. | |
| C5 | Sign out from the header menu, then from the Profile page. | Both go to Home, signed out. | |
| C6 | Profile → change name and address → Save → reload. | Changes are kept. | |
| C7 | Home: tap a category tile, a top banner card and a featured service. | Each opens the right page. Coming Soon categories say "coming soon". | |
| C8 | Home search: type "AC". Tap a suggestion. Then type "AC" and press Enter. | The suggestion opens that service. Enter shows AC results. | |
| C9 | Open House Services. Tap BOOK on any service. | Real services with real prices. BOOK opens the service page. | |
| C10 | Open the AC page. Tap BOOK on Foam Jet AC Service. | Opens the service page, where you choose a package. | |
| C11 | Foam Jet AC Service → choose "1 AC (Split or Window)" ₹499 → Book Now. **Phone:** check the Book Now bar at the bottom. | Booking form shows that package and ₹499. On phone the bar sits above the bottom menu and taps work. | |
| C12 | Open any Home Salon service, also by pasting its link directly. | "Coming soon". You cannot book it from any page. | |
| C13 | Signed out: open a service → Book Now → sign in. | You come back to the same booking form. | |
| C14 | Book a normal service: tomorrow, 10:00, a TEST address → Proceed. | Payment page shows the same service and price. | |
| C15 | Daily Car Rental with Driver → City Full Day — Sedan → a route under 80 km. | Price ₹1,849. Shows "80 km included, then ₹12/km". | |
| C16 | Same package, a route of about 100 km. | ₹1,849 + 20 km × ₹12 = **₹2,089**. Payment page shows the same lines. | |
| C17 | Wedding Car Rental → any package → a 10 km route. | Price = the package price (not ₹100). | |
| C18 | Payment page → Confirm booking. | Only "Pay after service" is offered. Success screen. Booking shows in My Bookings. | |
| C19 | Right after C18: reload the page, then press Back and Forward. | Still only one booking. | |
| C20 | Payment page: apply a valid coupon, then a wrong code, then the same coupon on a second booking. | Price drops. Wrong code shows an error. Second use says "already used". | |
| C21 | My Bookings → cancel a booking with a reason. | Status becomes Cancelled. | |
| C22 | When a booking is confirmed, open My Bookings. | A start code shows. Give it to the partner (see P12). | |
| C23 | Bell icon: open, mark read, delete. **Phone and tablet too.** | Works on every screen size. | |
| C24 | Pick a city in the location picker. Reload. Try "Use my location". | City is kept. GPS finds your area. | |
| C25 | Switch to Hinglish. Visit Home, a service page, booking, payment. | Text changes to Hinglish (see Q22). | |
| C26 | Contact page → send a message. | Success message. Admin sees it (A12). | |
| C27 | Chatbot: ask "AC service price". | Price matches the site. | |

### Partner

Use your second Google account.

| # | Do this | Expected | ✓ |
|---|---|---|---|
| P1 | Signed out: Become a Partner → fill step 1 → Sign in with Google or Phone. | After sign-in you are back on the form. Your typed data is still there. No "Sign in as provider" link. | |
| P2 | Step 1 Business Profile: leave the name empty → Next. | Error on the name. Email/phone already filled from your account. | |
| P3 | Step 2: category AC & Appliances, pick 2 services, city Patna, pincode 800001. | Only AC & Appliances services show. | |
| P4 | Step 3: take a selfie (allow camera, then try deny). Upload an ID: a JPG under 5 MB, a PDF, an 8 MB photo. | Camera works; deny shows a message. Files that won't work are refused right away, with a reason. | |
| P5 | Step 4 → Submit Partner Application. | Success screen says the application is under review. | |
| P6 | While pending: open Profile, Become a Partner and the partner dashboard. | All say "under review". No empty form again. | |
| P7 | Admin approves you (A3). Reload your page. | Badge says PROVIDER. "Provider Hub" shows. An email arrives. No sign-out needed. | |
| P8 | Admin rejects a test application with a reason. | The applicant sees the reason. | |
| P9 | Partner dashboard: check numbers and jobs. Switch Online/Offline. | Numbers match your jobs. Offline hides your listings. | |
| P10 | Request a new service listing. Admin approves it. | You get a notification. The service shows on the site. | |
| P11 | Customer books your service. Accept it. | You get a notification. Customer sees "confirmed". | |
| P12 | Start the job: enter the customer's start code. Then try a wrong code 5 times. | Right code starts the timer. Wrong codes end in a lock message. | |
| P13 | Complete the job. Mark cash collected. | Booking shows as paid. | |
| P14 | Rental job from C16 (estimate ₹2,089 for 100 km). The trip was 120 km: enter final fare ₹2,329 (₹2,089 + 20 × ₹12). | Customer sees ₹2,329. | |
| P15 | Cancel a job. | Asks you to confirm and give a reason. | |

### Admin

Sign in at https://tiptobook.com/admin/login with the admin account.

| # | Do this | Expected | ✓ |
|---|---|---|---|
| A1 | Sign in with Google (admin account). Then try a normal Google account. | Admin: dashboard opens. Normal account: "Access denied". | |
| A2 | Dashboard: compare numbers with the Bookings page. | Revenue counts only paid, not-cancelled bookings. No made-up numbers. | |
| A3 | Providers: filter Pending → View KYC → Approve one. Reject another with a reason. Press Cancel on the reject box. | Documents open. Approve and reject work. Cancel does nothing. | |
| A4 | Bookings: assign a partner, then Confirm → Start → Complete. Cancel another. | Only buttons that work are shown. Each step saves. | |
| A5 | Cancel a booking that was paid online. Open the refund list. Mark it refunded. | Booking leaves the refund list. | |
| A6 | Users: search by email and by phone. Use each role filter. Try Make Provider, Make Admin, Delete. | Search and filters work. Risky actions ask to confirm. | |
| A7 | Services → edit Daily Car Rental → change "km included" and "extra ₹/km" on one package → Save. | Customer service page shows the new "N km included, then ₹X/km". | |
| A8 | Categories → set a category to Coming Soon. | Customers cannot book it from any page (repeat C12). Undo after. | |
| A9 | Coupons → create a coupon that ends today. | Customers can use it until midnight. | |
| A10 | Banners → add a banner with an image. | Shows on Home. | |
| A11 | Email Broadcast → send an in-site message to one test user. | That user sees it under the bell. | |
| A12 | User Messages → open, reply, archive the C26 message. | Status saves. | |

### All pages

| # | Do this | Expected | ✓ |
|---|---|---|---|
| X1 | Open Home, a category, a service, booking, payment, My Bookings, Profile on phone, **tablet** and computer. | Nothing cut off or covered. Profile, My Bookings and the bell are reachable. | |
| X2 | Check the header menu when signed out, as customer, as partner, as admin. | Each sees only links that fit them. A partner sees no "Become a Partner". | |
| X3 | Click every footer link. | No "page not found". | |
| X4 | While testing, note any text that looks untrue or outdated. | Add it to Part 1 with your answer. | |

---

## Part 3: Problems we already know about

**Fixed, waiting for deploy** (PR #11): test these after the release.

| Problem | Flow |
|---|---|
| Coming Soon services can be booked by direct link | C12 |
| BOOK on the AC and Home Salon pages always fails | C10 |
| Car rental priced per km instead of by package (wedding car ₹100) | C15–C17 |
| Book Now bar on phone sits under the bottom menu | C11 |
| Category page shows made-up services when slow | C9 |
| Reload on the payment page makes a second booking | C19 |
| Online payment offered by default | C18 |

**Still open:**

| Problem | Flow |
|---|---|
| "Become a Partner" sign-in shows "Sign in as provider", which refuses new partners | P1 |
| Partner form loses typed data at sign-in | P1 |
| Upload rules: form says "PDF up to 10MB", server takes JPG/PNG/WebP up to 5 MB | P4 |
| Pending partner sees USER and an empty form again | P6 |
| After approval the partner must sign out and in again; no email | P7 |
| Rejected partner can't see the reason or apply again | P8 |
| Phone and Google sign-in make two accounts for one person | C4 |
| Signed-out guest who taps Book lands on Home after sign-in | C13 |
| "Booking Confirmed!" shown before anyone confirms | C18 |
| Partner Cancel cancels the customer's booking in one click | P15 |
| Admin: Cancel on the reject box still rejects | A3 |
| Admin: no button to mark refunded, cash collected or rental fare | A5, P13, P14 |
| Admin: Start and Confirm buttons shown where they always fail | A4 |
| Admin: "Client" user filter is always empty; Delete shown on admins | A6 |
| Admin: dashboard revenue too high, some charts made up | A2 |
| Tablet: no way to reach Profile or the bell | C23, X1 |
| Partner terms link gives "page not found" | X3 |
| Footer and Home show "Become a Partner" to partners | X2 |

Developers: the full list with code references is in `docs/known-issues.md`.
