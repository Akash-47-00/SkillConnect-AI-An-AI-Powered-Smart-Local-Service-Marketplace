-- Default service categories (safe to run more than once)
INSERT INTO categories (category_name, description) VALUES
    ('Electrician', 'Wiring, fan, light and electrical repair'),
    ('Plumber', 'Pipe, tap, sink and bathroom repair'),
    ('Tutor', 'Home tutoring and academic support'),
    ('Mechanic', 'Bike and car repair and maintenance'),
    ('Cleaner', 'Home and office cleaning')
ON CONFLICT (category_name) DO NOTHING;
