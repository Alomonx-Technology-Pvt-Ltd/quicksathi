# QA checklist and flow audit

Audit of 2026-12-19 (main @ 6c3ab42). Part A is the manual run sheet before each production deploy;
Part B lists the inconsistencies found, with their fix status.

Source: code read of `quicksathi_frontend/src` + `quicksathi_backend` by 4 read-only audits, plus live checks
(tiptobook.com in a browser, Railway API, read-only production DB queries). Paths are relative to each app.
Items marked **[live]** were confirmed against production; the rest are confirmed in code only.

## Fix status

| Group | Items | Status |
|---|---|---|
| 1. Money and booking blockers | H9, H10, H11, H12, H13, M21, M26 (pay after service is the default; online prepayment off until `ONLINE_PAYMENTS=on`) | fixed in branch `fix/booking-blockers` |
| 2. Partner flow | H1–H4, H7, H16, M5, `/auth/me` refresh | open |
| 3. Admin safety | H5, H6, H14, H15, M35–M39 | open |
| 4. Copy and claims | M19, M23–M27, M34 | open |

---

## Part A — Flows to test

Roles: G guest · U user · P approved provider · A applicant (pending/rejected) · AD admin.
Run each flow on desktop (≥1024 px), tablet (768–1023 px) and phone (<768 px) unless noted.

### A1. Identity and account
| # | Flow | Roles | Expected |
|---|---|---|---|
| 1 | New Google sign-in from `/login` (header Sign In, drawer, Profile guest) | G | account created (role user), welcome email, lands on `redirect` or `/` |
| 2 | Returning Google sign-in | U P AD | same account, role kept |
| 3 | New phone OTP → "Complete your profile" (name) | G | account created, then `redirect` |
| 4 | Returning phone OTP | U P | straight to `redirect` |
| 5 | Phone OTP abandoned before name | U | next sign-in asks for name again; header must not show "+91…" |
| 6 | Legacy email/password sign-in | U AD | works only for `authProvider: local` |
| 7 | Same person: phone account, then Google (and reverse) | U | expected one account; today two (I-11) |
| 8 | `?redirect=` round trip from each entry (My Bookings, Book, Payment, Onboarding) with each sign-in method | G | lands on the same page, query string kept |
| 9 | Already signed in, open `/login` | U | redirected, not a second form |
| 10 | Sign out from header, drawer, Profile (×2), Provider dashboard, Admin layout | all | all land on `/` |
| 11 | Session expiry (401) on public page, `/booking`, `/payment`, `/profile`, `/provider/*`, `/admin/*` | all | re-sign-in returns to the same page and state |
| 12 | Admin deletes a user while that user is signed in | U P | user is signed out with a message (today: stays "signed in", every call 403) |
| 13 | Profile per role: badge, third card (Partner With Us / Application status / Provider Hub / Admin Panel), save name/address | U A P AD | matches server state without re-sign-in |
| 14 | Header, drawer, BottomNav, Footer per role × width | all | role-correct links; Profile + notifications reachable at every width |
| 15 | Role changes while signed in (approve, revoke, make admin), then reload / refocus tab | U P AD | UI updates without re-sign-in |

