-- Run after 001_catalog_rehearsal.sql in the same session.
-- The final rollback leaves no persistent data.
insert into categories(name, slug, description, image_url) values
('Electronics','electronics','Everyday audio and imaging','headphones.jpg'),
('Fashion','fashion','Everyday wardrobe essentials','sneakers.jpg'),
('Home and Living','home','Lighting and home accents','lamp.jpg'),
('Beauty','beauty','Personal care essentials','skincare.jpg'),
('Accessories','accessories','Carry and timekeeping essentials','bag.jpg'),
('Sports','sports','Training and movement essentials','fitness.jpg')
on conflict (slug) do update set name=excluded.name, description=excluded.description, image_url=excluded.image_url;

insert into products(category_id, name, slug, description, price_paise, compare_at_price_paise, stock_quantity, image_url, is_active)
select c.id, p.name, p.slug, 'Fictional demonstration item. ' || p.name || ' from the NOVAMART collection.',
       p.price, p.compare_price, p.stock, p.image, true
from (values
('electronics','Nova Studio Headphones','nova-studio-headphones',399900,499900,24,'headphones.jpg'),
('electronics','Frame Digital Camera','frame-digital-camera',3299900,3599900,8,'camera.jpg'),
('electronics','Studio Audio Plus','studio-audio-plus',459900,499900,16,'headphones.jpg'),
('electronics','Frame Travel Camera','frame-travel-camera',2499900,null,5,'camera.jpg'),
('fashion','Stride Everyday Sneakers','stride-everyday-sneakers',349900,399900,32,'sneakers.jpg'),
('fashion','Stride Motion Shoes','stride-motion-shoes',429900,null,19,'sneakers.jpg'),
('fashion','Metro Canvas Carry','metro-canvas-carry',159900,199900,12,'bag.jpg'),
('fashion','Metro Weekend Bag','metro-weekend-bag',289900,null,11,'bag.jpg'),
('home','Halo Desk Lamp','halo-desk-lamp',219900,259900,21,'lamp.jpg'),
('home','Halo Reading Light','halo-reading-light',189900,null,14,'lamp.jpg'),
('home','Halo Ambient Lamp','halo-ambient-lamp',299900,349900,9,'lamp.jpg'),
('home','Halo Studio Light','halo-studio-light',359900,null,7,'lamp.jpg'),
('beauty','Dew Daily Skincare Set','dew-daily-set',179900,219900,30,'skincare.jpg'),
('beauty','Dew Hydration Kit','dew-hydration-kit',149900,null,18,'skincare.jpg'),
('beauty','Dew Evening Ritual','dew-evening-ritual',229900,259900,13,'skincare.jpg'),
('beauty','Dew Travel Collection','dew-travel-collection',99900,null,25,'skincare.jpg'),
('accessories','Orbit Classic Watch','orbit-classic-watch',499900,599900,15,'watch.jpg'),
('accessories','Orbit Minimal Watch','orbit-minimal-watch',389900,null,10,'watch.jpg'),
('accessories','Carry Day Bag','carry-day-bag',249900,289900,17,'bag.jpg'),
('accessories','Carry City Pack','carry-city-pack',319900,null,12,'bag.jpg'),
('sports','Motion Training Set','motion-training-set',269900,299900,20,'fitness.jpg'),
('sports','Motion Fitness Kit','motion-fitness-kit',349900,null,8,'fitness.jpg'),
('sports','Stride Sport Trainers','stride-sport-trainers',449900,499900,14,'sneakers.jpg'),
('sports','Motion Studio Kit','motion-studio-kit',199900,null,0,'fitness.jpg')
) as p(category, name, slug, price, compare_price, stock, image)
join categories c on c.slug=p.category
on conflict (slug) do update set
  category_id=excluded.category_id, name=excluded.name, description=excluded.description,
  price_paise=excluded.price_paise, compare_at_price_paise=excluded.compare_at_price_paise,
  stock_quantity=excluded.stock_quantity, image_url=excluded.image_url, is_active=excluded.is_active;
rollback;
