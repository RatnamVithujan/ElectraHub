-- ElectraHub database  (import via phpMyAdmin > Import, or the SQL tab)
CREATE DATABASE IF NOT EXISTS electrahub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE electrahub;

DROP TABLE IF EXISTS reservation_items;
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  phone         VARCHAR(20)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  image       VARCHAR(255) NOT NULL,          -- file name inside images/data/category/
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE products (
  product_id  INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name        VARCHAR(150) NOT NULL,
  brand       VARCHAR(80)  DEFAULT NULL,
  description TEXT,
  price       DECIMAL(10,2) NOT NULL,
  old_price   DECIMAL(10,2) DEFAULT NULL,     -- set this to make it a "deal"
  stock       INT NOT NULL DEFAULT 0,
  image       VARCHAR(255) DEFAULT NULL,      -- file name inside images/data/product/
  is_featured TINYINT(1) NOT NULL DEFAULT 0,  -- shows in Popular Items on the home page
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prod_cat FOREIGN KEY (category_id) REFERENCES categories(category_id)
) ENGINE=InnoDB;

CREATE TABLE reservations (            -- one row per reservation (a "set" of items), one reference number
  reservation_id INT AUTO_INCREMENT PRIMARY KEY,
  ref_no         VARCHAR(20) NOT NULL UNIQUE,
  user_id        INT NOT NULL,
  note           VARCHAR(255) DEFAULT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at     DATETIME NOT NULL,           -- created_at + 2 days
  CONSTRAINT fk_res_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE reservation_items (       -- the products inside a reservation
  item_id        INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NOT NULL,
  product_id     INT NOT NULL,
  quantity       INT NOT NULL DEFAULT 1,
  UNIQUE KEY uq_res_prod (reservation_id, product_id),
  CONSTRAINT fk_item_res  FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE,
  CONSTRAINT fk_item_prod FOREIGN KEY (product_id)     REFERENCES products(product_id)         ON DELETE CASCADE
) ENGINE=InnoDB;

-- Categories (images 1.jpg - 6.jpg already exist in images/data/category/)
INSERT INTO categories (category_id, name, image) VALUES
 (1,'Refrigerators','1.jpg'),
 (2,'Washing Machines','2.jpg'),
 (3,'Televisions','3.jpg'),
 (4,'Microwaves','4.jpg'),
 (5,'Blenders','5.jpg'),
 (6,'Air Conditioners','6.jpg');

-- Sample products (no image yet -> the site shows the category image until you upload one in the admin panel)
INSERT INTO products (category_id, name, brand, description, price, old_price, stock, is_featured) VALUES
 (1,'Double Door Inverter Refrigerator 320L','Samsung','Frost-free double door refrigerator with digital inverter compressor, multi-airflow cooling and a large vegetable crisper.',189900,209900,6,1),
 (1,'Single Door Refrigerator 190L','LG','Compact single door refrigerator with smart inverter technology and toughened glass shelves.',92500,NULL,10,0),
 (2,'Front Load Washing Machine 8kg','LG','8kg front load washer with 6 motion direct drive, steam wash and 1200 RPM spin.',164000,179000,5,1),
 (2,'Top Load Washing Machine 7kg','Panasonic','Fully automatic top load washer with stainless steel drum and quick wash cycle.',78900,NULL,8,0),
 (3,'55 inch 4K Smart LED TV','Sony','4K HDR smart television with Google TV, Dolby Audio and voice remote.',239900,259900,4,1),
 (3,'43 inch Full HD Smart TV','Hisense','Full HD smart TV with built-in streaming apps and slim bezel design.',89900,NULL,9,0),
 (4,'25L Solid Grill Microwave Oven','Panasonic','25L microwave with solid grill, auto-cook menus and child lock.',34900,38900,12,1),
 (4,'20L Solo Microwave Oven','Samsung','20L solo microwave with ceramic enamel interior and easy-clean cavity.',21900,NULL,15,0),
 (5,'Multi-Function Blender 1.5L','Philips','600W blender with ProBlend glass jar, ice crush and pulse function.',15900,NULL,20,1),
 (5,'Jug Blender with Grinder','Panasonic','Powerful blender with additional dry grinder jar for spices and coffee.',12900,14500,14,0),
 (6,'Inverter Split AC 12000 BTU','Daikin','Energy saving inverter split air conditioner with fast cooling and auto-clean.',148000,162000,5,1),
 (6,'Non-Inverter Split AC 9000 BTU','Midea','Efficient split AC for small rooms with turbo cooling mode.',99900,NULL,7,0);

-- Admin account.  Login: admin@electrahub.lk   Password: Admin@123   (change it after first login)
INSERT INTO users (full_name, email, phone, password_hash, role) VALUES
 ('ElectraHub Admin','admin@electrahub.lk','0771234567','$2y$10$nXNtbXZMsEyhIkRlo4UUYOnsmIF3RpOnUPQFCkeB.f3A3uxTMJ95S','admin');
