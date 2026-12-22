# SkillConnect AI - Build Prompt Pack (finish backend, then frontend)

How to use this file:
1. Do ONE step per AI session. Test it, commit it, then go to the next step.
2. At the start of every new chat/tool, paste Section 1 (MASTER CONTEXT) first, then the step prompt.
3. Chat-only AIs (ChatGPT / Claude web, free) cannot see your files. For each step, also paste the files listed under "Files to paste". Antigravity can read the repo itself.
4. If the free tier cuts the answer, send: "Continue exactly where you stopped. Start with the next unfinished file."
5. NEVER paste or zip your .env file.

Suggested tools (free tiers): Antigravity for B1, B2, B3, F1, F2, F3 (many files, runs commands). Claude/GPT chat for page steps F4-F11 (one page per reply). Use the planning chat with me for review, bugs and the AI stage later.

Git per step: git checkout -b feature/<step-name> -> work -> test -> git add . -> git commit -m "feat: <step>" -> merge to Branch-1 via pull request. Tell Tanvir and Abdullah to pull after B1 and re-run `npm run db:init` (it is safe to repeat).

Order: B1 -> B2 -> B3 -> B4 (backend) then F1 -> F12 (frontend). AI features (recommendation + chatbot) come after F12.

---

## CONTRACT RULES FOR THE TEAM (read before starting)

The API contract inside Section 1 (routes, request fields, query names, statuses and the EXACT RESPONSE SHAPES) is shared by the
backend and the frontend. It is the single source of truth. Docs/API_REFERENCE.md (created in B4) must match it.
1. Nobody renames, removes, moves or re-nests a route, field or response key on their own. Extra fields may be ADDED.
2. If a change is really needed: tell the frontend developer first, then update BOTH Section 1 of this file AND
   docs/API_REFERENCE.md in the same pull request, and say "API CHANGE" in the PR title.
3. Every backend AI answer must end with a CONTRACT REPORT (see the lock rules in Section 1). Compare it with Section 1.
4. Test every new endpoint in Postman and compare the real JSON keys with Section 1 before merging.
5. Add this file to the repo as .github/pull_request_template.md so every PR shows the checklist:

```text
## What changed
## Checklist
- [ ] npm test passes (backend) / npm run build passes (frontend)
- [ ] I did not change any route, request field or response key from the contract
      OR this is an API CHANGE: Section 1 of the prompt file and docs/API_REFERENCE.md are updated
- [ ] I tested the new/changed endpoints in Postman and the JSON keys match the contract
- [ ] No .env or secrets are included
```

---

## 1. MASTER CONTEXT (paste first, every time)

