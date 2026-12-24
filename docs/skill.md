# skill.md - SkillConnect AI build prompts (compact version)

This file replaces SkillConnect_Build_Prompts.md. Delete the old file from docs/ so agents do not read it.
Put THIS file at docs/skill.md.

HOW TO USE (short)
1. Order: 0A, 0B (teammate) -> F1-F10 (customer side) -> P1-P3 (provider side) -> B1-B3 (rest of backend) -> F11-F12
   (connect new features + admin panel) -> AI1-AI2 (AI) -> Z1 (polish).
2. One step per AI session. Test it, commit it, then do the next step. Do not skip steps.
3. Chat-only AI (ChatGPT/Claude web): paste AGENTS.md + MASTER CONTEXT + the step. Steps marked "needs Section 2" also need
   SECTION 2. Repo-aware agents (Antigravity, Codex...): just say "Do step F4 from docs/skill.md" - they read the rest.
4. If the AI stops mid-way: "Continue exactly where you stopped, starting with the next unfinished file."
5. Never paste .env files. If a step fails, use the BUG TEMPLATE at the end.

---

## MASTER CONTEXT (paste first; kept short on purpose)

```text
PROJECT: SkillConnect AI, a local service marketplace (Bangladesh). Roles: "Customer", "Provider", "Admin".
I am NOT a programmer: explain in simple words, give exact commands and where to click, keep changes small.
STACK: backend (Node/Express/PostgreSQL, already built) in /backend. Frontend React + Vite + JavaScript + plain CSS in /frontend.
Frontend libraries allowed ONLY: react-router-dom, lucide-react, react-hot-toast. No Tailwind, UI kits or axios (use fetch).
API base: VITE_API_URL=http://localhost:5000/api . Auth header: "Authorization: Bearer <token>".
Responses: { success, message, data }. Errors: { success:false, message, errors?:[...] }. 201 create, 400 invalid input,
401 login needed, 403 wrong role, 404, 409.
IDs are BIGINT and arrive as STRINGS ("12"): compare with String(a) === String(b), never === with a number.
Prices and ratings are numbers. Dates are "YYYY-MM-DD".

CURRENT API (works TODAY):
POST /auth/register {full_name,email,password(min 8, letter+number),phone?(7-15 digits, optional +),role:"customer"|"provider"} -> data.user
POST /auth/login {email,password} -> data{token, user{user_id,full_name,email,phone,role}} | POST /auth/logout | GET /auth/me -> data.user
GET/PUT /users/profile {full_name?,phone?} -> data.user
GET /categories (public) -> data.categories[{category_id,category_name,description}]
GET /providers (needs login until task 0A) ?keyword,category_id,location,min_budget,max_budget,min_rating,page,limit(default 10,max 50)
  -> data{providers[{provider_id,user_id,full_name,bio,skills,location,min_budget,max_budget,availability,avg_rating,categories[]}],
     pagination{page,limit,total}}
GET /providers/:id -> data{provider, services[{service_id,title,description,price,category_id,category_name}]}
GET/PUT /providers/profile (Provider) {bio,skills(text),location,min_budget,max_budget,availability} -> data.provider (has provider_id)
GET /services ?category_id,provider_id,keyword,page,limit -> data{services[{service_id,title,description,price,provider_id,
  provider_name,category_id,category_name}],pagination}
POST /services (Provider) {category_id,title,description?,price?} -> data.service
POST /bookings (Customer) {service_id,booking_date,address,note?} -> data.booking
GET /bookings/my (Customer) and GET /bookings/requests (Provider) ?status=Pending|Accepted|Rejected,page,limit
  -> data{bookings[{booking_id,booking_date,address,note,status,created_at,service_id,service_title,price,provider_id,
     provider_name,provider_phone,customer_id,customer_name,customer_phone}],pagination}
PATCH /bookings/:id/status (Provider) {status:"Accepted"|"Rejected"} (Pending only) -> data.booking{booking_id,status}
GET /notifications ?is_read,page,limit -> data{notifications[{notification_id,message,is_read,created_at}],unread_count,pagination}
PATCH /notifications/:id/read
NOT AVAILABLE YET: reviews, cancel/complete booking, edit/hide service, mark-all-read, admin lists, AI.
Show a phone number only when the booking status is Accepted. Never show provider.phone from search results.
A new provider account already has an empty profile (provider_id exists).

DESIGN (Fiverr-like: clean, white and green, lots of space): brand #1DBF73 (icons/accents), primary #0F8550 (buttons/links),
hover #0B6B41, green-50 #E8F8F0, ink #1A1A1A, text #404145, muted #62646A, border #DADBDD, surface #F7F7F7.
Status badges (text/background): Pending #B45309/#FEF3C7, Accepted #0B6B41/#D1F2E1, Rejected #B91C1C/#FEE2E2,
Completed #1D4ED8/#DBEAFE, Cancelled #4B5563/#E5E7EB. Font Inter + system fallback. Radius 8px inputs/buttons, 12px cards.
Container max 1200px. Money like ৳1,200. Dates like "12 Jan 2027". Avatar = coloured circle with initials.
UX: simple navigation (top navbar + tabs inside dashboards, no sidebars). Mobile first, must work at 360px width. Every data
page has a loading skeleton, an empty state and an error state with Retry. Forms check input first, show server errors,
show a loading button, and use toast messages. Visible keyboard focus. Text at least 14px.
ROUTES: / /services /providers/:id /assistant /login /register /dashboard /profile /notifications /provider /provider/requests
/provider/services /provider/profile /admin /admin/users /admin/categories /admin/services /admin/reviews *
FRONTEND FOLDERS (frontend/src): components/ui, components/layout, components/common, context, pages, services, hooks, utils, styles.
RULES FOR YOU: do only this step, keep existing code, use only the API above (ask me if a field is missing), no secrets.
At the end: list changed files and tell me in plain words how to test.
```

