CREATE DATABASE IF NOT EXISTS cara_shop;
USE cara_shop;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  category VARCHAR(60) NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(160) NOT NULL,
  shipping_address TEXT NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO products (name, description, price, category, image_url, stock) VALUES
  ('Minimalist Canvas Tote', 'Heavyweight organic cotton tote bag with reinforced handles.', 28.00, 'Bags', 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80', 18),
  ('Ceramic Pour-Over Set', 'Hand-glazed stoneware coffee dripper and matching carafe.', 46.50, 'Home', 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80', 12),
  ('Wireless Desk Lamp', 'Rechargeable aluminum LED lamp with 3-level warm dimming.', 64.00, 'Electronics', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80', 9),
  ('Merino Wool Beanie', 'Soft ribbed knit beanie for everyday cold-weather comfort.', 32.00, 'Apparel', 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=600&q=80', 25),
  ('Stainless Travel Tumbler', 'Double-wall insulated 16oz tumbler keeps drinks hot or cold.', 24.00, 'Home', 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80', 30),
  ('Mechanical Keycap Set', 'PBT double-shot keycaps in a clean retro colorway.', 54.00, 'Electronics', 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=600&q=80', 15);