### A2. Partner (provider) lifecycle
| # | Flow | Roles | Expected |
|---|---|---|---|
| 16 | Every partner entry point: header "Become a Partner", Home section, About, Footer (×2), Profile card, ProviderPolicy (×2), Login switch, chatbot | each role | right target per state; hidden for P |
| 17 | Guest → onboarding → sign in → back | G | back on onboarding, form data kept, no "Sign in as provider" offered |
| 18 | Step 1 business profile validation (incl. phone-only account with no email) | U | field errors; verified phone/email prefilled |
| 19 | Step 2 category/services/location (change category, toggle tiles, typed services) | U | services follow the category |
| 20 | Step 3 selfie: allow/deny camera, capture, retake, file upload (JPG, HEIC, >5 MB), jump back via stepper | U | camera stops; bad files rejected at pick time |
| 21 | Step 3 documents: ID as PDF, image, >5 MB; optional GST | U | accepted or rejected before submit |
| 22 | Step 4 submit; force 400 (exists), 413 (too big), 502 (upload failed); open both terms links | U | success screen or readable error; links resolve |
| 23 | Pending applicant visits Profile, onboarding, provider sign-in, `/provider/dashboard` | A | "under review" everywhere |
| 24 | Admin reviews (filter, search, View KYC; links expire after 5 min) | AD | documents open |
| 25 | Admin approves → applicant without re-sign-in | AD A | role provider, Provider Hub shows, applicant notified |
| 26 | Admin rejects with reason / without / presses Cancel | AD A | Cancel aborts; applicant sees reason; reapply path |
| 27 | Approved provider signs in via provider page (Google, email) and via customer page (Google, phone) | P | reaches dashboard either way |
| 28 | Dashboard stats, recent jobs, profile card | P | real numbers |
| 29 | Online/offline toggle → public listing, admin assign, broadcast, listing approval | P AD | only listing visibility changes |
| 30 | Request a service listing → admin approves/rejects | P AD | provider notified, status shown |
| 31 | Customer books provider's service (COD, online) → provider Accept | U P | provider notified; Accept works |
| 32 | Admin assigns booking to online / offline provider | AD P | "New Job Assigned" notification |
| 33 | Doorstep start code: right code, 5 wrong, reissue, locked after 3 reissues | P U | timer starts / lock message |
| 34 | Complete job; cash collected; rental fare confirm | P | booking paid / customer notified |
| 35 | Provider cancels pending and paid booking | P U AD | confirmation + reason; refund flagged |
| 36 | Admin revokes provider with an open job; deletes provider; re-approves after reject | AD P | open jobs handled; listings restored |
| 37 | Admin "Make Provider" on a user and on a rejected applicant | AD | application created/requeued, correct message |

### A3. Customer browse, booking, payment
| # | Flow | Roles | Expected |
|---|---|---|---|
| 38 | Home: hero cards, category tiles, featured rows, "See all" | G U | correct targets; Coming Soon disabled |
| 39 | Hero search: suggestion click and Enter | G U | right service/category |
| 40 | `/services` rail, items, search | G U | Coming Soon gated everywhere |
| 41 | Category page (incl. legacy ids `/category/20`, `/25`), "Show more", BOOK | G U | real services only; package sent |
| 42 | AC page and Home Salon page → BOOK | G U | booking page with a package |
| 43 | Service detail: pick package → Book Now (desktop card, phone bar, modal) | G U | `/booking/:slug?package…` |
| 44 | Coming Soon: toggle category in admin → home, `/services`, category, detail, direct `/booking/:slug`, `POST /bookings` | AD G U | blocked on every path incl. backend |
| 45 | City picker: search, pick, reload; GPS; refine street | G U | location kept; lists filtered by city |
| 46 | Language toggle across home, category, service, booking, payment, My Bookings, chatbot | G U | all text translated; choice kept |
| 47 | Guest clicks Book → sign in → back | G | same booking form, selections kept |
| 48 | Standard booking form (date, time, address, GPS) → Proceed | U | `/payment` |
| 49 | Rental booking (pickup/drop, route, date, time) | U | package or per-km price as configured; cash only |
| 50 | Payment page quote | U | shown price = server price; quote errors visible |
| 51 | Coupons: view, apply, remove, min order, one-per-user, 100 % coupon | U | discount shown = charged |
| 52 | Razorpay: success, fail, dismiss → retry from My Bookings, switch to COD | U | paid → confirmed; no duplicate booking |
| 53 | Refresh / back on `/payment` after booking created | U | same booking reused |
| 54 | My Bookings list, labels per status + payment state | U | "Awaiting payment" vs "Awaiting provider", refund state |
| 55 | Cancel (pending, confirmed, paid) | U AD | cancelled; coupon released if unpaid; refund flagged |
| 56 | Live timer card + start code visibility | U P | code only while confirmed |
| 57 | Notifications bell: refresh, mark read, delete; on phone/tablet | U P | reachable at every width |
| 58 | Contact form (5/hour limit) | G AD | saved; admin notified |
| 59 | Chatbot quick replies + free text | G U | facts match live catalogue and rules |