---

## SECTION 2 - LATER API (only for steps marked "needs Section 2")

```text
LATER API (added by steps B1-B3 and AI1). Everything in CURRENT API stays the same, plus:
BOOKING statuses: Pending, Accepted, Rejected, Completed, Cancelled. PATCH /bookings/:id/status {status} for BOTH roles:
  Provider: Pending->Accepted|Rejected, Accepted->Completed. Customer: Pending->Cancelled. Booking objects also get
  review_rating and review_comment (null if no review).
NOTIFICATIONS: PATCH /notifications/read-all -> data{updated}
SERVICES: GET /services/my (Provider) -> data{services[{service_id,title,description,price,is_active,category_id,category_name}],pagination}
  PUT /services/:id {category_id?,title?,description?,price?,is_active?} -> data.service | DELETE /services/:id (hides it, message only)
  Public lists show only active services.
REVIEWS: POST /reviews (Customer) {booking_id,rating 1-5,comment?} (booking must be Completed, one review per booking)
  -> 201 data.review{review_id,booking_id,rating,comment,created_at}
  GET /providers/:id also returns data.reviews[{review_id,rating,comment,created_at,customer_name,service_title}];
  provider objects also have review_count.
ADMIN (Admin only):
  GET /admin/stats -> data{stats{users,customers,providers,services,bookings,pending_bookings,completed_bookings,reviews,categories},
    recent_bookings[{booking_id,service_title,customer_name,provider_name,status,created_at}],recent_users[{user_id,full_name,role,created_at}]}
  GET /admin/users ?q,role,page,limit -> data{users[{user_id,full_name,email,phone,role,created_at}],pagination}  (view only)
  GET /admin/categories -> data{categories[{category_id,category_name,description,services_count}]}
  POST /admin/categories {category_name,description?} | PUT /admin/categories/:id {category_name?,description?}
  DELETE /admin/categories/:id (409 if it still has services)
  GET /admin/services ?q,category_id,page,limit -> data{services[{service_id,title,price,is_active,provider_name,category_name,created_at}],pagination}
  PATCH /admin/services/:id/status {is_active}
  GET /admin/reviews ?is_hidden,page,limit -> data{reviews[{review_id,rating,comment,is_hidden,created_at,customer_name,provider_name,service_title}],pagination}
  PATCH /admin/reviews/:id/visibility {is_hidden}
AI (any logged-in user):
  POST /ai/chat {message, history?[{role:"user"|"assistant",text}]} -> data{reply, suggested_category{category_id,category_name}|null}
  POST /ai/recommend {description?,category_id?,location?,max_budget?} -> data{recommendations[{reason, provider{same fields as a provider object}}]}
```

---

# PART 0 - Two small backend tasks (give these to a teammate FIRST)

