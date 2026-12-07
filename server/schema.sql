-- Database schema for Swiggy Campus.
-- Defines users, restaurants, menu_items, orders, and order_items tables along with indexes.

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  phone         VARCHAR(15),
  password_hash TEXT NOT NULL,
  role          VARCHAR(20) NOT NULL CHECK (role IN ('customer','restaurant')),
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE restaurants (
  id            SERIAL PRIMARY KEY,
  owner_id      INT REFERENCES users(id),
  name          VARCHAR(120) NOT NULL,
  cuisine       VARCHAR(120) NOT NULL,      -- e.g. 'North Indian, Chinese'
  location      VARCHAR(120),               -- e.g. 'Near Main Gate'
  image_url     TEXT,
  rating        NUMERIC(2,1) DEFAULT 4.0,   -- static for now
  delivery_mins INT DEFAULT 25,
  min_order     INT DEFAULT 0,
  is_open       BOOLEAN DEFAULT TRUE
);

CREATE TABLE menu_items (
  id            SERIAL PRIMARY KEY,
  restaurant_id INT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category      VARCHAR(80) NOT NULL,       -- e.g. 'Starters', 'Biryani', 'Beverages'
  name          VARCHAR(120) NOT NULL,
  description   TEXT,
  price         INT NOT NULL,               -- in rupees
  is_veg        BOOLEAN DEFAULT TRUE,
  image_url     TEXT,
  in_stock      BOOLEAN DEFAULT TRUE
);

CREATE TABLE orders (
  id             SERIAL PRIMARY KEY,
  user_id        INT NOT NULL REFERENCES users(id),
  restaurant_id  INT NOT NULL REFERENCES restaurants(id),
  delivery_place VARCHAR(200) NOT NULL,     -- hostel / block / room text
  phone          VARCHAR(15) NOT NULL,
  note           TEXT,
  total          INT NOT NULL,
  status         VARCHAR(30) NOT NULL DEFAULT 'PLACED'
                 CHECK (status IN ('PLACED','ACCEPTED','PREPARING','OUT_FOR_DELIVERY','DELIVERED','REJECTED')),
  created_at     TIMESTAMP DEFAULT NOW()
);

CREATE TABLE order_items (
  id             SERIAL PRIMARY KEY,
  order_id       INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id   INT REFERENCES menu_items(id),
  name           VARCHAR(120) NOT NULL,     -- copied at order time
  price_at_order INT NOT NULL,              -- copied at order time
  quantity       INT NOT NULL CHECK (quantity > 0)
);

CREATE INDEX idx_menu_restaurant ON menu_items(restaurant_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_restaurant ON orders(restaurant_id, status);
