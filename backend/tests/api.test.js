// Integration tests for the SkillConnect AI backend.
// Requirements: PostgreSQL running, tables created (npm run db:init), admin created (npm run seed:admin).
// Run from the backend folder: npm test
import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
import pool from "../src/config/db.js";

let server;
let base;
const stamp = Date.now();
const customerEmail = `customer${stamp}@test.com`;
const providerEmail = `provider${stamp}@test.com`;
const password = "Test1234";
const ctx = {}; // values shared between tests (tokens, ids)

async function api(method, path, { token, body, raw } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  // Remove the data created by this test run
  await pool.query("DELETE FROM users WHERE email IN ($1, $2)", [customerEmail, providerEmail]);
  server.close();
  await pool.end();
});

test("health checks", async () => {
  assert.equal((await api("GET", "/health")).status, 200);
  assert.equal((await api("GET", "/health/db")).status, 200);
});

test("register: validation errors return 400", async () => {
  const r = await api("POST", "/auth/register", { body: { email: "bad", password: "123", role: "admin" } });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.length >= 3);
});

test("register: customer and provider accounts", async () => {
  const c = await api("POST", "/auth/register", { body: { full_name: "Test Customer", email: customerEmail, password, phone: "01711111111", role: "customer" } });
  assert.equal(c.status, 201);
  assert.equal(c.body.data.user.role, "Customer");
  assert.equal(c.body.data.user.password_hash, undefined);

  const p = await api("POST", "/auth/register", { body: { full_name: "Test Provider", email: providerEmail, password, role: "provider" } });
  assert.equal(p.status, 201);
  assert.equal(p.body.data.user.role, "Provider");
});

test("register: duplicate email returns 409", async () => {
  const r = await api("POST", "/auth/register", { body: { full_name: "Again", email: customerEmail, password, role: "customer" } });
  assert.equal(r.status, 409);
});