### 0A - Public provider browsing
```text
TASK 0A (backend only, tiny). Let visitors browse providers without logging in.
1) backend/src/routes/providerRoutes.js: remove `authenticate` from GET "/" and GET "/:id" ONLY. Keep GET/PUT "/profile"
   protected for Providers and keep "/profile" declared BEFORE "/:id".
2) backend/src/controllers/providerController.js: remove `u.phone,` from PROVIDER_SELECT so phone numbers are not public.
3) Run npm test; if a test fails because of this, fix that test only.
Change nothing else. Tell me in simple words how to check: open http://localhost:5000/api/providers in the browser WITHOUT
logging in - it must show providers (not an error).
```

### 0B - Small demo data script (no reviews)
```text
TASK 0B (backend only). Create demo data so the website is not empty. Keep it simple.
1) Add two categories to database/seed.sql with ON CONFLICT DO NOTHING: 'Tutoring' and 'Car Mechanic'.
2) Create backend/src/scripts/seedDemo.js and the npm script "seed:demo" (look at seedAdmin.js for the style, the env loading and
   the bcrypt package/rounds used in authController.js). It must refuse to run when NODE_ENV=production and be safe to run twice
   (if customer1@demo.com already exists, print "Demo data already exists" and stop).
3) It creates (password for everyone: Demo@1234):
   - 2 customers: customer1@demo.com, customer2@demo.com (Bangladeshi names, phone numbers like 01712345678)
   - 6 providers: provider1@demo.com ... provider6@demo.com with realistic Bangladeshi names, a short bio, comma-separated skills,
     location (mostly Khulna, also Dhaka and Rajshahi), budget range in BDT, availability text like "Sat-Thu, 9am-7pm".
     Their provider_profiles rows already get created for Provider accounts - fill them (insert if missing).
   - Set provider_profiles.avg_rating directly to demo values between 4.1 and 4.9 (reviews do not exist yet; these are fake demo ratings).
   - 10-12 service_listings spread over ALL 7 categories with realistic titles, short descriptions and prices between 300 and 3000.
   - 8 bookings from the two customers in mixed statuses (Pending, Accepted, Rejected) with dates a few days in the future,
     plus matching notifications (a few unread for providers and customers).
4) Print the demo logins at the end. Run: npm run db:init, npm run seed:demo, npm test and report in simple words.
Change nothing else.
```

---

# PART 1 - Frontend: customer side (order: Home, Login, Register, Dashboard, Profile, main pages, AI page)

### F1 - Project setup + design system
```text
STEP F1 (frontend only). In /frontend create (or reset) a Vite + React (JavaScript) app. Install only react-router-dom,
lucide-react, react-hot-toast. Add frontend/.env.example with VITE_API_URL=http://localhost:5000/api and VITE_AI_MODE=mock.
Build the design system from the MASTER CONTEXT:
- src/styles/tokens.css (colours, spacing, radius, shadows), global.css (reset, typography, container, focus ring, reduced
  motion), ui.css (component styles).
- src/components/ui: Button (primary/secondary/ghost/danger, sizes, loading), Input, Select, Textarea (label, hint, error),
  Switch, Card, Badge (incl. the 5 booking statuses), Avatar (initials), StarRating (display + clickable), Modal (focus trap, Esc),
  ConfirmDialog, Spinner, Skeleton, EmptyState, Pagination, Tabs, PageHeader, Alert.
- src/utils/format.js: formatMoney (৳1,200), formatDate ("12 Jan 2027"), timeAgo, initials.
- A temporary page /styleguide showing every component, so I can check the look.
Done when npm run dev works with no console errors and /styleguide looks clean on desktop and at 360px.
```

### F2 - API client, login state, routes
```text
STEP F2 (frontend only). Build the foundation (no visual design needed).
- src/services/api.js: fetch wrapper using VITE_API_URL; adds the Bearer token (localStorage key "sc_token"); reads the
  { success, message, data } format; throws an ApiError with message, status and errors[]. On 401 for a request that HAD a token
  (not login), clear the session, show toast "Your session expired. Please log in again." and go to /login.
- src/services/*.js (functions only): authService, userService, providerService, categoryService, serviceService, bookingService,
  notificationService - exactly matching the CURRENT API.
- src/context/AuthContext.jsx: user, token, loading (restore session with GET /auth/me on start), login(), register()
  (registers, then logs in automatically), logout() (call API but always clear local state), isCustomer/isProvider/isAdmin.
- src/components/common/ProtectedRoute.jsx ({ roles }): spinner while loading; guests -> /login (remember where they wanted to
  go); wrong role -> their own home. Helper getHomePath(role): Customer /dashboard, Provider /provider, Admin /admin.
- src/App.jsx: BrowserRouter with ALL routes from the MASTER CONTEXT, lazy-loaded placeholder pages ("Coming soon"), and <Toaster/>.
Done when: every route opens, /dashboard while logged out goes to /login, no console errors.
```