```text
PROJECT: SkillConnect AI - local service marketplace (Bangladesh). Customers find and book
local providers (electrician, plumber, cleaner, tutor, mechanic...). Providers manage profile,
service listings and booking requests. Admin manages the platform. AI recommendation + chatbot
(Google Gemini) will be added LATER - do not build AI yet.
Roles: Customer, Provider, Admin (API returns role as "Customer" | "Provider" | "Admin";
register accepts lowercase "customer" | "provider").

STACK: Backend Node.js + Express 5 (ES modules) + PostgreSQL (pg) + JWT + bcrypt, in /backend.
Frontend React + Vite + JavaScript (JSX) + plain CSS, in /frontend. Allowed frontend libs ONLY:
react-router-dom, lucide-react, react-hot-toast. No Tailwind, no UI kits, no axios (use fetch).
Database SQL files live in /database (schema.sql, seed.sql, migration files).

BACKEND CODE STYLE (keep it): controllers in src/controllers, routes in src/routes, validators in
src/utils/validators.js, errors via AppError (src/utils/AppError.js), multi-step writes with
withTransaction (src/config/db.js), parameterized SQL only, central errorHandler.
Response envelope: success -> { success:true, message, data }. Error -> { success:false, message, errors? }.
Auth: header "Authorization: Bearer <token>". Pagination query: page, limit; returns
data.pagination { page, limit, total }.

FINAL API CONTRACT (base http://localhost:5000/api). "(planned)" = being added in backend steps B1-B3.
AUTH   POST /auth/register {full_name,email,password,phone?,role} | POST /auth/login -> data{token,user}
       POST /auth/logout | GET /auth/me -> data.user
USERS  GET/PUT /users/profile {full_name?,phone?}
CATEGORIES GET /categories (public) -> data.categories[{category_id,category_name,description}]
PROVIDERS (public after B2) GET /providers ?keyword,category_id,location,min_budget,max_budget,
       min_rating,available=true,sort=rating|price_low|price_high|newest,page,limit
       -> data.providers[{provider_id,full_name,bio,skills,location,min_budget,max_budget,
       availability,is_available,avg_rating,review_count,categories[],starting_price}] + pagination
       GET /providers/:id -> data{provider, services[], reviews[{rating,comment,created_at,
       customer_name,service_title}]}
       GET/PUT /providers/profile (Provider) {bio,skills,location,min_budget,max_budget,availability,is_available}
SERVICES GET /services (public) ?category_id,provider_id,keyword | GET /services/my (Provider, planned)
       POST /services {category_id,title,description?,price?} | PUT /services/:id | DELETE /services/:id
       (DELETE only hides it: is_active=false)
BOOKINGS POST /bookings {service_id,booking_date YYYY-MM-DD,booking_time? HH:MM,address,note?} (Customer)
       GET /bookings/my (Customer) | GET /bookings/requests (Provider) ?status,page,limit
       PATCH /bookings/:id/status {status}: Provider Pending->Accepted|Rejected, Accepted->Completed;
       Customer Pending->Cancelled. Statuses: Pending, Accepted, Rejected, Completed, Cancelled.
       Booking object: booking_id,booking_date,booking_time,address,note,status,created_at,service_id,
       service_title,price,provider_id,provider_name,provider_phone,customer_id,customer_name,
       customer_phone,review_rating,review_comment (phones only visible when Accepted/Completed).
REVIEWS POST /reviews {booking_id,rating 1-5,comment?} (Customer, booking must be Completed, once)
NOTIFICATIONS GET /notifications ?is_read,page,limit -> data{notifications[{notification_id,message,
       is_read,created_at,type,booking_id}],unread_count} | PATCH /notifications/:id/read
       | PATCH /notifications/read-all
ADMIN (Admin only) GET /admin/stats | GET /admin/users ?q,role,page | PATCH /admin/users/:id/status {is_active}
       GET/POST /admin/categories | PUT /admin/categories/:id {category_name,description,is_active}
       GET /admin/services ?q,is_active | PATCH /admin/services/:id/status {is_active}
       GET /admin/reviews ?is_hidden | PATCH /admin/reviews/:id/visibility {is_hidden}

EXACT RESPONSE SHAPES (all inside the envelope { success, message, data }; only the "data" part is shown).
Types: ids, counts, prices, ratings = JSON numbers. Timestamps (created_at, updated_at) = ISO 8601 strings.
booking_date = "YYYY-MM-DD". booking_time = "HH:MM" or null. Missing values are null (never omit a key).
Status codes: create endpoints 201, everything else 200. Errors: 400 validation { success:false, message:"Validation failed",
errors:["..."] }; 401 not logged in; 403 wrong role/deactivated; 404 not found; 409 conflict. All errors have { success:false, message }.
  user object: { user_id, full_name, email, phone, role, created_at }   (login returns the same without created_at)
  POST /auth/register -> { user }          POST /auth/login -> { token, user }          GET /auth/me, GET|PUT /users/profile -> { user }
  GET /categories -> { categories:[ { category_id, category_name, description, is_active } ] }
  provider object: { provider_id, user_id, full_name, bio, skills, location, min_budget, max_budget, availability,
                     is_available, avg_rating, review_count, categories:[string], starting_price }
  GET /providers -> { providers:[provider], pagination:{ page, limit, total } }
  GET /providers/:id -> { provider, services:[ { service_id, title, description, price, category_id, category_name } ],
                          reviews:[ { review_id, rating, comment, created_at, customer_name, service_title } ] }
  GET|PUT /providers/profile -> { provider }
  GET /services -> { services:[ { service_id, title, description, price, provider_id, provider_name, category_id,
                                  category_name } ], pagination }
  GET /services/my -> { services:[ { service_id, title, description, price, is_active, category_id, category_name,
                                     created_at } ], pagination }     (query: page, limit)
  POST /services (201) and PUT /services/:id -> { service:{ service_id, provider_id, category_id, title, description,
                                                            price, is_active } }
  DELETE /services/:id -> { service:{ service_id, is_active:false } }  message "Service listing removed"
  booking object: { booking_id, booking_date, booking_time, address, note, status, created_at, updated_at, service_id,
                    service_title, price, provider_id, provider_name, provider_phone, customer_id, customer_name,
                    customer_phone, review_rating, review_comment }
  GET /bookings/my and GET /bookings/requests -> { bookings:[booking], pagination }
  POST /bookings (201) -> { booking:{ booking_id, customer_id, provider_id, service_id, booking_date, booking_time, address,
                                      note, status, created_at } }
  PATCH /bookings/:id/status -> { booking:{ booking_id, status } }
  POST /reviews (201) -> { review:{ review_id, booking_id, rating, comment, created_at } }   message "Review submitted"
  GET /notifications -> { notifications:[ { notification_id, message, is_read, created_at, type, booking_id } ],
                          unread_count, pagination:{ page, limit } }
  PATCH /notifications/:id/read -> no data.   PATCH /notifications/read-all -> { updated:<number> }
  GET /admin/stats -> { stats:{ users, customers, providers, services, bookings, pending_bookings, completed_bookings,
                                reviews, categories },
                        recent_bookings:[ { booking_id, service_title, customer_name, provider_name, status, created_at } ],
                        recent_users:[ { user_id, full_name, role, created_at } ] }
  GET /admin/users -> { users:[ { user_id, full_name, email, phone, role, is_active, created_at } ], pagination }
  PATCH /admin/users/:id/status -> { user:{ user_id, is_active } }
  GET /admin/categories -> { categories:[ { category_id, category_name, description, is_active, services_count } ] }  (no pagination)
  POST /admin/categories (201) and PUT /admin/categories/:id -> { category:{ category_id, category_name, description, is_active } }
  GET /admin/services -> { services:[ { service_id, title, price, is_active, provider_id, provider_name, category_id,
                                        category_name, created_at } ], pagination }
  PATCH /admin/services/:id/status -> { service:{ service_id, is_active } }
  GET /admin/reviews -> { reviews:[ { review_id, rating, comment, is_hidden, created_at, customer_name, provider_name,
                                      service_title } ], pagination }
  PATCH /admin/reviews/:id/visibility -> { review:{ review_id, is_hidden } }

FRONTEND DESIGN SYSTEM (Fiverr-like: clean, white, green, lots of whitespace):
Colors: --brand #1DBF73 (accents, icons, highlights), --primary #0F8550 (buttons/links, AA contrast
with white text), --primary-hover #0B6B41, --green-50 #E8F8F0, --green-100 #D1F2E1,
--ink #1A1A1A, --text #404145, --muted #62646A, --border #DADBDD, --surface #F7F7F7, --white #FFF.
Status badges: Pending amber (#B45309 on #FEF3C7), Accepted green (#0B6B41 on #D1F2E1),
Rejected red (#B91C1C on #FEE2E2), Completed blue (#1D4ED8 on #DBEAFE), Cancelled gray (#4B5563 on #E5E7EB).
Font: Inter (Google Fonts) with system fallback. Radius 8px inputs/buttons, 12px cards. Subtle
shadows. Container max-width 1200px. Mobile-first, breakpoints 640 / 1024. Currency: ৳ (BDT)
formatted like ৳1,200. Dates like "12 Jan 2027". Avatars = colored circle with initials.
UX RULES: simple navigation (top navbar only, tabs inside dashboards, no sidebars); every page has
loading skeletons, empty state and error state; toasts for success/error; forms validate before
submit and show server errors; buttons show loading state; keyboard focus visible; no text smaller
than 14px; all pages work at 360px width.

FRONTEND FOLDERS (frontend/src): components/ui, components/layout, components/common, context,
pages (customer/, provider/, admin/), services (API calls), hooks, utils, styles.
Routes: / , /services , /providers/:id , /login , /register , /dashboard (Customer) ,
/provider , /provider/requests , /provider/services , /provider/profile (Provider) ,
/profile (any logged in) , /notifications , /admin , /admin/users , /admin/categories ,
/admin/services , /admin/reviews , * (404).

CONTRACT LOCK (very important - this overrides your own preferences): the route URLs, HTTP methods, request field names,
query parameter names, status values, role names and every JSON response key/nesting/type in this context are a FIXED contract shared
with the frontend developer. Do NOT rename, remove, move, re-nest or change the type of any of them, and do not "improve" naming.
You MAY add extra fields. If you think a change is truly needed, STOP and ask me instead of doing it.
BACKEND AI: whenever you add or touch an endpoint, create/update docs/API_REFERENCE.md in the same change, and END your reply with a
"CONTRACT REPORT": for each endpoint you touched give METHOD URL, the exact response data keys you return, and "matches contract:
yes" or "no" plus the difference.
FRONTEND AI: use ONLY the routes and fields in this contract (through src/services). If you need a field that is not listed, ask me;
never invent endpoints or keys.

GENERAL RULES FOR YOU (the AI): do only the step I give you, nothing extra. Keep existing code
style. Never print or commit secrets. Do not add libraries beyond those allowed. Output complete
files (no "..." placeholders). At the end list every file created/changed and how I test it.
If you cannot finish all files in one reply, finish a complete file and tell me which remain.
```