### A4. Admin panel
| # | Flow | Roles | Expected |
|---|---|---|---|
| 60 | Admin sign-in: Google, own password, non-admin signed in, deep link `/admin/users` while signed out | AD U | lands on the deep link |
| 61 | Dashboard stats vs DB (revenue = paid & not cancelled, IST) | AD | numbers match; no fake data |
| 62 | Alert bell (pending providers, new bookings, refunds, broadcasts, contacts) | AD | refund alerts not pushed out |
| 63 | Bookings: assign, Confirm/Start/Complete/Cancel, every legal and illegal transition | AD | only legal buttons shown |
| 64 | Refund queue: cancel a paid booking → filter → mark refunded | AD | queue can be cleared |
| 65 | Cash collected and rental fare from admin | AD | possible without the provider |
| 66 | Users: Make Provider, Revoke Provider, Make Admin (verified/unverified), Revoke Admin, last-admin guard, Delete | AD | correct messages; destructive actions confirmed |
| 67 | Users role filter (CLIENT/PROVIDER/ADMIN), search by email and phone | AD | filters work |
| 68 | Services CRUD, Active toggle, assign provider, approve/reject listing | AD | listing approval actually saved |
| 69 | Service requests approve/reject | AD P | provider notified |
| 70 | Categories CRUD, active, Coming Soon | AD G | customer site + backend reflect it |
| 71 | Coupons CRUD, expiry (end of day IST), redemptions | AD U | `/coupons/active` reflects it |
| 72 | Banners CRUD per section, image upload | AD G | home/category reflect it |
| 73 | Broadcast: all / users / providers / individual × email / in-site; second bulk send | AD | confirmation with count; 409 on overlap |
| 74 | Contact messages: open, archive, restore, delete, reply | AD | status saved |
| 75 | Admin demoted while panel open | AD | redirected with message, not empty lists |

---

## Part B — Inconsistencies and bugs

Severity: **High** = blocks a user, loses money or data · **Med** = wrong or confusing state · **Low** = copy/polish.