### F3 - Layout: navbar, footer, 404
```text
STEP F3 (frontend only). Shared layout with SIMPLE navigation.
- Layout (Navbar + page area + Footer), scroll to top on page change, soft fade-in, "Skip to content" link.
- Navbar: sticky white bar. Left: logo (green rounded square + "SkillConnect" with "AI" in green). Links: "Browse Services",
  "AI Assistant" (active link has a green underline). Right when logged OUT: "Log in" (ghost) + "Join" (primary). Right when
  logged IN: bell with unread badge (GET /notifications?limit=1 on load and every 60 seconds; click goes to /notifications) and
  an avatar menu: Dashboard (role based), Profile, Log out. Close menus on outside click, Esc and page change.
- Mobile (<1024px): hamburger opens a full-width menu with the same items and big touch targets.
- Footer: logo, one line about the site, small link columns, copyright.
- NotFound page with a friendly message and buttons "Go home" and "Browse services".
Done when it works on desktop and at 360px and the menu is keyboard friendly.
```

### F4 - Landing / Home page
```text
STEP F4 (frontend only). Build the Home page "/".
1) Hero (white with a soft green accent, not heavy): headline "Find the right local professional, fast", short text, a large
   search bar (keyword + category select + Search button) going to /services?keyword=..&category_id=.., and chips of popular categories.
2) "Popular services": category cards from GET /categories with lucide icons (Electrical=Zap, Plumbing=Droplets, Cleaning=Sparkles,
   Painting=Paintbrush, Appliance Repair=Wrench, Tutoring=GraduationCap, Car Mechanic=Car, others=Briefcase) -> /services?category_id=ID.
3) "How it works": 3 steps (Search or ask the AI -> Compare and book -> Get it done).
4) "Top rated professionals": 4 cards from GET /providers?limit=4 sorted as returned. Create the reusable ProviderCard
   (components/common/ProviderCard.jsx): avatar, name, location, stars + avg_rating ("New" if 0), up to 2 category badges,
   budget range like "৳500 - ৳2,000" (or "Budget not set"), link to /providers/:id. If the request fails with 401 (visitor before
   task 0A) or there are no providers, hide this section quietly.
5) "Try the AI Assistant" banner linking to /assistant, and a "Become a provider" banner linking to /register.
Skeletons while loading, error state with Retry, fully responsive.
```

### F5 - Login and Register pages
```text
STEP F5 (frontend only). Build /login and /register (split layout: left green panel with headline "Find trusted local
professionals" and 3 benefits, hidden on mobile; right white card with the form).
Login: email, password with show/hide, loading button, link to register. After success go back to the page the user wanted, else
getHomePath(role). Show errors inline and as a toast. Logged-in users are redirected away.
Register: first choose with two big cards "I need a service" (customer) or "I offer services" (provider); then full name, email,
phone (optional), password with a live hint (8+ characters, letter + number), confirm password. Check the input like the backend
rules (valid email, phone 7-15 digits, password rule) on blur and on submit; show the server's errors[] if any. After success the
user is logged in automatically: providers go to /provider/profile with a toast "Welcome! Complete your profile so customers can
find you"; customers go to /dashboard.
Done when I can register a customer and a provider, log out, log in again, and a wrong password shows a clear message.
```

### F6 - User (Customer) dashboard
```text
STEP F6 (frontend only). Build /dashboard (Customer only).
Header "Hello, <first name>" with a "Find a service" button. Three stat cards (Pending, Accepted, Rejected) - get each count with
GET /bookings/my?status=X&limit=1 and read pagination.total. Tabs: All / Pending / Accepted / Rejected, each loads
GET /bookings/my?status=...&page=..&limit=8 with Pagination. Booking card: service title (link to /providers/:provider_id),
provider name, date, address, price, status Badge, "requested 2 days ago". Show the provider's phone with a "Call" link ONLY when the
status is Accepted. Friendly empty state per tab ("No pending bookings") with a "Browse services" button. No cancel or review
buttons yet. Skeletons and error + Retry.
Done when it shows the demo customer's bookings correctly.
```

### F7 - Profile page
```text
STEP F7 (frontend only). Build /profile (any logged-in user).
Card with a big avatar (initials), role badge, read-only email, editable full name and phone with the same validation as register.
Save button with loading -> PUT /users/profile, update the user in AuthContext, toast. For Providers add a link/button
"Edit your provider profile" -> /provider/profile.
Done when changing the name updates the navbar menu immediately.
```