---

## BACKEND STEPS

### B1 - Database update, booking statuses, account blocking
Files to paste (chat AIs): database/schema.sql, database/seed.sql, src/scripts/initDb.js, src/controllers/bookingController.js, src/controllers/authController.js, src/middleware/authMiddleware.js, src/controllers/providerController.js (top part), src/controllers/notificationController.js, src/routes/bookingRoutes.js, src/routes/notificationRoutes.js

```text
STEP B1 (backend only). Update the database and bookings to match our updated ERD. Do not touch the frontend.

1) database/schema.sql - make a FRESH database get the final design:
 - users: add is_active BOOLEAN NOT NULL DEFAULT TRUE
 - provider_profiles: add is_available BOOLEAN NOT NULL DEFAULT TRUE, review_count INTEGER NOT NULL DEFAULT 0,
   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(); CHECK (min_budget IS NULL OR max_budget IS NULL OR min_budget <= max_budget)
 - categories: add is_active BOOLEAN NOT NULL DEFAULT TRUE
 - service_listings: add is_active BOOLEAN NOT NULL DEFAULT TRUE
 - bookings: add booking_time TIME NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(); status CHECK allows
   'Pending','Accepted','Rejected','Completed','Cancelled'
 - reviews: add is_hidden BOOLEAN NOT NULL DEFAULT FALSE
 - notifications: add booking_id BIGINT NULL REFERENCES bookings(booking_id) ON DELETE SET NULL, type TEXT NOT NULL DEFAULT 'general'
 - indexes (IF NOT EXISTS): service_listings(category_id), provider_profiles(location), bookings(customer_id),
   bookings(provider_id), notifications(user_id)
2) Create database/migration_001_erd_update.sql for EXISTING databases (CREATE TABLE IF NOT EXISTS does not alter
   old tables): ALTER TABLE ... ADD COLUMN IF NOT EXISTS for every new column, drop constraint bookings_status_check
   IF EXISTS then re-add it with the 5 statuses, add the budget CHECK inside a DO $$ block only if missing, create the
   indexes. It must be safe to run many times.
3) src/scripts/initDb.js: run schema.sql, then migration_001_erd_update.sql, then seed.sql (in that order).
4) bookingController: createBooking accepts optional booking_time (HH:MM, validate), rejects inactive services/providers,
   and its notification gets type 'booking_new' and booking_id. Replace updateBookingStatus so PATCH /api/bookings/:id/status
   works for BOTH roles (route authorize("Customer","Provider")): Provider may do Pending->Accepted|Rejected and
   Accepted->Completed (only for their own bookings); Customer may do Pending->Cancelled (only own bookings). Anything else
   -> 409 (wrong state) or 403/404. Set updated_at = NOW(). Notify the OTHER party with type 'booking_status' and booking_id.
   Update STATUSES. BOOKING_SELECT must also return booking_time, updated_at, review_rating and review_comment
   (LEFT JOIN reviews). Return provider_phone / customer_phone ONLY when status is Accepted or Completed, otherwise null.
5) notificationController: return booking_id and type in the list; add PATCH /api/notifications/read-all (declare it BEFORE
   "/:id/read") that marks all of the user's notifications read.
6) Accounts: login must reject is_active = false with 403 "This account has been deactivated"; authenticate middleware must
   also reject inactive users (403).
7) Privacy: remove u.phone from the public provider SELECT (providerController) so phone numbers are not exposed in search.
8) Update tests/api.test.js: keep existing tests passing and add tests for customer cancel, provider complete, wrong-state
   409, read-all notifications, inactive login blocked (create the inactive user directly with SQL in the test).

9) src/config/db.js: also add pg.types.setTypeParser(20, (v) => parseInt(v, 10)) so BIGINT ids come back as JSON numbers
   (the contract says ids are numbers). Fix any test that compared ids as strings.
10) Booking time must be returned as "HH:MM" (use to_char(b.booking_time, 'HH24:MI') AS booking_time) or null.
11) All response shapes must match the EXACT RESPONSE SHAPES in the master context (user, booking, notification objects).

Finish by running: npm run db:init, then npm test, and report results. End with the CONTRACT REPORT.
```
Test: run `npm run db:init` (twice is fine), `npm test`. In pgAdmin check the new columns exist.

