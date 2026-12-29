// Populate fictional marketplace content for the existing demo accounts.
// The accounts must already exist with the roles listed below.
import "dotenv/config";
import pool, { withTransaction } from "../config/db.js";

const customers = ["customer1@demo.com", "customer2@demo.com"];
class DemoExistsError extends Error {}
const providers = [
  { email: "provider1@demo.com", bio: "Repairs fans and household wiring.", skills: "wiring, fan repair", location: "Khulna", min: 500, max: 1800, rating: 4.6 },
  { email: "provider2@demo.com", bio: "Handles household plumbing repairs.", skills: "plumbing, pipe repair", location: "Khulna", min: 400, max: 1600, rating: 4.8 },
  { email: "provider3@demo.com", bio: "Offers home and office cleaning.", skills: "cleaning, deep cleaning", location: "Dhaka", min: 300, max: 2200, rating: 4.5 },
  { email: "provider4@demo.com", bio: "Paints rooms and exterior walls.", skills: "painting, wall preparation", location: "Khulna", min: 800, max: 3000, rating: 4.7 },
  { email: "provider5@demo.com", bio: "Repairs common household appliances.", skills: "appliance repair, fridge repair", location: "Rajshahi", min: 500, max: 2500, rating: 4.4 },
  { email: "provider6@demo.com", bio: "Offers tutoring and study support.", skills: "tutoring, mathematics", location: "Khulna", min: 300, max: 1200, rating: 4.9 },
];

// Provider index, category, title, description and price.
const services = [
  [0, "Electrical", "Ceiling fan repair", "Inspect and repair a ceiling fan.", 800],
  [0, "Electrical", "Room wiring visit", "Inspect wiring in one room.", 1500],
  [1, "Plumbing", "Tap repair", "Repair a leaking household tap.", 500],
  [1, "Plumbing", "Pipe inspection", "Locate a leak in a household pipe.", 900],
  [2, "Cleaning", "Apartment cleaning", "Clean common rooms in an apartment.", 1200],
  [2, "Cleaning", "Kitchen deep cleaning", "Clean counters, tiles and cabinets.", 900],
  [3, "Painting", "Single room painting", "Prepare and paint the walls of a room.", 2800],
  [3, "Painting", "Wall touch up", "Touch up small patches of painted wall.", 800],
  [4, "Appliance Repair", "Fridge inspection", "Inspect a fridge that is not cooling.", 700],
  [4, "Appliance Repair", "Washing machine repair", "Inspect and repair a washing machine.", 1800],
  [5, "Tutoring", "Math tutoring session", "One session of mathematics practice.", 500],
  [5, "Tutoring", "Study skills session", "Plan a study routine with a student.", 400],
];

async function seedDemo(client) {
  const emails = [...customers, ...providers.map((provider) => provider.email)];
  const { rows: users } = await client.query(
    "SELECT user_id, email, role FROM users WHERE email = ANY($1::text[]) FOR UPDATE",
    [emails]
  );
  const byEmail = new Map(users.map((user) => [user.email, user]));
  const missing = emails.filter((email) => !byEmail.has(email));
  if (missing.length) {
    throw new Error("Create the demo accounts first: " + missing.join(", "));
  }
  if (customers.some((email) => byEmail.get(email).role !== "Customer") ||
      providers.some((provider) => byEmail.get(provider.email).role !== "Provider")) {
    throw new Error("Demo accounts must have the expected Customer or Provider roles.");
  }

  const providerIds = [];
  for (const provider of providers) {
    const userId = byEmail.get(provider.email).user_id;
    await client.query(
      "INSERT INTO provider_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
      [userId]
    );
    const { rows: [profile] } = await client.query(
      "SELECT provider_id, bio, skills, location, min_budget, max_budget, availability, avg_rating FROM provider_profiles WHERE user_id = $1",
      [userId]
    );
    if (profile.bio || profile.skills || profile.location || profile.min_budget != null ||
        profile.max_budget != null || profile.availability || Number(profile.avg_rating) !== 0) {
      throw new DemoExistsError();
    }
    providerIds.push(profile.provider_id);
  }
  const existing = await client.query(
    "SELECT 1 FROM service_listings WHERE provider_id = ANY($1::bigint[]) LIMIT 1",
    [providerIds]
  );
  if (existing.rowCount) throw new DemoExistsError();

  const categoryNames = [...new Set(services.map((service) => service[1]))];
  const { rows: categories } = await client.query(
    "SELECT category_id, category_name FROM categories WHERE category_name = ANY($1::text[])",
    [categoryNames]
  );
  if (categories.length !== categoryNames.length) {
    throw new Error("Run db:init to add all seven demo categories first.");
  }
  const categoryIds = new Map(categories.map((category) => [category.category_name, category.category_id]));

  for (let i = 0; i < providers.length; i++) {
    const p = providers[i];
    await client.query(
      "UPDATE provider_profiles SET bio=$1, skills=$2, location=$3, min_budget=$4, max_budget=$5, availability=$6, avg_rating=$7 WHERE provider_id=$8",
      [p.bio, p.skills, p.location, p.min, p.max, "Sat-Thu, 9am-7pm", p.rating, providerIds[i]]
    );
  }
  const listings = [];
  for (const [providerIndex, category, title, description, price] of services) {
    const { rows: [listing] } = await client.query(
      "INSERT INTO service_listings (provider_id, category_id, title, description, price) VALUES ($1,$2,$3,$4,$5) RETURNING service_id",
      [providerIds[providerIndex], categoryIds.get(category), title, description, price]
    );
    listings.push({ id: listing.service_id, providerIndex, title });
  }

  const choices = [0, 2, 4, 6, 8, 10, 1, 11];
  const statuses = ["Pending", "Accepted", "Rejected"];
  for (let i = 0; i < choices.length; i++) {
    const listing = listings[choices[i]];
    const customerId = byEmail.get(customers[i % customers.length]).user_id;
    const status = statuses[i % statuses.length];
    await client.query(
      "INSERT INTO bookings (customer_id, provider_id, service_id, booking_date, address, note, status) VALUES ($1,$2,$3,CURRENT_DATE + $4::int,$5,$6,$7)",
      [customerId, providerIds[listing.providerIndex], listing.id, i + 3, "Demo House " + (i + 1) + ", " + providers[listing.providerIndex].location, "Fictional demo booking", status]
    );
    await client.query(
      "INSERT INTO notifications (user_id, message, is_read) VALUES ($1,$2,$3)",
      [byEmail.get(providers[listing.providerIndex].email).user_id, "Demo booking request: " + listing.title, i % 2 === 0]
    );
    if (status !== "Pending") {
      await client.query(
        "INSERT INTO notifications (user_id, message) VALUES ($1,$2)",
        [customerId, "Demo booking " + status.toLowerCase() + ": " + listing.title]
      );
    }
  }
  return true;
}

try {
  if (process.env.NODE_ENV === "production") throw new Error("Demo data is for development only.");
  await withTransaction(seedDemo);
  console.log("Fictional demo content created.");
} catch (err) {
  if (err instanceof DemoExistsError) {
    console.log("Demo data already exists; nothing changed.");
  } else {
    console.error("Could not seed demo content:", err.message);
    process.exitCode = 1;
  }
} finally {
  await pool.end();
}