### F8 - Main pages: browse providers + provider page
```text
STEP F8 (frontend only). Build /services and /providers/:id.
/services: the URL query string is the single source of truth (keyword, category_id, location, min_budget, max_budget, min_rating,
page) so links, refresh and the Back button work. Desktop: filter panel on the left (category select, location text, budget min/max,
minimum rating chips 4+/3+/Any, "Clear all"). Mobile: a "Filters" button opens the same panel in a bottom sheet with Apply.
Top bar: result count, keyword search box (wait 400ms after typing), removable chips for active filters. Results: grid of
ProviderCard (1 column mobile, 2 tablet, 3 desktop), 9 per page with Pagination, skeletons, EmptyState with "Clear filters".
If the API answers 401 and the user is a visitor, show an EmptyState "Please log in to browse providers" with Log in / Join buttons.
/providers/:id: header (big avatar, name, location, stars, availability text), "About" (bio) and skills as chips, "Services" list
(title, description, category badge, price, "Book now" button), and a sticky side card on desktop ("Budget range", availability,
"Book now"). Booking opens in step F9: for now "Book now" calls onBook(service) which does nothing. Visitor clicking "Book now" ->
/login (come back after). Provider/Admin users see the button disabled with the hint "Only customers can book".
Show a "No reviews yet" note (reviews arrive in a later step). 404 state if the provider does not exist.
Done when filters, paging and the provider page work with demo data.
```

### F9 - Booking
```text
STEP F9 (frontend only). Build the booking modal and connect it to every "Book now" button.
components/common/BookingModal.jsx (Customer only): shows the chosen service (title, provider, price); fields: date (not in the
past), address (required), note (optional, 300 character counter). Check input, then POST /bookings. On success show a success
view inside the modal ("Request sent! The provider will respond soon.") with buttons "View my bookings" (/dashboard) and "Close",
plus a toast. Prevent double submit, show server errors, return focus to the button when closed.
Done when a customer can send a request and it appears in the dashboard as Pending.
```

### F10 - AI Interaction page (works now with a mock, real AI comes later)
```text
STEP F10 (frontend only). Build /assistant (any logged-in user; visitors see "Log in to use the AI Assistant").
Two tabs: "Chat Assistant" and "Find a Provider".
Chat: message list (user bubbles right in green, assistant bubbles left in light grey), input with Send, "typing..." indicator,
suggestion chips ("My tap is leaking", "I need a fan repaired", "Who can paint my room?"), auto scroll, Enter sends.
When the reply has suggested_category, show a chip "Browse <category>" linking to /services?category_id=ID.
Find a Provider: form (describe your problem, category select, location, maximum budget) -> shows up to 3 recommendation cards
(ProviderCard + a green "Why this provider" box with the reason + View profile button).
Create src/services/aiService.js with chat({message,history}) and recommend({description,category_id,location,max_budget}) returning
EXACTLY these shapes: chat -> { reply, suggested_category:{category_id,category_name}|null } ; recommend -> { recommendations:
[{ reason, provider:{...provider object} }] }.
If import.meta.env.VITE_AI_MODE === "mock" (default): chat() waits about 800ms and answers from simple keyword rules (light/fan/
wiring/switch -> Electrical; leak/tap/pipe/toilet -> Plumbing; clean -> Cleaning; paint -> Painting; fridge/AC/washing machine ->
Appliance Repair; teach/tutor/exam -> Tutoring; car/bike/engine -> Car Mechanic) with a friendly reply and the matching category
looked up from GET /categories; unknown text gets a polite "Tell me more about the problem". recommend() calls the REAL
GET /providers with the category/location/max_budget filters and returns the top 3 by avg_rating with a made-up reason like
"Highly rated for <category> in <location>". If VITE_AI_MODE === "api": call POST /ai/chat and POST /ai/recommend (later step AI2).
Show a small grey note "AI preview - answers are simulated" only in mock mode.
Done when I can chat, get a category chip, and get provider recommendations, on desktop and at 360px.
```

---

# PART 2 - Frontend: provider side