### B2 - Public browsing, listings management, reviews
Files to paste: src/app.js, src/routes/providerRoutes.js, serviceRoutes.js, categoryRoutes.js, src/controllers/providerController.js, serviceController.js, categoryController.js, bookingController.js (top 15 lines + imports), src/utils/validators.js

```text
STEP B2 (backend only). Public browsing, service-listing management, reviews. Do not touch the frontend.

1) Make these routes PUBLIC (remove authenticate): GET /api/providers, GET /api/providers/:id, GET /api/services.
   Keep GET/PUT /api/providers/profile protected for Providers and declared before "/:id".
2) Public data rules: only is_active categories; only is_active services in active categories; provider search returns only
   providers that have at least one active listing and whose user is_active. GET /api/categories returns only active ones and
   includes is_active in each row.
3) Provider objects (list and detail) must include: is_available, review_count, categories (active ones only), and
   starting_price = MIN(price) of the provider's active listings (null if none).
4) listProviders: add query available=true (is_available) and sort = rating (default) | price_low | price_high | newest.
   Invalid sort -> 400. Keep all existing filters. Keep pagination.
5) getProvider returns { provider, services (active only), reviews } where reviews = latest 20 non-hidden reviews of that
   provider: { review_id, rating, comment, created_at, customer_name (first name + last initial, e.g. "Rahim K."), service_title }.
6) Listings management (Provider): GET /api/services/my (all own listings incl. is_active), PUT /api/services/:id (owner only;
   category_id, title, description, price, is_active - all optional but at least one), DELETE /api/services/:id (owner only;
   soft delete = set is_active false; message "Service listing removed"). Validate like createService. Non-owner -> 404.
7) Reviews: new src/controllers/reviewController.js and src/routes/reviewRoutes.js mounted at /api/reviews.
   POST /api/reviews (Customer) body { booking_id, rating (integer 1-5), comment? (max 1000 chars) }.
   Rules: booking must belong to this customer and be Completed (else 400/403/404), only one review per booking (409).
   In ONE transaction: insert review, then call an exported helper recalcProviderRating(client, providerId) that sets
   provider_profiles.avg_rating = ROUND(AVG(rating) over NON-hidden reviews of that provider, 1) and review_count = their count
   (0 when none). Notify the provider with type 'review_new' and booking_id. Export recalcProviderRating so admin can reuse it.
8) Add tests: public access without token, provider with no listing hidden from search, sort, available filter, service
   update/hide by owner and 404 for other provider, review flow (not completed -> 400, success, duplicate -> 409, rating updated).

9) Response shapes for GET /providers, GET /providers/:id, GET /services, GET /services/my, POST/PUT/DELETE /services and
   POST /reviews must match the EXACT RESPONSE SHAPES in the master context (same keys, same nesting).

Finish by running npm test and report results. End with the CONTRACT REPORT.
```
Test: open `http://localhost:5000/api/providers` in the browser without a token (it must work now). Run `npm test`.

