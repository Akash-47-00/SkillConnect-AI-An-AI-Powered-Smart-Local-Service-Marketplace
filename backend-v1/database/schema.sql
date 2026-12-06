-- SkillConnect AI - PostgreSQL schema
-- Based on the approved ER Diagram (CSE4104-7B-T08_ERDiagram.pdf)
-- Run with: npm run db:init (from the backend folder)

DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS service_listings CASCADE;
DROP TABLE IF EXISTS provider_profiles CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- USERS (Customer, Provider, Admin)
CREATE TABLE users (
    user_id        SERIAL PRIMARY KEY,
    full_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(150) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    phone          VARCHAR(20),
    role           VARCHAR(20)  NOT NULL CHECK (role IN ('Customer', 'Provider', 'Admin')),
    created_at     TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- CATEGORIES (electrician, plumber, tutor, ...)
CREATE TABLE categories (
    category_id    SERIAL PRIMARY KEY,
    category_name  VARCHAR(100) NOT NULL UNIQUE,
    description    TEXT
);

-- PROVIDER_PROFILES (1:1 with users who have role = Provider)
CREATE TABLE provider_profiles (
    provider_id    SERIAL PRIMARY KEY,
    user_id        INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    bio            TEXT,
    skills         TEXT,
    location       VARCHAR(150),
    min_budget     DECIMAL(10,2) CHECK (min_budget >= 0),
    max_budget     DECIMAL(10,2) CHECK (max_budget >= 0),
    availability   VARCHAR(150),
    avg_rating     DECIMAL(3,2) NOT NULL DEFAULT 0 CHECK (avg_rating BETWEEN 0 AND 5),
    CONSTRAINT budget_range CHECK (min_budget IS NULL OR max_budget IS NULL OR min_budget <= max_budget)
);

-- SERVICE_LISTINGS (a provider offers services in a category)
CREATE TABLE service_listings (
    service_id     SERIAL PRIMARY KEY,
    provider_id    INT NOT NULL REFERENCES provider_profiles(provider_id) ON DELETE CASCADE,
    category_id    INT NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
    title          VARCHAR(150) NOT NULL,
    description    TEXT,
    price          DECIMAL(10,2) CHECK (price >= 0)
);

-- BOOKINGS (a customer books a provider's service)
CREATE TABLE bookings (
    booking_id     SERIAL PRIMARY KEY,
    customer_id    INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    provider_id    INT NOT NULL REFERENCES provider_profiles(provider_id) ON DELETE CASCADE,
    service_id     INT NOT NULL REFERENCES service_listings(service_id) ON DELETE CASCADE,
    booking_date   DATE NOT NULL,
    address        VARCHAR(255) NOT NULL,
    note           TEXT,
    status         VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- REVIEWS (0..1 review per booking)
CREATE TABLE reviews (
    review_id      SERIAL PRIMARY KEY,
    booking_id     INT NOT NULL UNIQUE REFERENCES bookings(booking_id) ON DELETE CASCADE,
    rating         INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment        TEXT,
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- NOTIFICATIONS
CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message         TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for foreign keys and common filters
CREATE INDEX idx_service_listings_provider ON service_listings(provider_id);
CREATE INDEX idx_service_listings_category ON service_listings(category_id);
CREATE INDEX idx_bookings_customer ON bookings(customer_id);
CREATE INDEX idx_bookings_provider ON bookings(provider_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_provider_location ON provider_profiles(location);
