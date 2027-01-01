-- NOVAMART fictional catalog seed (repeatable & idempotent).
-- Requires supabase/migrations/202701010001..0004 to be applied first.
-- Existing slugs and SKUs are preserved without overwriting production edits.
begin;

insert into public.categories (name, slug, description, image_url, is_active, sort_order) values
  ('Electronics', 'electronics', 'Everyday audio and imaging', 'headphones.jpg', true, 1),
  ('Fashion', 'fashion', 'Everyday wardrobe essentials', 'sneakers.jpg', true, 2),
  ('Home and Living', 'home', 'Lighting and home accents', 'lamp.jpg', true, 3),
  ('Beauty', 'beauty', 'Personal care essentials', 'skincare.jpg', true, 4),
  ('Accessories', 'accessories', 'Carry and timekeeping essentials', 'bag.jpg', true, 5),
  ('Sports', 'sports', 'Training and movement essentials', 'fitness.jpg', true, 6)
on conflict (slug) do nothing;

insert into public.products (
  category_id, sku, name, slug, description,
  price_paise, compare_at_price_paise, stock_quantity,
  image_url, image_urls, is_active, is_featured, sales_count
)
select
  c.id,
  p.sku,
  p.name,
  p.slug,
  'Fictional demonstration item. ' || p.name || ' from the NOVAMART collection.',
  p.price,
  p.compare_price,
  p.stock,
  p.image,
  p.gallery,
  true,
  p.featured,
  p.sales
from (values
  ('electronics', 'NM-EL-001', 'Nova Studio Headphones', 'nova-studio-headphones', 399900, 499900, 24, 'headphones.jpg', array['headphones.jpg','watch.jpg'], true, 142),
  ('electronics', 'NM-EL-002', 'Frame Digital Camera', 'frame-digital-camera', 3299900, 3599900, 8, 'camera.jpg', array['camera.jpg'], true, 64),
  ('electronics', 'NM-EL-003', 'Studio Audio Plus', 'studio-audio-plus', 459900, 499900, 16, 'headphones.jpg', array['headphones.jpg'], false, 53),
  ('electronics', 'NM-EL-004', 'Frame Travel Camera', 'frame-travel-camera', 2499900, null, 5, 'camera.jpg', array['camera.jpg'], false, 29),
  ('fashion', 'NM-FA-001', 'Stride Everyday Sneakers', 'stride-everyday-sneakers', 349900, 399900, 32, 'sneakers.jpg', array['sneakers.jpg'], true, 188),
  ('fashion', 'NM-FA-002', 'Stride Motion Shoes', 'stride-motion-shoes', 429900, null, 19, 'sneakers.jpg', array['sneakers.jpg'], false, 71),
  ('fashion', 'NM-FA-003', 'Metro Canvas Carry', 'metro-canvas-carry', 159900, 199900, 12, 'bag.jpg', array['bag.jpg'], false, 47),
  ('fashion', 'NM-FA-004', 'Metro Weekend Bag', 'metro-weekend-bag', 289900, null, 11, 'bag.jpg', array['bag.jpg'], false, 38),
  ('home', 'NM-HM-001', 'Halo Desk Lamp', 'halo-desk-lamp', 219900, 259900, 21, 'lamp.jpg', array['lamp.jpg'], true, 119),
  ('home', 'NM-HM-002', 'Halo Reading Light', 'halo-reading-light', 189900, null, 14, 'lamp.jpg', array['lamp.jpg'], false, 44),
  ('home', 'NM-HM-003', 'Halo Ambient Lamp', 'halo-ambient-lamp', 299900, 349900, 9, 'lamp.jpg', array['lamp.jpg'], false, 35),
  ('home', 'NM-HM-004', 'Halo Studio Light', 'halo-studio-light', 359900, null, 7, 'lamp.jpg', array['lamp.jpg'], false, 21),
  ('beauty', 'NM-BT-001', 'Dew Daily Skincare Set', 'dew-daily-set', 179900, 219900, 30, 'skincare.jpg', array['skincare.jpg'], false, 96),
  ('beauty', 'NM-BT-002', 'Dew Hydration Kit', 'dew-hydration-kit', 149900, null, 18, 'skincare.jpg', array['skincare.jpg'], false, 58),
  ('beauty', 'NM-BT-003', 'Dew Evening Ritual', 'dew-evening-ritual', 229900, 259900, 13, 'skincare.jpg', array['skincare.jpg'], false, 40),
  ('beauty', 'NM-BT-004', 'Dew Travel Collection', 'dew-travel-collection', 99900, null, 25, 'skincare.jpg', array['skincare.jpg'], false, 83),
  ('accessories', 'NM-AC-001', 'Orbit Classic Watch', 'orbit-classic-watch', 499900, 599900, 15, 'watch.jpg', array['watch.jpg'], false, 110),
  ('accessories', 'NM-AC-002', 'Orbit Minimal Watch', 'orbit-minimal-watch', 389900, null, 10, 'watch.jpg', array['watch.jpg'], false, 49),
  ('accessories', 'NM-AC-003', 'Carry Day Bag', 'carry-day-bag', 249900, 289900, 17, 'bag.jpg', array['bag.jpg'], false, 67),
  ('accessories', 'NM-AC-004', 'Carry City Pack', 'carry-city-pack', 319900, null, 12, 'bag.jpg', array['bag.jpg'], false, 52),
  ('sports', 'NM-SP-001', 'Motion Training Set', 'motion-training-set', 269900, 299900, 20, 'fitness.jpg', array['fitness.jpg'], false, 77),
  ('sports', 'NM-SP-002', 'Motion Fitness Kit', 'motion-fitness-kit', 349900, null, 8, 'fitness.jpg', array['fitness.jpg'], false, 31),
  ('sports', 'NM-SP-003', 'Stride Sport Trainers', 'stride-sport-trainers', 449900, 499900, 14, 'sneakers.jpg', array['sneakers.jpg'], false, 61),
  ('sports', 'NM-SP-004', 'Motion Studio Kit', 'motion-studio-kit', 199900, null, 0, 'fitness.jpg', array['fitness.jpg'], false, 18)
) as p(category, sku, name, slug, price, compare_price, stock, image, gallery, featured, sales)
join public.categories c on c.slug = p.category
on conflict (slug) do nothing;