### B3 - Admin module
Files to paste: src/routes/adminRoutes.js, src/controllers/categoryController.js, src/controllers/reviewController.js, src/utils/validators.js, src/app.js

```text
STEP B3 (backend only). Admin module. Create src/controllers/adminController.js and extend src/routes/adminRoutes.js
(all routes already behind authenticate + authorize("Admin")). Keep the existing POST /admin/categories (move its logic if needed).
EVERY endpoint below must return exactly the shape given in EXACT RESPONSE SHAPES (keys, nesting, types).

- GET /api/admin/stats -> counts for users, customers, providers, services, bookings, pending_bookings, completed_bookings,
  reviews, categories plus the latest 5 recent_bookings and latest 5 recent_users (exact keys and nesting in EXACT RESPONSE SHAPES).
- GET /api/admin/users ?q (name/email ILIKE), role (Customer|Provider|Admin), page, limit -> users without password_hash,
  with is_active, created_at. PATCH /api/admin/users/:id/status { is_active:boolean }: an admin cannot deactivate themselves
  or another Admin (403).
- GET /api/admin/categories (ALL incl. inactive, with a services_count). POST (exists). PUT /api/admin/categories/:id
  { category_name?, description?, is_active? } (409 on duplicate name, 404 if missing).
- GET /api/admin/services ?q, category_id, is_active, page, limit -> listings with provider_name, category_name, is_active.
  PATCH /api/admin/services/:id/status { is_active }.
- GET /api/admin/reviews ?is_hidden, page, limit -> reviews with rating, comment, customer_name, provider_name, service_title,
  is_hidden, created_at. PATCH /api/admin/reviews/:id/visibility { is_hidden:boolean } -> after the update call
  recalcProviderRating (from reviewController) in the same transaction.
Validate every input with validators.js and AppError. Add tests for each endpoint (non-admin -> 403, no token -> 401) that also
assert the response keys. Run npm test and report. End with the CONTRACT REPORT.
```
Test: login as admin in Postman and hit `/admin/stats`.

### B4 - Demo data, API docs, README
Files to paste: database/seed.sql, src/scripts/seedAdmin.js, package.json (scripts), README.md

```text
STEP B4 (backend only). Demo data + documentation.

1) Add two categories to database/seed.sql (ON CONFLICT DO NOTHING): 'Tutoring' and 'Car Mechanic'.
2) Create src/scripts/seedDemo.js + npm script "seed:demo". It refuses to run if NODE_ENV=production. Idempotent
   (skip rows that already exist). Creates, all with password Demo@1234 (bcrypt):
   - 2 customers: customer1@demo.com, customer2@demo.com
   - 6 providers: provider1@demo.com ... provider6@demo.com with realistic Bangladeshi names, short bios, skills,
     locations (Khulna, Dhaka, Rajshahi, Sylhet, Chattogram, Khulna), budget ranges in BDT, availability text
   - 10-12 service listings spread across all 7 categories with realistic titles, descriptions and prices (৳300-3000)
   - about 10 bookings in mixed statuses; make 6 of them Completed with reviews (ratings 3-5, short comments) and then call
     recalcProviderRating so avg_rating/review_count are correct
   Print the demo credentials at the end.
3) Create docs/API_REFERENCE.md generated from the REAL code: one table per module (Method | URL | Auth | Body/Query |
   Success response keys | Errors), plus the response envelope, roles, statuses and pagination rules. Then compare it with the
   contract in the master context. Put a section "Deviations from the contract" at the TOP listing every difference (or write
   "None"). Do not silently fix deviations in code - list them.
4) Update README.md: setup steps (db:init, seed:admin, seed:demo), all npm scripts, how to run tests, folder note.
5) Run npm run db:init, npm run seed:demo, npm test and report.
```
Test: `npm run seed:demo`, then open `http://localhost:5000/api/providers` and see 6 providers.

---

## FRONTEND STEPS

### F1 - Project setup + design system + style guide page
Files to paste: nothing (new project) or the existing frontend/package.json

```text
STEP F1 (frontend only). In /frontend create (or reset) a Vite + React (JavaScript) app. Install only: react-router-dom,
lucide-react, react-hot-toast. Add frontend/.env.example with VITE_API_URL=http://localhost:5000/api.

Build the design system exactly as in the MASTER CONTEXT:
- src/styles/tokens.css (CSS variables: colors, spacing scale 4/8/12/16/24/32/48, radius, shadows, font sizes), src/styles/global.css
  (reset, typography, container, focus ring, utilities, reduced-motion), src/styles/ui.css (component styles).
- src/components/ui/: Button (primary, secondary, ghost, danger; sm/md/lg; loading; icon support), Input, Select, Textarea
  (label, hint, error, required mark), Checkbox/Switch, Card, Badge (variants incl. the 5 booking statuses), Avatar (initials
  from name, stable color), StarRating (read-only with half stars + clickable input mode), Modal (focus trap, Esc closes,
  scroll lock), ConfirmDialog, Spinner, Skeleton (line, card), EmptyState (icon, title, text, action), Pagination, Tabs,
  PageHeader, Alert.
- src/utils/format.js: formatMoney (৳1,200), formatDate ("12 Jan 2027"), formatTime, timeAgo, initials.
- A temporary page at route /styleguide that shows every component and state so I can check the look.
Keep App.jsx minimal (router with only /styleguide for now). Make it look like a clean Fiverr-style green/white UI.
Done when: npm run dev works with no console errors and /styleguide shows all components.
```
Test: `cd frontend`, `npm install`, `npm run dev`, open `/styleguide`.