test("login: wrong password returns 401, correct login returns token", async () => {
  assert.equal((await api("POST", "/auth/login", { body: { email: customerEmail, password: "wrong1234" } })).status, 401);
  assert.equal((await api("POST", "/auth/login", { body: { email: customerEmail } })).status, 400);

  ctx.customer = (await api("POST", "/auth/login", { body: { email: customerEmail, password } })).body.data.token;
  ctx.provider = (await api("POST", "/auth/login", { body: { email: providerEmail, password } })).body.data.token;
  const admin = await api("POST", "/auth/login", { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  assert.equal(admin.status, 200, "Run npm run seed:admin first");
  ctx.admin = admin.body.data.token;
  assert.ok(ctx.customer && ctx.provider);
});

test("protected routes need a valid token", async () => {
  assert.equal((await api("GET", "/auth/me")).status, 401);
  assert.equal((await api("GET", "/auth/me", { token: "not.a.token" })).status, 401);
  assert.equal((await api("GET", "/auth/me", { token: ctx.customer })).status, 200);
});

test("role-based access", async () => {
  assert.equal((await api("GET", "/providers/profile", { token: ctx.customer })).status, 403);
  assert.equal((await api("POST", "/bookings", { token: ctx.provider, body: {} })).status, 403);
  assert.equal((await api("POST", "/admin/categories", { token: ctx.customer, body: { category_name: "X" } })).status, 403);
});

test("user profile: get, update, validation", async () => {
  assert.equal((await api("GET", "/users/profile", { token: ctx.customer })).body.data.user.email, customerEmail);
  const ok = await api("PUT", "/users/profile", { token: ctx.customer, body: { full_name: "Updated Name", phone: "01822222222" } });
  assert.equal(ok.body.data.user.full_name, "Updated Name");
  assert.equal((await api("PUT", "/users/profile", { token: ctx.customer, body: { phone: "abc" } })).status, 400);
  assert.equal((await api("PUT", "/users/profile", { token: ctx.customer, body: {} })).status, 400);
});

test("provider profile: update and budget validation", async () => {
  const ok = await api("PUT", "/providers/profile", { token: ctx.provider, body: { bio: "Electrician", skills: ["wiring", "fan repair"], location: "Khulna", min_budget: 500, max_budget: 1500, availability: "Sat-Thu" } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.provider.skills, "wiring, fan repair");
  ctx.providerId = ok.body.data.provider.provider_id;
  assert.equal((await api("PUT", "/providers/profile", { token: ctx.provider, body: { min_budget: 900, max_budget: 100 } })).status, 400);
});

test("categories and services", async () => {
  const cats = await api("GET", "/categories");
  assert.equal(cats.status, 200);
  assert.ok(cats.body.data.categories.length >= 5);
  ctx.categoryId = cats.body.data.categories[0].category_id;

  const created = await api("POST", "/admin/categories", { token: ctx.admin, body: { category_name: `Test Category ${stamp}` } });
  assert.equal(created.status, 201);
  assert.equal((await api("POST", "/admin/categories", { token: ctx.admin, body: { category_name: `Test Category ${stamp}` } })).status, 409);
  await pool.query("DELETE FROM categories WHERE category_id = $1", [created.body.data.category.category_id]);

  const svc = await api("POST", "/services", { token: ctx.provider, body: { category_id: ctx.categoryId, title: "Fan repair", description: "Ceiling fan repair", price: 800 } });
  assert.equal(svc.status, 201);
  ctx.serviceId = svc.body.data.service.service_id;
  assert.equal((await api("POST", "/services", { token: ctx.provider, body: { category_id: 99999, title: "X" } })).status, 404);
  assert.equal((await api("POST", "/services", { token: ctx.provider, body: { title: "" } })).status, 400);
  assert.ok((await api("GET", `/services?category_id=${ctx.categoryId}`, { token: ctx.customer })).body.data.services.length >= 1);
});

test("search providers with filters", async () => {
  const hit = await api("GET", "/providers?keyword=wiring&location=khulna&max_budget=1000", { token: ctx.customer });
  assert.ok(hit.body.data.providers.some((p) => p.provider_id === ctx.providerId));
  const none = await api("GET", "/providers?keyword=zzzz-no-match", { token: ctx.customer });
  assert.equal(none.body.data.providers.length, 0);
  assert.equal((await api("GET", "/providers?min_rating=9", { token: ctx.customer })).status, 400);
  assert.equal((await api("GET", `/providers/${ctx.providerId}`, { token: ctx.customer })).body.data.services.length, 1);
  assert.equal((await api("GET", "/providers/abc", { token: ctx.customer })).status, 400);
  assert.equal((await api("GET", "/providers/999999", { token: ctx.customer })).status, 404);
});

test("booking workflow: create, list, accept, notifications", async () => {
  const future = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

  assert.equal((await api("POST", "/bookings", { token: ctx.customer, body: { service_id: ctx.serviceId, booking_date: "2020-01-01", address: "Khulna" } })).status, 400);
  assert.equal((await api("POST", "/bookings", { token: ctx.customer, body: { service_id: 999999, booking_date: future, address: "Khulna" } })).status, 404);

  const created = await api("POST", "/bookings", { token: ctx.customer, body: { service_id: ctx.serviceId, booking_date: future, address: "House 5, Khulna", note: "Please come in the morning" } });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.booking.status, "Pending");
  ctx.bookingId = created.body.data.booking.booking_id;

  const mine = await api("GET", "/bookings/my", { token: ctx.customer });
  assert.equal(mine.body.data.bookings[0].booking_id, ctx.bookingId);

  const requests = await api("GET", "/bookings/requests?status=Pending", { token: ctx.provider });
  assert.ok(requests.body.data.bookings.some((b) => b.booking_id === ctx.bookingId));
  assert.equal((await api("GET", "/bookings/requests?status=Nope", { token: ctx.provider })).status, 400);

  assert.equal((await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.customer, body: { status: "Accepted" } })).status, 403);
  assert.equal((await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.provider, body: { status: "Done" } })).status, 400);
  const accepted = await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.provider, body: { status: "Accepted" } });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.data.booking.status, "Accepted");
  assert.equal((await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.provider, body: { status: "Rejected" } })).status, 409);

  const providerNotes = await api("GET", "/notifications", { token: ctx.provider });
  assert.ok(providerNotes.body.data.unread_count >= 1);
  const customerNotes = await api("GET", "/notifications?is_read=false", { token: ctx.customer });
  assert.ok(customerNotes.body.data.notifications[0].message.includes("accepted"));
  const id = customerNotes.body.data.notifications[0].notification_id;
  assert.equal((await api("PATCH", `/notifications/${id}/read`, { token: ctx.customer })).status, 200);
  assert.equal((await api("PATCH", `/notifications/${id}/read`, { token: ctx.provider })).status, 404);
});