-- Seed product_images entries from existing primary image if none exist yet for the product
insert into public.product_images (product_id, image_url, alt_text, sort_order, is_primary)
select p.id, p.image_url, p.name, 0, true
from public.products p
where p.image_url is not null
  and not exists (select 1 from public.product_images pi where pi.product_id = p.id);

-- Seed sample variants for footwear and headphones so variant selection works out of the box
insert into public.product_variants (product_id, sku, name, option_values, price_paise, compare_at_price_paise, stock_quantity, is_active)
select p.id, v.sku, v.vname, v.opts, v.price, v.compare_price, v.stock, true
from (values
  ('nova-studio-headphones', 'NM-EL-001-BLK', 'Matte Black', '{"color":"Matte Black"}'::jsonb, 399900, 499900, 14),
  ('nova-studio-headphones', 'NM-EL-001-SLV', 'Warm Silver', '{"color":"Warm Silver"}'::jsonb, 419900, 499900, 10),
  ('stride-everyday-sneakers', 'NM-FA-001-UK8', 'UK 8 / Cloud', '{"size":"UK 8","color":"Cloud"}'::jsonb, 349900, 399900, 16),
  ('stride-everyday-sneakers', 'NM-FA-001-UK9', 'UK 9 / Cloud', '{"size":"UK 9","color":"Cloud"}'::jsonb, 349900, 399900, 16)
) as v(slug, sku, vname, opts, price, compare_price, stock)
join public.products p on p.slug = v.slug
on conflict (sku) do nothing;

-- Ensure parent product stock reflects sum of active variants when variants are seeded
update public.products p
set stock_quantity = sub.total_stock
from (
  select product_id, sum(stock_quantity)::integer as total_stock
  from public.product_variants
  where is_active = true
  group by product_id
) sub
where p.id = sub.product_id
  and p.stock_quantity is distinct from sub.total_stock;

commit;