### F2 - API client, auth state, routing skeleton
Files to paste: src/App.jsx, src/main.jsx, src/components/ui/index (names only)

```text
STEP F2 (frontend only). Build the data and routing foundation.
- src/services/api.js: fetch wrapper using VITE_API_URL. Adds Bearer token from localStorage key "sc_token", sends JSON, parses
  the envelope { success, message, data }, throws ApiError { message, status, errors[] }. On 401 for a request that had a token:
  clear the session, toast "Your session expired. Please log in again.", and redirect to /login.
- src/services/ one small file per module following the FINAL API CONTRACT: authService, userService, providerService,
  categoryService, serviceService, bookingService, reviewService, notificationService, adminService (functions only, no UI).
- src/context/AuthContext.jsx: user, token, loading (restores session with GET /auth/me on start), login(email,password),
  register(payload) (registers then logs in automatically), logout() (calls API, always clears local state), and helpers
  isCustomer / isProvider / isAdmin. Role strings are "Customer" | "Provider" | "Admin".
- src/components/common/ProtectedRoute.jsx ({ roles }): shows a full-page spinner while loading, redirects guests to /login
  (remember the target in location.state.from), redirects wrong roles to their own home (Customer -> /dashboard,
  Provider -> /provider, Admin -> /admin). Add a helper getHomePath(role).
- src/App.jsx: BrowserRouter with ALL routes from the MASTER CONTEXT, pages lazy-loaded with React.lazy + Suspense, each page a
  simple placeholder (title + "Coming soon") for now. Add <Toaster /> from react-hot-toast (top-center, styled with our colors).
Done when: I can navigate to every route, guest access to /dashboard redirects to /login, and there are no console errors.
```
Test: visit each URL manually; `/dashboard` while logged out must redirect.

### F3 - Layout: navbar, footer, 404
Files to paste: src/App.jsx, src/context/AuthContext.jsx, src/styles/tokens.css

```text
STEP F3 (frontend only). Build the shared layout with SIMPLE navigation.
- src/components/layout/Layout.jsx (Navbar + <Outlet/> + Footer, scroll to top on route change, subtle fade-in page transition
  keyed by location, "Skip to content" link) and wrap all routes with it.
- Navbar: sticky white bar with bottom border. Left: logo (green rounded square with a check/spark icon + text "SkillConnect"
  with "AI" in green). Center/left links: "Browse Services" only (active link has a green underline). Right, logged OUT:
  "Log in" (ghost) + "Join" (primary). Right, logged IN: notification bell with unread badge (fetch unread_count from
  GET /notifications?limit=1 on load and every 60s; clicking goes to /notifications for now), and an avatar menu (initials)
  with: Dashboard (role-specific link), Profile, Log out. Close the menu on outside click/Esc/route change.
- Mobile (<1024px): hamburger opens a full-width dropdown with the same items, large touch targets.
- Footer: logo + one-line tagline, columns (Platform: Browse Services, Become a Provider; Account: Log in, Join), copyright.
- NotFound page: friendly illustration made with CSS/lucide icons, message, buttons "Go home" and "Browse services".
Done when: navigation works on desktop and at 360px width, menu is keyboard accessible, no console errors.
```
Test: resize the browser; log in later (after F4) to check the logged-in menu.

### F4 - Login and Register pages
Files to paste: src/context/AuthContext.jsx, src/components/ui (Input/Button names), src/App.jsx

```text
STEP F4 (frontend only). Build /login and /register (split layout: left green panel with logo, headline "Find trusted local
professionals" and 3 benefit bullets, hidden on mobile; right white card with the form).
Login: email, password (show/hide), "Log in" button with loading state, link to register. After success go to location.state.from
if present, otherwise getHomePath(role). Show server errors inline and as a toast. Redirect already-logged-in users away.
Register: first a choice of two large selectable cards "I need a service" (customer) and "I offer services" (provider); then
full_name, email, phone (optional), password with a live strength hint (min 8 chars, letter + number), confirm password.
Validate on blur and on submit exactly like the backend rules (email format, phone 7-15 digits, password rule). Show the backend
"errors" array under the form if returned. After success auto-login: providers go to /provider/profile with toast "Welcome! Complete
your profile so customers can find you"; customers go to /dashboard (or the "from" page).
Done when: I can register a customer and a provider, log out, log in again, and wrong passwords show a clear message.
```
Test: register one customer and one provider; check the navbar changes after login.

### F5 - Home page
Files to paste: src/services/categoryService.js, providerService.js, src/utils/format.js, ui component names