### B1. High
| # | Area | Problem | Evidence | Fix |
|---|---|---|---|---|
| H1 | Partner | `/login?redirect=/provider/onboarding` shows the customer "Welcome back… manage your bookings" page with a "Sign in as provider" switch. That switch leads to a page that refuses anyone not yet approved (no phone option either). | `pages/Login.jsx:160-163,271-276,527-536`; `routes/auth.js:167-190` | Partner context on login page; drop the switch there; route by status after a normal sign-in; remove `/auth/provider-google` |
| H2 | Partner | No application-status UI. Pending/rejected users see USER + "Partner With Us" → empty form → 400 "already exists". `GET /providers/status` exists but is never called. Success screen "Partner Portal" bounces a user to `/`. | `routes/providers.js:30-33,141-162`; `pages/Profile.jsx:576-690`; `pages/ProviderOnboarding.jsx:409-414`; `ProtectedRoute.jsx:33-35` | One status model (none/pending/rejected/approved) used by Profile, onboarding, header, footer |
| H3 | Auth | Saved user never refreshed; role/approval changes need a re-sign-in. **[live]** (your account) | `context/AuthContext.jsx:42-68` | `GET /auth/me` on load and tab focus |
| H4 | Partner | Rejected applicant dead end: cannot reapply (400), reason shown only as a sign-in error. | `routes/providers.js:30-33`; `routes/auth.js:184-186` | Status page with reason; let a rejected profile be resubmitted |
| H5 | Partner/Admin | Admin reject prompt: pressing Cancel still rejects (`prompt() \|\| ""` makes the `null` check dead). | `admin/pages/AdminProviders.jsx:49-52` | Check the raw prompt result for `null` |
| H6 | Partner/Admin | Rejecting, revoking, deleting or making-admin a provider leaves their open bookings assigned to an account that can no longer act; admin list then shows them as "Unassigned". | `routes/admin.js:548-572,795-801,825-828`; `admin/pages/AdminBookings.jsx:250-258` | Unassign open bookings, alert admins and customers |
| H7 | Partner | Approve/reject sends no notification or email; success screen promises "email & SMS confirmation". | `routes/admin.js:514-572`; `pages/ProviderOnboarding.jsx:380` | Notification + email on decision; drop SMS claim |
| H8 | Partner | Provider "Cancel" is one click, no reason, and cancels the customer's booking outright instead of releasing it for reassignment. | `pages/ProviderDashboard.jsx:770-776`; `routes/providers.js:364-398` | Confirm + reason; unassign instead of cancel |
| H9 | Booking | Coming Soon is enforced only in the frontend; quote and booking creation ignore it. **[live]** 16 approved services in Home Salon & Beauty and Construction & Interior Design are bookable by direct link. Home featured rows also skip the gate. | `services/pricing.js:22-37`; `routes/bookings.js:52-66`; `components/HomeFeaturedServices.jsx:107-121` | Reject in `resolveService` when category is coming-soon or inactive; gate featured rows |
| H10 | Booking | AC and Home Salon pages' BOOK sends no package; every such service has packages, so quote and booking return 400. | `pages/ACCategoryPage.jsx:101-103`; `pages/HomeSalonCategoryPage.jsx:112-114`; `services/pricing.js:49-51` | Send the package or route to `/service/:slug` |
| H11 | Booking | Rental package price replaced by km × perKmRate. **[live]** "Wedding Car Rental" has packages ₹7,999/₹9,999 and `perKmRate: 10` → a 10 km trip prices at ₹100. | `services/pricing.js:51-58`; `models/Service.js:110-114` | Price by package unless per-km is explicitly the model; set `perKmRate: 0` on package rentals |
| H12 | Booking | On phones the service page "Book Now" bar sits under the BottomNav and cannot be tapped. | `pages/ServiceDetail.jsx:338,350`; `components/layout/BottomNav.jsx:41-48` | Offset the bar above BottomNav |
| H13 | Booking | Category page invents services (4.8★, ₹499/₹898 packages) when the API returns none or is slow; BOOK leads to "Service not found" at payment. | `pages/Category.jsx:120-160,256-263` | Delete fallback; show loading/error |
| H14 | Admin | Refund queue can never be cleared: nothing sets `paymentStatus: "refunded"`, no UI action. | `models/Booking.js:75`; no setter in routes or src | `POST /admin/bookings/:id/refunded` + button |
| H15 | Admin | Admin cannot mark cash collected or confirm a rental fare (routes exist, no UI). | `routes/admin.js:676,690`; no caller in `src/admin` | Buttons on the booking card |
| H16 | Partner | Onboarding upload rules disagree with the server: UI says "PDF, PNG, JPG up to 10MB", server takes PNG/JPG/WebP ≤5 MB each, 10 MB body; form not saved across sign-in redirect. | `pages/ProviderOnboarding.jsx:1026,1029-1033`; `routes/providers.js:63-73`; `server.js:85-87` | Accept PDF server-side; compress photos; save draft |

