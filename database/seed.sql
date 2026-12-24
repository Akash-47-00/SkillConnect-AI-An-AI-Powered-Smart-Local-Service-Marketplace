INSERT INTO categories (category_name, description) VALUES
  ('Electrical', 'Electrical installation, repair, and maintenance'),
  ('Plumbing', 'Plumbing installation and repair'),
  ('Cleaning', 'Home and office cleaning services'),
  ('Painting', 'Interior and exterior painting'),
  ('Appliance Repair', 'Repair and maintenance of household appliances')
ON CONFLICT (category_name) DO NOTHING;