### P1 - Provider dashboard + booking requests
```text
STEP P1 (frontend only). Build the provider area: a shared header with Tabs (Overview, Requests, My Services, Profile) for
/provider, /provider/requests, /provider/services, /provider/profile (Provider only; no sidebar).
Overview (/provider): stat cards Pending / Accepted / Rejected (GET /bookings/requests?status=X&limit=1 -> pagination.total),
the 5 latest requests, and a "Complete your profile" banner with a progress bar when bio, skills, location, budget or
availability is empty or the provider has no service (check with GET /providers/profile and GET /services?provider_id=ID).
Requests (/provider/requests): status Tabs All/Pending/Accepted/Rejected + Pagination. Card: customer name, service, date, address,
note, price, status Badge. Pending cards get "Accept" and "Reject" (Reject asks a ConfirmDialog) -> PATCH /bookings/:id/status then
refresh + toast. Show the customer phone only for Accepted. Skeletons, empty and error states.
Done when I can accept and reject the demo bookings.
```

### P2 - Provider services + profile
```text
STEP P2 (frontend only). Build /provider/services and /provider/profile.
My Services: get provider_id from GET /providers/profile (data.provider.provider_id), then list GET /services?provider_id=ID&limit=50.
Cards with title, category badge, price. Button "Add service" opens a modal (category select from GET /categories, title,
description, price) -> POST /services, then refresh. Empty state: "Customers can only find you after you add a service."
(Edit and hide buttons come in a later step - do not add them now.)
Profile: bio (textarea), skills as a tag input (Enter or comma adds a tag; send as one comma-separated text), location, minimum and
maximum budget (min must not be above max), availability text -> PUT /providers/profile, success toast. Show a completeness bar.
Done when a new provider can fill the profile, add a service and then appear in /services.
```

### P3 - Notifications
```text
STEP P3 (frontend only). Build notifications for all roles.
- Hook/context that loads GET /notifications?limit=8 now and every 60 seconds (pause when the tab is hidden) and gives
  { notifications, unreadCount, refresh, markRead(id) }.
- Navbar bell opens a dropdown: unread items have a green dot and light green background, each shows the message and timeAgo.
  Clicking one calls PATCH /notifications/:id/read and goes to /dashboard (Customer) or /provider/requests (Provider).
  Footer link "View all".
- /notifications page: tabs All / Unread, list with Pagination (15 per page), same click behaviour, empty state "You're all caught up".
  (The "Mark all as read" button is added in a later step.)
Done when a customer booking makes the provider's bell show a number within a minute or after refresh.
```

---

# PART 3 - Rest of the backend (simple, no complex security)

Rules for B1-B3 (add this line to each): keep it simple - NO account blocking, NO rate limiting, NO email checks; keep the existing
bcrypt/JWT/role checks; change database tables with an extra migration file that is safe to run many times.

### B1 - Bookings, services, notifications upgrade (needs Section 2)
```text
STEP B1 (backend only; keep it simple: no account blocking, no rate limiting; keep the current password/token/role checks).
Implement the BOOKING, NOTIFICATIONS and SERVICES parts of SECTION 2 exactly (same URLs, fields and response keys).
1) Database: update database/schema.sql for fresh databases AND create database/migration_001.sql for existing ones (safe to run
   many times: ADD COLUMN IF NOT EXISTS, drop and re-add the status CHECK): bookings.status allows Pending, Accepted, Rejected,
   Completed, Cancelled; service_listings gets is_active BOOLEAN NOT NULL DEFAULT TRUE. Make src/scripts/initDb.js run schema,
   then migration, then seed.
2) Replace PATCH /bookings/:id/status so BOTH roles can use it (authorize Customer and Provider): Provider Pending->Accepted|
   Rejected and Accepted->Completed on their own bookings; Customer Pending->Cancelled on their own bookings. Wrong state -> 409,
   not yours -> 404. Notify the other person. Keep the listing filter ?status= working with all 5 statuses.
3) Bookings lists: add review_rating and review_comment (LEFT JOIN reviews, null when none). Creating a booking for a hidden
   (inactive) service -> 404 "Service not found".
4) PATCH /notifications/read-all (declare it BEFORE "/:id/read").
5) Services: GET /services/my, PUT /services/:id (owner only), DELETE /services/:id (owner only, sets is_active=false, message
   "Service listing removed"). GET /services, GET /providers/:id services and provider categories show only active services.
6) Add tests for cancel, complete, wrong state, read-all, my services, edit and hide. Run npm run db:init and npm test.
End with a list of every endpoint you added/changed and its exact response keys.
```