### B2. Medium
| # | Area | Problem | Evidence |
|---|---|---|---|
| M1 | Auth | Phone and Google identities never merge → second, empty account; profile error says signing in will "link it". | `routes/auth.js:144,213-217,293` |
| M2 | Auth | Deactivated/deleted user stays "signed in"; 403 is not handled like 401; provider dashboard and admin pages render empty lists. | `middleware/auth.js:44-46`; `config/api.js:93` |
| M3 | Auth | Session expiry keeps only the path; `/payment` loses its query → "Service", ₹0, Pay 404. | `config/api.js:97-105` |
| M4 | Auth | Guest "Please sign in to book" links to bare `/login`; user lands on `/` and loses the service. | `pages/BookingPage.jsx:276,293` |
| M5 | Auth | Session expiry on onboarding sends to `mode=provider` login, which refuses applicants and ignores `redirect`. | `config/api.js:104`; `pages/Login.jsx:62-64,81-83` |
| M6 | Auth | Profile email/phone look editable but the server always rejects changes; fallback path can send `phone:""` and fail save. | `pages/Profile.jsx:58-70,778,803`; `routes/auth.js:289-294` |
| M7 | Auth | 768–1023 px: signed-in user has no route to Profile (BottomNav hidden, drawer has no "My Profile"); notifications bell missing below 1024 px. | `components/layout/BottomNav.jsx:41`; `components/layout/Layout.jsx:597,633,865-904` |
| M8 | Auth | No "Forgot password" for legacy email accounts; wrong-method sign-in gives only "Invalid email or password". | `pages/Login.jsx:455-515`; `routes/auth.js:121-124` |
| M9 | Auth | Sign-in responses differ by method (`profileUser` for phone, `publicUser` for others) → "Member since" etc. only for phone users. | `routes/auth.js:135,163,248` |
| M10 | Auth | Admin deep link lost on sign-in; 401 on any admin page goes to `/admin`. | `admin/pages/AdminLogin.jsx:58,78,97`; `config/api.js:102-103` |
| M11 | Partner | Customer booking auto-assigned to a service's provider sends the provider no notification; dashboard has no bell. | `routes/bookings.js:84-110`; `pages/ProviderDashboard.jsx:393-462` |
| M12 | Partner | Revoked provider keeps `approved`; provider sign-in succeeds then dashboard bounces to `/`; admin list still says "Approved Partner". | `routes/auth.js:167-190,251-266`; `admin/pages/AdminProviders.jsx:6-9` |
| M13 | Partner/Admin | Providers page: no Suspend/Re-approve; re-approval doesn't restore listings; going Online re-enables admin-disabled listings. | `admin/pages/AdminProviders.jsx:265-321`; `routes/admin.js:509-539`; `routes/providers.js:197-202` |
| M14 | Partner | Offline provider: listing approval 409 / booking assign 400 with messages that don't say "offline"; Providers broadcast skips offline providers. | `routes/admin.js:590,621,892,1087-1089` |
| M15 | Partner | Dashboard messages are green unless text contains "Failed"/"required" → errors look like success. | `pages/ProviderDashboard.jsx:504-506` |
| M16 | Partner/Admin | Admin "Make Provider" creates a stub application (no KYC) that blocks the user's real onboarding; UI says "User role updated to user". | `routes/admin.js:762-793`; `admin/pages/AdminUsers.jsx:70-74` |
| M17 | Partner | `register` has no server-side required fields; bad category id or missing type → 500. | `routes/providers.js:35-110` |
| M18 | Partner | Onboarding terms link `/provider/policy` has no route (404). | `pages/ProviderOnboarding.jsx:1153`; `App.jsx:106-109` |
| M19 | Partner | Copy promises weekly bank payouts, commissions, "payment guaranteed before work", "photo on your public profile" — none exist (no payout code; KYC private; COD exists). | `pages/ProviderOnboarding.jsx:394,453-470,914,972,1247`; `pages/ProviderPolicy.jsx` |
| M20 | Booking | Quote failures are silent; `/booking` and `/payment` not route-protected; guest sees URL price then "Not authorized". | `pages/PaymentPage.jsx:63-69,116`; `App.jsx` |
| M21 | Booking | Refresh/back on `/payment` loses the created booking → duplicate booking; coupon then "already used". | `pages/PaymentPage.jsx:14,130-153` |
| M22 | Booking | Unpaid online bookings never expire, can be paid after their date, keep the coupon. | `routes/payments.js:~103-125` |
| M23 | Booking | "Booking Confirmed" email/screen while status is `pending`. | `routes/bookings.js:~112-118`; `services/emailService.js:294-379`; `pages/PaymentPage.jsx:213` |
| M24 | Booking | My Bookings never shows payment state; paid cancellation just "Cancelled"; cancel prompt promises automatic refund (it is manual). | `pages/MyBookings.jsx:8-14,57-61` |
| M25 | Booking | Reschedule advertised (Contact: 24 h, Terms: 2 h) but does not exist. | `pages/Contact.jsx:29-30`; `pages/Terms.jsx:126` |
| M26 | Booking | "Pay After Service — no advance payment" on every service; payment page defaults to Razorpay prepay. | `i18n/locales/en.json:160-161`; `pages/PaymentPage.jsx:10` |
| M27 | Booking | Fake strike-through "was" price (1.25 × real) on cards and packages. | `components/serviceDetail/BookingCard.jsx:47`; `PackagesSection.jsx:33` |
| M28 | Booking | 100 % coupon leaves "Pay ₹0" default → 400 "Nothing to pay online". | `pages/PaymentPage.jsx:10,627`; `routes/bookings.js:68-70` |
| M29 | Booking | Rental pickup time defaults to 09:00 → same-day booking after 09:00 rejected. | `pages/BookingPage.jsx:210`; `services/pricing.js:198-206` |
| M30 | Booking | Searched location saved without `source: "manual"` → dropped on reload. | `components/layout/Layout.jsx:102-113`; `context/LocationContext.jsx:357-376` |
| M31 | Booking | City choice does nothing (catalogue sets `cities: []`); featured rows overwrite city-filtered data. | `seed/loadCatalogue.js:~157`; `components/HomeFeaturedServices.jsx:467-470` |
| M32 | Booking | Chatbot prompt/fallback has stale services, prices and payment rules; promotes Coming Soon salon. | `routes/ai.js:~17-35`; `components/chatbot/chatFallback.js:16-95` |
| M33 | Booking | Hero has hard-coded services/prices/ratings that disagree with the catalogue. | `components/Hero.jsx:39-221` |
| M34 | Booking | Site-wide banner "Tiptobook is Coming soon!" while live bookings and payments run. **[live]** | `components/common/NoticeMarquee.jsx:36-57` |
| M35 | Admin | "Start" shown on pending bookings and "Confirm" on unpaid online bookings — both always 409. | `admin/pages/AdminBookings.jsx:276,285`; `services/bookingStatus.js:17,49-51` |
| M36 | Admin | Admin Cancel: no confirmation, no reason, even when it triggers a refund; list row not refreshed after status change. | `admin/pages/AdminBookings.jsx:54-56,303-311` |
| M37 | Admin | Booking card lacks payment status, scheduled time, address, phone, Razorpay id, history. | `admin/pages/AdminBookings.jsx:199-235` |
| M38 | Admin | Provider dropdown enabled on finished bookings (409); choosing "Unassigned" silently strands a confirmed booking. | `admin/pages/AdminBookings.jsx:248-251`; `routes/admin.js:627-632` |
| M39 | Admin | Services page Approve/Reject does nothing (field not editable) but shows success. | `admin/pages/AdminServices.jsx:237-243`; `routes/admin.js:255-259` |
| M40 | Admin | Service Active toggle can republish a retired service of a rejected provider → new bookings auto-assigned to a dead provider. | `routes/admin.js:262-322` |
| M41 | Admin | Users: CLIENT filter always empty (`"client"` vs `"user"`); Delete shown on admins (always 400); Make Admin on a provider silently retires their services; no deactivate/reactivate; "permanently delete" copy is wrong; phone users unsearchable. | `admin/pages/AdminUsers.jsx:88,104-110,178,250-258,294`; `routes/admin.js:794-833` |
| M42 | Admin | Approve possible with zero KYC; "other" documents never rendered. | `admin/pages/AdminProviders.jsx:213-234` |
| M43 | Admin | Broadcasts skip phone-only users even for in-site channel; no confirmation before "All Users". | `routes/admin.js:887,923`; `admin/pages/AdminNotifications.jsx:20-52` |
| M44 | Admin | Dashboard revenue inflated (`max(server, client)` incl. unpaid COD); hard-coded trends; fake donut on empty data; fake settings (maintenance, backup) and dead header search. | `admin/pages/AdminDashboard.jsx:207-214,255-262,335-360`; `admin/components/AdminLayout.jsx:224-227,289-302` |
| M45 | Admin | Fetch failures render as empty lists; "extra payment" refunds never enter the refund queue. | `admin/pages/AdminBookings.jsx:27-29`; `routes/payments.js:100-110` |