```text
STEP F5 (frontend only). Build the Home page "/".
1) Hero (green gradient from #0B6B41 to #1DBF73 or white with a green accent - clean, not heavy): headline "Find the right local
   professional, fast", subtext, a large search bar (keyword input + category select + Search button) that navigates to
   /services?keyword=...&category_id=..., and quick chips of popular categories.
2) "Popular services": grid of category cards from GET /categories, each with a lucide icon (map names: Electrical=Zap,
   Plumbing=Droplets, Cleaning=Sparkles, Painting=Paintbrush, Appliance Repair=Wrench, Tutoring=GraduationCap, Car Mechanic=Car,
   fallback=Briefcase). Click -> /services?category_id=ID.
3) "How it works": 3 steps (Search or describe your need -> Compare and book -> Get it done and review).
4) "Top rated professionals": 4 cards from GET /providers?sort=rating&limit=4 (use the same ProviderCard component that F6 will
   reuse - create src/components/common/ProviderCard.jsx now: avatar, name, location, StarRating + review count, up to 2 category
   badges, "From ৳X", link to /providers/:id). Hide the section if there are none.
5) Provider CTA band: "Offer your skills. Get more customers." with a "Become a provider" button -> /register.
Use skeletons while loading, an error state with Retry, and make it fully responsive.
Done when: the page loads with real data, all links work, no layout break at 360px.
```
Test: run `npm run seed:demo` in the backend first so there is data.

### F6 - Browse services + provider profile page
Files to paste: src/components/common/ProviderCard.jsx, src/services/providerService.js, categoryService.js, ui component names

```text
STEP F6 (frontend only). Build /services and /providers/:id.
/services (Browse): the URL query string is the single source of truth (keyword, category_id, location, min_budget, max_budget,
min_rating, available, sort, page) so links, refresh and the Back button work. Desktop: filter panel on the left (category select,
location text, budget min/max, minimum rating with star chips 4+/3+/any, "Available now" switch, Clear all). Mobile: a "Filters"
button opens the same panel in a bottom sheet/Modal with an Apply button. Top bar: results count, keyword search box (debounced
400ms), sort select (Top rated, Price low to high, Price high to low, Newest), active-filter chips that can be removed.
Results: grid of ProviderCard (1 column mobile, 2 tablet, 3 desktop), skeletons while loading, EmptyState with "Clear filters",
Pagination (limit 9).
/providers/:id: header (big avatar, name, location, StarRating + count, availability badge), "About" (bio) and skills as chips,
"Services" list (title, description, category badge, price, "Book now" button each), "Reviews" list (stars, comment, name, date;
EmptyState if none), and on desktop a sticky side card "Book this provider" (starting price, availability, "Book now"). Booking logic
comes in F7: for now "Book now" stores the selected service in state and calls an onBook(service) handler placeholder. If the
user is a guest, "Book now" navigates to /login with state.from. If the user is a Provider/Admin show the button disabled with a
hint "Only customers can book". Handle 404 (provider not found) with the NotFound-style state.
Done when: filters, sorting, pagination and the detail page all work with demo data.
```
Test: try each filter, copy the URL into a new tab, press Back.

### F7 - Booking flow
Files to paste: pages/ProviderDetail.jsx, services/bookingService.js, ui Modal/Input names

```text
STEP F7 (frontend only). Build the booking modal and connect it to the "Book now" buttons on /providers/:id.
src/components/common/BookingModal.jsx (Customer only): shows the selected service (title, provider, price), fields: date (min =
today), time (optional, time input), address (required), note (optional textarea, 300 chars counter). Validate before submit.
Submit with bookingService.create -> on success show a success state inside the modal (check icon, "Request sent! The provider
will respond soon.", buttons "View my bookings" -> /dashboard and "Close"), toast, and do not allow double submit. Show backend
validation errors. The modal restores focus to the Book button on close.
Done when: a logged-in customer can send a booking request and it appears in Postman/pgAdmin and the provider gets a notification.
```
Test: book as the demo customer; check pgAdmin `bookings` and `notifications` tables.

### F8 - Customer dashboard + profile page
Files to paste: services/bookingService.js, reviewService.js, userService.js, ui Tabs/Badge/Modal names, AuthContext

```text
STEP F8 (frontend only). Build /dashboard (Customer) and /profile (all roles).
/dashboard: header "Hello, <first name>" with a "Find a service" button; 3 stat cards (Pending, Accepted, Completed - get counts
by calling GET /bookings/my?status=X&limit=1 and reading pagination.total, or one request with a high limit); Tabs All / Pending /
Accepted / Completed / Rejected / Cancelled that re-query GET /bookings/my?status=... with Pagination. Booking card: service
title (link to provider), provider name, date + time, address, price, status Badge, created time. Actions: "Cancel request" for
Pending (ConfirmDialog -> PATCH status Cancelled), "Leave a review" for Completed without a review (modal with clickable
StarRating + comment -> POST /reviews, then refresh), show the review stars if already reviewed, show provider phone with a
"Call" link when status is Accepted or Completed. Skeletons, EmptyState per tab ("No pending bookings") and error + retry.
/profile: card with avatar, role badge, read-only email, editable full_name and phone with validation, Save button with loading ->
PUT /users/profile, update AuthContext user, toast.
Done when: cancel, review and profile edit all work against the backend.
```
Test: with demo data log in as customer1@demo.com (password Demo@1234).

### F9 - Provider dashboard
Files to paste: services/bookingService.js, serviceService.js, providerService.js, ui names, AuthContext