### B2 - Reviews (needs Section 2)
```text
STEP B2 (backend only; simple, no extra security work).
1) Database (schema.sql + migration_002.sql, safe to run many times): provider_profiles.review_count INTEGER NOT NULL DEFAULT 0;
   reviews.is_hidden BOOLEAN NOT NULL DEFAULT FALSE. Check the reviews table that already exists (review_id, booking_id, rating,
   comment, created_at) and use it; booking_id must be unique. Update initDb.js to run the new migration.
2) New src/controllers/reviewController.js + src/routes/reviewRoutes.js mounted at /api/reviews. POST /reviews (Customer only):
   { booking_id, rating integer 1-5, comment? up to 1000 chars }. The booking must belong to this customer and be Completed
   (else 400/403/404); one review per booking (409). In ONE transaction insert the review, then run an exported helper
   recalcProviderRating(client, providerId) that sets provider_profiles.avg_rating = ROUND(AVG(rating) of NON-hidden reviews, 1)
   and review_count = their count (0 if none). Notify the provider ("You received a new review").
3) GET /providers/:id also returns data.reviews (latest 20 non-hidden: review_id, rating, comment, created_at, customer_name as
   first name + last initial like "Rahim U.", service_title). Provider objects (list, detail, own profile) include review_count.
4) If src/scripts/seedDemo.js exists: extend it (still safe to run twice) to mark 4 demo bookings Completed, add reviews for them
   and call recalcProviderRating, replacing the fake demo ratings for those providers.
5) Tests: not completed -> 400, success, duplicate -> 409, rating updated. Run npm run db:init and npm test.
End with every endpoint added/changed and its exact response keys.
```

### B3 - Admin backend (needs Section 2)
```text
STEP B3 (backend only; simple: NO account blocking - admins can only VIEW users).
Create src/controllers/adminController.js and extend src/routes/adminRoutes.js (already protected for Admin). Implement exactly
the ADMIN part of SECTION 2 with the same URLs, fields and response keys:
stats (counts + recent_bookings 5 + recent_users 5), users list (search q on name/email, role filter, pagination),
categories list with services_count, POST (exists, keep), PUT, DELETE (409 if it has services),
services list (search, category filter, pagination, with is_active) + PATCH status, reviews list (is_hidden filter, pagination)
+ PATCH visibility which calls recalcProviderRating (from reviewController) in the same transaction.
Do NOT edit categoryController.js: put admin category code in adminController.js. Validate input with validators.js and AppError.
Add tests for each endpoint (no token -> 401, Customer -> 403). Run npm test.
End with every endpoint and its exact response keys.
```

---

# PART 4 - Connect the new features + Admin panel

### F11 - Connect new backend features (needs Section 2)
```text
STEP F11 (frontend only). The backend now has the LATER API. Update the existing pages (do not rebuild them):
- Status tabs, badges and filters: add Completed and Cancelled everywhere bookings are listed.
- Customer dashboard: "Cancel request" on Pending (ConfirmDialog -> PATCH status Cancelled); "Leave a review" on Completed bookings
  without a review (modal with clickable StarRating + comment -> POST /reviews, then refresh); show the given stars if reviewed.
- Provider requests: "Mark as completed" on Accepted bookings.
- Provider services: Edit modal (PUT /services/:id) and Hide/Show + Remove (DELETE hides it) with ConfirmDialog; show an
  "Active / Hidden" badge using GET /services/my instead of GET /services?provider_id.
- Provider page: show real star ratings with review_count and the reviews list (name, stars, comment, date); keep the empty state.
- Cards: show review_count next to the stars.
- Notifications: "Mark all as read" button (PATCH /notifications/read-all) in the dropdown and on /notifications.
Done when I can book -> accept -> complete -> review and the rating appears on the provider page.
```

### F12 - Admin panel (needs Section 2)
```text
STEP F12 (frontend only). Build the admin area with Tabs (Overview, Users, Categories, Services, Reviews) for /admin, /admin/users,
/admin/categories, /admin/services, /admin/reviews (Admin only, same look as the rest).
Overview: stat cards from GET /admin/stats and two lists (recent bookings, recent users).
Users: search + role filter + Pagination; read-only table (name, email, phone, role badge, joined date). No block buttons.
Categories: table with services_count; "Add category" modal; Edit modal; Delete with ConfirmDialog (show the server message if it
still has services).
Services: search + category filter + Pagination; table with provider, category, price, Active/Hidden badge; Hide/Show action.
Reviews: filter All/Visible/Hidden; table (stars, comment, customer, provider, service, date) with Hide/Unhide.
Tables become stacked cards or scroll sideways below 768px. Every action shows a toast and refreshes the list.
Done when all five tabs work and a hidden review disappears from the public provider page.
```

