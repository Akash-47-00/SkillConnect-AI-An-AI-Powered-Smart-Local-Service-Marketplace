INSERT INTO categories (category_name, description) VALUES
  ('Electrical', 'Electrical installation, repair, and maintenance'),
  ('Plumbing', 'Plumbing installation and repair'),
  ('Cleaning', 'Home and office cleaning services'),
  ('Painting', 'Interior and exterior painting'),
  ('Appliance Repair', 'Repair and maintenance of household appliances'),
  ('Tutoring', 'Academic tutoring and study support'),
  ('Car Mechanic', 'Vehicle maintenance and repair')
ON CONFLICT (category_name) DO NOTHING;