test("B1 bookings: complete, cancel, wrong state, review fields", async () => {
  const future = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  // Booking list includes review_rating and review_comment (null when no review)
  const mine = await api("GET", "/bookings/my", { token: ctx.customer });
  assert.equal(mine.status, 200);
  const existing = mine.body.data.bookings.find((b) => b.booking_id === ctx.bookingId);
  assert.equal(existing.review_rating, null);
  assert.equal(existing.review_comment, null);

  // Customer cannot cancel an Accepted booking -> 409
  assert.equal((await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.customer, body: { status: "Cancelled" } })).status, 409);

  // Provider cannot cancel a booking -> 403
  assert.equal((await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.provider, body: { status: "Cancelled" } })).status, 403);

  // Provider completes the Accepted booking
  const completed = await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.provider, body: { status: "Completed" } });
  assert.equal(completed.status, 200);
  assert.equal(completed.body.data.booking.status, "Completed");

  // Cannot change a Completed booking -> 409
  assert.equal((await api("PATCH", `/bookings/${ctx.bookingId}/status`, { token: ctx.provider, body: { status: "Accepted" } })).status, 409);

  // Filter by Completed works
  const completedList = await api("GET", "/bookings/my?status=Completed", { token: ctx.customer });
  assert.ok(completedList.body.data.bookings.some((b) => b.booking_id === ctx.bookingId));

  // New booking for cancel + wrong-state tests
  const b2 = await api("POST", "/bookings", { token: ctx.customer, body: { service_id: ctx.serviceId, booking_date: future, address: "House 9, Khulna" } });
  assert.equal(b2.status, 201);
  const b2Id = b2.body.data.booking.booking_id;

  // Provider cannot complete a Pending booking -> 409
  assert.equal((await api("PATCH", `/bookings/${b2Id}/status`, { token: ctx.provider, body: { status: "Completed" } })).status, 409);

  // Non-existent / not-owned booking -> 404
  assert.equal((await api("PATCH", "/bookings/999999/status", { token: ctx.customer, body: { status: "Cancelled" } })).status, 404);
  assert.equal((await api("PATCH", "/bookings/999999/status", { token: ctx.provider, body: { status: "Accepted" } })).status, 404);

  // Customer cancels Pending booking
  const cancelled = await api("PATCH", `/bookings/${b2Id}/status`, { token: ctx.customer, body: { status: "Cancelled" } });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.booking.status, "Cancelled");

  // Filter by Cancelled works
  const cancelledList = await api("GET", "/bookings/requests?status=Cancelled", { token: ctx.provider });
  assert.ok(cancelledList.body.data.bookings.some((b) => b.booking_id === b2Id));

  // Cannot accept a Cancelled booking -> 409
  assert.equal((await api("PATCH", `/bookings/${b2Id}/status`, { token: ctx.provider, body: { status: "Accepted" } })).status, 409);
});