```text
STEP F9 (frontend only). Build the provider area with Tabs as the navigation (Overview, Requests, My Services, Profile) mapped to
/provider, /provider/requests, /provider/services, /provider/profile (shared header + tab bar component, no sidebar).
Overview: stat cards (Pending requests, Accepted, Completed, Rating), "Latest requests" (5), and a "Complete your profile" banner
with a progress bar when bio/skills/location/budget/availability are missing or there is no service listing.
Requests: status Tabs + list of cards (customer name, service, date/time, address, note, price). Buttons: Accept / Reject for
Pending (Reject asks ConfirmDialog), "Mark as completed" for Accepted; customer phone shown only when Accepted/Completed
(backend returns it). Optimistic UI with toast and refresh.
My Services: list from GET /services/my (title, category badge, price, active/hidden badge) with "Add service" and Edit modal
(category select from GET /categories, title, description, price) and Hide/Show + Remove confirm (DELETE = hide). EmptyState
explaining that customers can only find you after you add a service.
Profile: bio (textarea), skills as a tags input (Enter/comma adds a tag, stored comma-separated), location, min/max budget (min <=
max), availability text, "Currently accepting bookings" switch -> PUT /providers/profile. Success toast.
Done when: a new provider can complete the profile, add a service, appear in /services, and handle a booking end to end.
```
Test: register a new provider, add a service, book it from a customer account, accept and complete it.

### F10 - Notifications
Files to paste: components/layout/Navbar.jsx, services/notificationService.js

```text
STEP F10 (frontend only). Build notifications.
- Create src/context/NotificationContext.jsx (or a hook) that polls GET /notifications?limit=8 every 60s when logged in and exposes
  { notifications, unreadCount, refresh, markRead(id), markAllRead() }. Pause when the tab is hidden.
- Navbar bell opens a dropdown (max 8 items): unread items have a green dot and light green background, each shows message and
  timeAgo, clicking marks it read and navigates by role: booking notifications -> Customer /dashboard, Provider /provider/requests;
  review notifications -> /provider. Footer links: "Mark all as read" and "View all".
- /notifications page: Tabs All / Unread, full list with Pagination (limit 15), the same click behaviour, "Mark all as read" button,
  EmptyState ("You're all caught up"). Requires login.
Done when: booking a service as a customer makes the bell badge appear for the provider within a minute (or after refresh).
```

### F11 - Admin dashboard
Files to paste: services/adminService.js, ui Tabs/Badge/Modal/Pagination names, AuthContext

```text
STEP F11 (frontend only). Build the admin area with Tabs (Overview, Users, Categories, Services, Reviews) mapped to /admin,
/admin/users, /admin/categories, /admin/services, /admin/reviews. Admin only.
Overview: stat cards from GET /admin/stats (users, providers, customers, services, bookings, pending, completed, reviews) and two
lists: recent bookings and recent users.
Users: search box + role filter + Pagination; table (name, email, role badge, joined, status badge) with an Activate/Deactivate
button and ConfirmDialog (disabled for Admin accounts).
Categories: table with services_count and status; "Add category" modal; Edit modal (name, description); enable/disable switch.
Services: search + category + status filter; table with provider, category, price, status; Hide/Show action.
Reviews: filter All/Visible/Hidden; table (rating stars, comment, customer, provider, service, date) with Hide/Unhide action.
Tables must be responsive: horizontal scroll or stacked cards below 768px. All actions give toasts and refresh the list.
Done when: all four management areas work and a hidden review disappears from the public provider page.
```

### F12 - Polish, QA, deploy prep
Files to paste: your whole frontend/src tree (names) + any file with a known problem

```text
STEP F12 (frontend only). Polish and quality pass - fix issues, do not add features.
1) Remove /styleguide. Add a useDocumentTitle hook and set a title on every page ("Browse Services | SkillConnect AI").
2) Add an ErrorBoundary around routes with a friendly fallback and a "Reload" button.
3) Check every page at 360px, 768px and 1280px: no horizontal scroll, touch targets >= 44px, readable text, consistent spacing.
4) Accessibility: labels on all inputs, alt/aria-labels on icon buttons, visible focus, Modal focus trap, color contrast AA,
   respects prefers-reduced-motion.
5) Consistency: one toast style, one empty-state style, same button wording, no console warnings, no unused imports (run
   npm run build and fix every warning).
6) Add vercel.json with an SPA rewrite (all routes -> /index.html). Make sure the API URL only comes from VITE_API_URL.
7) Output a short manual QA checklist (guest, customer, provider, admin flows) I can follow before the demo.
Done when: npm run build succeeds with no errors and the QA checklist passes.
```
Backend deployment note (do it with me in the planning chat): on Render set DATABASE_URL (hosted Postgres), JWT_SECRET, ADMIN_*, FRONTEND_URL = your Vercel URL; CORS currently allows one origin only.

---

## Bug-report template (use in any chat)

```text
Step: <e.g. F6>. Tool: <Antigravity/GPT/Claude>.
What I did: <clicked/URL/steps>. Expected: <...>. Actual: <...>.
Error (browser console / backend terminal / Postman response): <paste, hide passwords>.
Relevant file(s): <paste only the file that fails>.
Fix only this bug; show the complete corrected file.
```

## After F12
Next stage: AI recommendation (POST /api/ai/recommend) and chatbot (POST /api/ai/chat) with Gemini in the backend, then the AI UI (recommendation form on Browse, chat widget). Bring Sections 1 and the final API_REFERENCE.md to the planning chat to get those prompts.