---

# PART 5 - AI integration

First get a free Gemini key from Google AI Studio and put it ONLY in backend/.env as GEMINI_API_KEY (and GEMINI_MODEL with the model
name shown in Google's current docs). Never put it in the frontend.

### AI1 - Gemini backend (needs Section 2)
```text
STEP AI1 (backend only). Add the AI endpoints from SECTION 2: POST /api/ai/chat and POST /api/ai/recommend (any logged-in user).
- Create src/services/geminiService.js that calls Google Gemini using the official Google Gen AI JavaScript SDK (check the current
  package name/usage in Google's docs) or plain fetch to the Gemini API. Read GEMINI_API_KEY and GEMINI_MODEL from process.env;
  add both NAMES (no values) to backend/.env.example. Use a timeout of about 15 seconds.
- Chat: validate message (1-500 chars) and history (max 10 items, role user|assistant). System prompt: you are the SkillConnect
  AI assistant; only talk about local services and how the platform works; answer briefly and kindly (English or Bangla, match the
  user); suggest the best category from the real category list (load it from the database and put it in the prompt). Return
  { reply, suggested_category } where suggested_category must be a real category from the database or null.
- Recommend: validate input. Step 1 filter providers with SQL (category_id if given, location ILIKE, budget fits max_budget), take
  the best 10 by avg_rating. Step 2 send ONLY those candidates (id, name, skills, location, budget, rating) and the user's
  description to Gemini and ask for strict JSON [{provider_id, reason}] with the best 3. Step 3 parse and validate: ignore ids that are
  not in the candidate list. Step 4 if Gemini fails or the JSON is bad, fall back to the top 3 by rating with a simple reason.
  Return recommendations[{ reason, provider }] where provider has the same fields as GET /providers items.
- If Gemini is not reachable for chat answer 503 { success:false, message:"The AI assistant is unavailable right now. Please try again." }.
- Never log the API key. Tests: check 401, 400 validation and the recommend fallback path WITHOUT calling the real Gemini API
  (make the Gemini call easy to replace in tests). Run npm test.
End with the exact response keys of both endpoints.
```

### AI2 - Connect the AI page (needs Section 2)
```text
STEP AI2 (frontend only). Switch the AI Assistant page to the real backend.
- In frontend/.env set VITE_AI_MODE=api (keep "mock" working when the variable is "mock").
- aiService.js in api mode: chat -> POST /ai/chat, recommend -> POST /ai/recommend, same return shapes as before.
- Chat: send the last 10 messages as history; show the typing indicator while waiting; on a 503 or network error show a friendly
  assistant bubble "Sorry, I couldn't answer right now. Please try again." with a Retry button; remove the "AI preview" note.
- Recommendations: loading skeletons, an empty state when the list is empty, errors with Retry.
- Keep the category chip and provider cards. Make the Home banner text "Ask our AI assistant".
Done when real Gemini answers appear in the chat and recommendations show real providers.
```

---

# PART 6 - Final polish

### Z1 - Polish and demo readiness
```text
STEP Z1 (frontend, plus README). Fix and polish; do not add features.
1) Remove /styleguide. Add a page title on every page ("Browse Services | SkillConnect AI") and an error screen with a Reload
   button if a page crashes.
2) Check every page at 360px, 768px and 1280px: nothing sideways-scrolls, buttons are easy to tap, text is readable, spacing is
   consistent. Same toast style, same empty-state style, same button wording everywhere.
3) Accessibility basics: labels on inputs, names on icon-only buttons, visible focus, enough colour contrast.
4) npm run build must finish with no errors; fix every warning. Add frontend/vercel.json so all routes open index.html.
5) Update README.md in simple words: how to install and run backend and frontend, npm scripts, demo logins (Demo@1234), and a
   short "pages" list. Create docs/API_REFERENCE.md as one table per module from the real backend routes.
6) Give me a plain-words manual test checklist (visitor, customer, provider, admin) to follow before the demo.
```

---

## BUG TEMPLATE (use in any chat)
```text
Step: <e.g. F8>. Tool: <name>.
What I did: <steps/URL>. Expected: <...>. What happened: <...>.
Error text (browser console, backend terminal or Postman): <paste, hide passwords>.
The file that fails: <paste only that file>.
Fix only this problem and show the complete corrected file in simple words.
```