### B3. Low
| # | Problem | Evidence |
|---|---|---|
| L1 | Phone users: blank email in header dropdown; "Currently signed in as ." on admin page | `Layout.jsx:746`; `AdminLogin.jsx:248` |
| L2 | Raw Firebase errors on customer login ("auth/popup-closed-by-user") | `Login.jsx:86-89` |
| L3 | Firebase session left open when backend refuses customer/provider sign-in | `AuthContext.jsx:103-119,201-213` |
| L4 | "Welcome back" shown to new users; "Continue with Email" label in phone mode | `Login.jsx:161,275,421` |
| L5 | Sign-out lands on different pages per surface | `Layout.jsx:754,898`; `ProviderDashboard.jsx:376,453`; `Profile.jsx:101-104` |
| L6 | Footer "Become a Partner"/"Provider Sign In" and Home partner section shown to providers | `Footer.jsx:82-85`; `Home.jsx:101-150` |
| L7 | "All sign-in attempts are logged" — no such logging [unsure] | `AdminLogin.jsx:432` |
| L8 | Policy requires bank/UPI + background check; onboarding collects neither | `ProviderPolicy.jsx` §1 |
| L9 | Listing shows "Approved" when not live; no edit/withdraw; debug-style red submit button | `ProviderDashboard.jsx:984-1040` |
| L10 | Camera keeps running when jumping back via stepper | `ProviderOnboarding.jsx:516-519` |
| L11 | Category change keeps AC services; tile toggle overwrites typed services; verified phone not prefilled | `ProviderOnboarding.jsx:104-120,169-181` |
| L12 | Chatbot says "Become a Partner" is in the header (only for signed-out) | `chatFallback.js:87` |
| L13 | No provider profile edit screen though `PUT /providers/me` exists | `ProviderDashboard.jsx` |
| L14 | Admin review card omits category/services/address; Approve has no confirm | `AdminProviders.jsx:198-216,303-311` |
| L15 | Provider "Gross Volume" counts uncollected COD | `ProviderDashboard.jsx:281-283` |
| L16 | `/services` item cards not Coming-Soon gated | `Services.jsx:1690-1700` |
| L17 | Geocoding defaults to Patna/Bihar for everyone | `LocationContext.jsx:152,155,533` |
| L18 | Hinglish covers only catalogue/detail; booking, payment, My Bookings, nav are English | `BookingPage.jsx`, `PaymentPage.jsx`, `MyBookings.jsx`, `Layout.jsx` |
| L19 | Placeholder trust badges, app-store links, old `quicksathi9@gmail.com` support address | `Category.jsx:475-490`; `Footer.jsx:133,189,226`; `Contact.jsx:179` |
| L20 | Dead code: `onBookNow`, `LocationBanner`, unreachable Coming Soon banner, mock-data comment, "time optional" label but required | `Home.jsx:25-50`; `Category.jsx:268 vs 493`; `BookingPage.jsx:240` |
| L21 | Admin: Bookings total capped at 200, no pagination; broadcast copy (BCC, "any email", SMTP); sidebar vs page title; listener leak | `AdminBookings.jsx:120`; `AdminNotifications.jsx:73,305`; `AdminDashboard.jsx:188` |

### B4. Ops / production (from the earlier checks)
| # | Problem | Evidence |
|---|---|---|
| O1 | Railway API runs with `NODE_ENV` unset ("env":"development"): strict env checks off, raw error messages to clients, seed guard off. **[live]** | `/api/health`; `server.js:37,154`; `config/validateEnv.js:38` |
| O2 | Docs and `render.yaml` say Render; production is Railway | `docs/developer-walkthrough.md` §10; `render.yaml` |
| O3 | Local `.env` points at the production Atlas cluster | `quicksathi_backend/.env` |
| O4 | 0 private KYC files ever uploaded; Railway Cloudinary config unverified **[live]** | Cloudinary `authenticated` resources = 0 |
| O5 | Workers preview URLs are not Firebase-authorized domains | `wrangler.json` `preview_urls: true`; Firebase authorizedDomains |
| O6 | A second admin account was granted 2026-12-19 07:41 UTC — confirm it was intended **[live]** | users collection |