test("B1 notifications: pagination.total and read-all", async () => {
  const all = await api("GET", "/notifications", { token: ctx.customer });
  assert.equal(all.status, 200);
  assert.equal(typeof all.body.data.pagination.total, "number");
  assert.equal(all.body.data.pagination.total, all.body.data.notifications.length);

  const unread = await api("GET", "/notifications?is_read=false", { token: ctx.customer });
  assert.equal(unread.status, 200);
  assert.equal(unread.body.data.pagination.total, unread.body.data.unread_count);
  assert.ok(unread.body.data.unread_count >= 1);

  const readOnly = await api("GET", "/notifications?is_read=true", { token: ctx.customer });
  assert.equal(readOnly.status, 200);
  assert.equal(readOnly.body.data.pagination.total + unread.body.data.pagination.total, all.body.data.pagination.total);

  const readAll = await api("PATCH", "/notifications/read-all", { token: ctx.customer });
  assert.equal(readAll.status, 200);
  assert.equal(readAll.body.data.updated, unread.body.data.unread_count);

  const afterAll = await api("GET", "/notifications?is_read=false", { token: ctx.customer });
  assert.equal(afterAll.body.data.unread_count, 0);
  assert.equal(afterAll.body.data.pagination.total, 0);
});

test("B1 services: my services, edit, hide, and active-only filtering", async () => {
  // Customer cannot access provider-only service endpoints
  assert.equal((await api("GET", "/services/my", { token: ctx.customer })).status, 403);
  assert.equal((await api("PUT", `/services/${ctx.serviceId}`, { token: ctx.customer, body: { title: "Nope" } })).status, 403);
  assert.equal((await api("DELETE", `/services/${ctx.serviceId}`, { token: ctx.customer })).status, 403);

  // My services lists the provider's service with is_active
  const mine = await api("GET", "/services/my", { token: ctx.provider });
  assert.equal(mine.status, 200);
  assert.ok(mine.body.data.services.some((s) => s.service_id === ctx.serviceId && s.is_active === true));

  // Edit validation errors
  assert.equal((await api("PUT", `/services/${ctx.serviceId}`, { token: ctx.provider, body: {} })).status, 400);
  assert.equal((await api("PUT", "/services/999999", { token: ctx.provider, body: { title: "Ghost" } })).status, 404);

  // Owner updates service
  const edited = await api("PUT", `/services/${ctx.serviceId}`, { token: ctx.provider, body: { title: "AC & Fan repair", price: 950 } });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.data.service.title, "AC & Fan repair");
  assert.equal(Number(edited.body.data.service.price), 950);
  assert.equal(edited.body.data.service.is_active, true);

  // Hide service (soft delete)
  const hidden = await api("DELETE", `/services/${ctx.serviceId}`, { token: ctx.provider });
  assert.equal(hidden.status, 200);
  assert.equal(hidden.body.message, "Service listing removed");
  assert.equal((await api("DELETE", "/services/999999", { token: ctx.provider })).status, 404);

  // Hidden service still appears in /services/my with is_active = false
  const mineAfter = await api("GET", "/services/my", { token: ctx.provider });
  const hiddenSvc = mineAfter.body.data.services.find((s) => s.service_id === ctx.serviceId);
  assert.ok(hiddenSvc);
  assert.equal(hiddenSvc.is_active, false);

  // Public lists exclude hidden services and their categories
  const pubServices = await api("GET", `/services?provider_id=${ctx.providerId}`, { token: ctx.customer });
  assert.equal(pubServices.body.data.services.length, 0);

  const pubProvider = await api("GET", `/providers/${ctx.providerId}`, { token: ctx.customer });
  assert.equal(pubProvider.body.data.services.length, 0);
  assert.deepEqual(pubProvider.body.data.provider.categories, []);

  // Cannot create a booking for a hidden service -> 404 "Service not found"
  const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const bookedHidden = await api("POST", "/bookings", { token: ctx.customer, body: { service_id: ctx.serviceId, booking_date: future, address: "Khulna" } });
  assert.equal(bookedHidden.status, 404);
  assert.equal(bookedHidden.body.message, "Service not found");
});

test("logout invalidates the token", async () => {
  assert.equal((await api("POST", "/auth/logout", { token: ctx.customer })).status, 200);
  assert.equal((await api("GET", "/auth/me", { token: ctx.customer })).status, 401);
});

test("server handles bad requests without crashing", async () => {
  assert.equal((await api("POST", "/auth/login", { raw: "{bad json" })).status, 400);
  assert.equal((await api("GET", "/does-not-exist")).status, 404);
  assert.equal((await api("GET", "/health")).status, 200);
});
