-- =============================================================================
-- Storely demo seed (PRD §5.7)
--
-- Deterministic: setseed() runs before any random(), so every run produces the
-- same data (dates are relative to now(), so the charts always look current).
-- Safe to re-run: business tables are truncated first; demo users are upserted.
-- Runs as `postgres` (SQL editor, `supabase db reset`, or the nightly reset).
-- =============================================================================

select setseed(0.42);

truncate table
  public.order_status_history,
  public.order_items,
  public.orders,
  public.customers,
  public.products,
  public.categories
restart identity cascade;

-- -----------------------------------------------------------------------------
-- Demo users (password: Demo@12345). The on_auth_user_created trigger creates
-- their profiles; we then set names and the admin role.
-- -----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, reauthentication_token, phone_change, phone_change_token,
  is_sso_user, is_anonymous
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('Demo@12345', extensions.gen_salt('bf')), now() - interval '180 days',
  '{"provider": "email", "providers": ["email"]}'::jsonb,
  jsonb_build_object('full_name', u.full_name),
  now() - interval '180 days', now() - interval '180 days',
  '', '', '', '', '', '', '', '',
  false, false
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'admin@storely.demo', 'Sohaib Khaled'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'staff@storely.demo', 'Noura Al-Harbi')
) as u (id, email, full_name)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select
  u.id, u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  now() - interval '180 days', now() - interval '180 days', now() - interval '180 days'
from auth.users as u
where u.id in ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002')
on conflict (provider_id, provider) do nothing;

update public.profiles as p
set full_name = v.full_name,
    role = v.role::public.app_role,
    created_at = now() - interval '180 days'
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'Sohaib Khaled', 'admin'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'Noura Al-Harbi', 'staff')
) as v (id, full_name, role)
where p.id = v.id;

-- -----------------------------------------------------------------------------
-- Categories
-- -----------------------------------------------------------------------------
insert into public.categories (name_en, name_ar, slug, created_at) values
  ('Oud',       'عود',        'oud',       now() - interval '170 days'),
  ('Musk',      'مسك',        'musk',      now() - interval '170 days'),
  ('Floral',    'زهري',       'floral',    now() - interval '170 days'),
  ('Oriental',  'شرقي',       'oriental',  now() - interval '170 days'),
  ('Fresh',     'منعش',       'fresh',     now() - interval '170 days'),
  ('Gift Sets', 'أطقم هدايا', 'gift-sets', now() - interval '170 days');

-- -----------------------------------------------------------------------------
-- Products: 40 items. 3 inactive, 2 out of stock, 5 low stock, several on sale.
-- Images are left empty for now (see the Phase 1 notes).
-- -----------------------------------------------------------------------------
insert into public.products (
  sku, category_id, name_en, name_ar, description_en, description_ar,
  price, compare_at_price, stock, size_ml, is_active, created_at, updated_at
)
select
  p.sku, c.id, p.name_en, p.name_ar, p.description_en, p.description_ar,
  p.price, p.compare_at_price, p.stock, p.size_ml, p.is_active,
  now() - interval '160 days' + (random() * interval '20 days'),
  now() - (random() * interval '60 days')
from (values
  -- Oud
  ('STR-OUD-001', 'oud', 'Royal Oud', 'عود ملكي', 'Rare aged agarwood with a deep, regal finish.', 'خشب عود معتّق نادر بلمسة ملكية عميقة.', 1450.00, null, 14, 100, true),
  ('STR-OUD-002', 'oud', 'Cambodian Oud Intense', 'عود كمبودي مركّز', 'Concentrated Cambodian oud with sweet, leathery depth.', 'عود كمبودي مركّز بعمق جلدي دافئ.', 980.00, null, 9, 50, true),
  ('STR-OUD-003', 'oud', 'Oud Al Layl', 'عود الليل', 'A smoky evening oud softened with amber.', 'عود مسائي مدخّن يلطّفه العنبر.', 690.00, 820.00, 22, 75, true),
  ('STR-OUD-004', 'oud', 'Smoky Oud', 'عود مدخّن', 'Charred woods and incense for a bold signature.', 'أخشاب محروقة وبخور لبصمة جريئة.', 540.00, null, 31, 100, true),
  ('STR-OUD-005', 'oud', 'Oud & Rose', 'عود وورد', 'Classic pairing of Taif rose and dark oud.', 'مزيج كلاسيكي من الورد الطائفي والعود الداكن.', 610.00, null, 18, 75, true),
  ('STR-OUD-006', 'oud', 'Amber Oud', 'عود عنبري', 'Warm amber wrapped around creamy oud.', 'عنبر دافئ يحتضن عودًا ناعمًا.', 760.00, null, 3, 100, true),
  ('STR-OUD-007', 'oud', 'Oud Mubakhar', 'عود مبخّر', 'Inspired by the traditional incense burner.', 'مستوحى من المبخرة التقليدية.', 420.00, null, 27, 50, true),
  ('STR-OUD-008', 'oud', 'Desert Oud', 'عود الصحراء', 'Dry woods and warm sand at dusk.', 'أخشاب جافة ورمال دافئة عند الغروب.', 890.00, null, 12, 100, false),
  -- Musk
  ('STR-MSK-001', 'musk', 'White Musk', 'مسك أبيض', 'Clean, soft musk for everyday wear.', 'مسك نظيف وناعم للاستخدام اليومي.', 89.00, null, 74, 50, true),
  ('STR-MSK-002', 'musk', 'Musk Tahara', 'مسك الطهارة', 'Pure and powdery, a beloved classic.', 'نقي وبودري، كلاسيكي محبوب.', 95.00, null, 66, 50, true),
  ('STR-MSK-003', 'musk', 'Red Musk', 'مسك أحمر', 'Musk warmed with red berries and spice.', 'مسك يدفئه التوت الأحمر والتوابل.', 160.00, 199.00, 40, 75, true),
  ('STR-MSK-004', 'musk', 'Musk Al Ghazal', 'مسك الغزال', 'Rich animalic musk with a velvety trail.', 'مسك غني بأثر مخملي يدوم.', 340.00, null, 25, 100, true),
  ('STR-MSK-005', 'musk', 'Silk Musk', 'مسك حريري', 'Silky musk with a hint of iris.', 'مسك حريري مع لمسة من السوسن.', 210.00, null, 0, 75, true),
  ('STR-MSK-006', 'musk', 'Amber Musk', 'مسك عنبري', 'Golden amber layered over soft musk.', 'عنبر ذهبي فوق مسك ناعم.', 280.00, null, 33, 100, true),
  ('STR-MSK-007', 'musk', 'Rose Musk', 'مسك الورد', 'Fresh rose petals on a clean musk base.', 'بتلات ورد منعشة على قاعدة مسك نظيفة.', 130.00, null, 4, 50, true),
  -- Floral
  ('STR-FLR-001', 'floral', 'Taif Rose', 'ورد طائفي', 'Hand-picked roses from the Taif highlands.', 'ورد مقطوف يدويًا من مرتفعات الطائف.', 520.00, null, 16, 50, true),
  ('STR-FLR-002', 'floral', 'Jasmine Night', 'ياسمين الليل', 'Night-blooming jasmine, sweet and heady.', 'ياسمين يتفتح ليلًا، حلو وآسر.', 310.00, 360.00, 29, 100, true),
  ('STR-FLR-003', 'floral', 'Orange Blossom', 'زهر البرتقال', 'Bright neroli and honeyed orange blossom.', 'نيرولي مشرق وزهر برتقال بلمسة عسل.', 240.00, null, 38, 75, true),
  ('STR-FLR-004', 'floral', 'Velvet Iris', 'سوسن مخملي', 'Powdery iris with a soft suede touch.', 'سوسن بودري بلمسة شامواه ناعمة.', 380.00, null, 21, 100, true),
  ('STR-FLR-005', 'floral', 'Gardenia Bloom', 'تفتّح الغاردينيا', 'Creamy gardenia with green leaves.', 'غاردينيا كريمية مع أوراق خضراء.', 195.00, null, 2, 50, true),
  ('STR-FLR-006', 'floral', 'Peony Mist', 'رذاذ الفاوانيا', 'Light peony and dewy petals.', 'فاوانيا خفيفة وبتلات ندية.', 175.00, null, 20, 75, false),
  ('STR-FLR-007', 'floral', 'Tuberose Absolute', 'زهرة التيوبروز', 'Opulent tuberose for special evenings.', 'تيوبروز فاخر للأمسيات الخاصة.', 430.00, null, 15, 100, true),
  -- Oriental
  ('STR-ORN-001', 'oriental', 'Saffron Amber', 'زعفران وعنبر', 'Precious saffron over resinous amber.', 'زعفران ثمين فوق عنبر راتنجي.', 470.00, null, 24, 100, true),
  ('STR-ORN-002', 'oriental', 'Bakhoor Nights', 'ليالي البخور', 'The scent of a majlis filled with bakhoor.', 'رائحة مجلس يعبق بالبخور.', 360.00, 420.00, 30, 75, true),
  ('STR-ORN-003', 'oriental', 'Vanilla Oud', 'فانيلا وعود', 'Smooth vanilla meets soft oud.', 'فانيلا ناعمة تلتقي بعود هادئ.', 520.00, null, 19, 100, true),
  ('STR-ORN-004', 'oriental', 'Majlis', 'مجلس', 'Cardamom, coffee and warm woods.', 'هيل وقهوة وأخشاب دافئة.', 650.00, null, 17, 100, true),
  ('STR-ORN-005', 'oriental', 'Spiced Leather', 'جلد متبّل', 'Supple leather with clove and pepper.', 'جلد ناعم مع القرنفل والفلفل.', 395.00, null, 0, 75, true),
  ('STR-ORN-006', 'oriental', 'Incense Path', 'درب اللبان', 'Frankincense from the ancient trade route.', 'لبان من طريق التجارة القديم.', 285.00, null, 26, 50, true),
  ('STR-ORN-007', 'oriental', 'Arabian Nights', 'ليالٍ عربية', 'Dates, amber and rose under the stars.', 'تمر وعنبر وورد تحت النجوم.', 560.00, null, 3, 100, true),
  -- Fresh
  ('STR-FRS-001', 'fresh', 'Ocean Breeze', 'نسيم البحر', 'Sea salt and airy citrus.', 'ملح البحر وحمضيات خفيفة.', 189.00, null, 45, 100, true),
  ('STR-FRS-002', 'fresh', 'Citrus Splash', 'رذاذ الحمضيات', 'Lemon, grapefruit and a burst of mint.', 'ليمون وجريب فروت ولمسة نعناع.', 145.00, 179.00, 52, 75, true),
  ('STR-FRS-003', 'fresh', 'Green Tea Mint', 'شاي أخضر ونعناع', 'Calm green tea brightened with mint.', 'شاي أخضر هادئ ينعشه النعناع.', 165.00, null, 37, 100, true),
  ('STR-FRS-004', 'fresh', 'Lime Vetiver', 'ليمون وفيتيفر', 'Zesty lime grounded by vetiver.', 'ليمون منعش تثبّته جذور الفيتيفر.', 220.00, null, 28, 75, true),
  ('STR-FRS-005', 'fresh', 'Morning Dew', 'ندى الصباح', 'Dewy greens and white flowers.', 'أوراق ندية وزهور بيضاء.', 120.00, null, 58, 50, true),
  ('STR-FRS-006', 'fresh', 'Bergamot Sky', 'سماء البرغموت', 'Sparkling bergamot and blue sky accords.', 'برغموت متلألئ ونفحات سماوية.', 235.00, null, 22, 100, false),
  -- Gift sets
  ('STR-GFT-001', 'gift-sets', 'Oud Discovery Set', 'طقم اكتشاف العود', 'Five oud miniatures to find your favorite.', 'خمس عبوات عود صغيرة لتكتشف المفضل لديك.', 690.00, null, 13, 50, true),
  ('STR-GFT-002', 'gift-sets', 'Musk Trio', 'ثلاثي المسك', 'Three signature musks in one box.', 'ثلاثة أنواع مسك مميزة في علبة واحدة.', 250.00, 299.00, 34, 50, true),
  ('STR-GFT-003', 'gift-sets', 'Ramadan Gift Box', 'صندوق هدايا رمضان', 'Oud, musk and bakhoor in a festive box.', 'عود ومسك وبخور في علبة احتفالية.', 980.00, null, 4, 100, true),
  ('STR-GFT-004', 'gift-sets', 'Bride''s Collection', 'مجموعة العروس', 'A luxurious floral set for the big day.', 'مجموعة زهرية فاخرة ليوم العمر.', 1250.00, null, 8, 75, true),
  ('STR-GFT-005', 'gift-sets', 'Gentleman''s Set', 'طقم الرجل الأنيق', 'Oud, leather and a travel atomizer.', 'عود وجلد مع بخاخ للسفر.', 820.00, null, 11, 100, true)
) as p (sku, category_slug, name_en, name_ar, description_en, description_ar, price, compare_at_price, stock, size_ml, is_active)
join public.categories as c on c.slug = p.category_slug;

-- -----------------------------------------------------------------------------
-- Customers: 80, Saudi cities, a mix of Arabic and English names.
-- -----------------------------------------------------------------------------
do $$
declare
  first_en text[] := array['Mohammed','Abdullah','Fahad','Khalid','Saud','Faisal','Omar','Yousef','Turki','Nasser',
                           'Sultan','Ahmed','Ali','Majed','Bandar','Saleh','Rakan','Hamad','Ziyad','Waleed',
                           'Noura','Sara','Reem','Lama','Haya','Maha','Dana','Jawaher','Hessa','Lulwa',
                           'Shahad','Ghada','Amal','Rawan','Mashael','Atheer','Joud','Layan','Asma','Fatimah'];
  first_ar text[] := array['محمد','عبدالله','فهد','خالد','سعود','فيصل','عمر','يوسف','تركي','ناصر',
                           'سلطان','أحمد','علي','ماجد','بندر','صالح','راكان','حمد','زياد','وليد',
                           'نورة','سارة','ريم','لمى','هيا','مها','دانة','جواهر','حصة','لولوة',
                           'شهد','غادة','أمل','روان','مشاعل','أثير','جود','ليان','أسماء','فاطمة'];
  last_en  text[] := array['Al-Qahtani','Al-Otaibi','Al-Shehri','Al-Ghamdi','Al-Harbi','Al-Dosari','Al-Zahrani',
                           'Al-Mutairi','Al-Anazi','Al-Shammari','Al-Subaie','Al-Malki','Al-Juhani','Al-Rashidi',
                           'Al-Omari','Al-Hajri','Al-Yami','Al-Asmari','Al-Tamimi','Al-Bishi'];
  last_ar  text[] := array['القحطاني','العتيبي','الشهري','الغامدي','الحربي','الدوسري','الزهراني',
                           'المطيري','العنزي','الشمري','السبيعي','المالكي','الجهني','الرشيدي',
                           'العمري','الهاجري','اليامي','الأسمري','التميمي','البيشي'];
  cities   text[] := array['Riyadh','Jeddah','Dammam','Makkah','Madinah','Khobar','Abha','Tabuk'];
  weights  numeric[] := array[0.30, 0.22, 0.12, 0.09, 0.08, 0.08, 0.06, 0.05];
  i integer; f integer; l integer; k integer;
  r numeric; acc numeric; v_city text; v_name text;
begin
  for i in 1..80 loop
    f := 1 + floor(random() * 40)::integer;
    l := 1 + floor(random() * 20)::integer;
    v_name := case when random() < 0.35
                   then first_ar[f] || ' ' || last_ar[l]
                   else first_en[f] || ' ' || last_en[l] end;

    r := random(); acc := 0; v_city := cities[8];
    for k in 1..8 loop
      acc := acc + weights[k];
      if r < acc then v_city := cities[k]; exit; end if;
    end loop;

    insert into public.customers (full_name, email, phone, city, created_at)
    values (
      v_name,
      lower(first_en[f]) || '.' || lower(replace(last_en[l], 'Al-', 'al')) || i || '@example.com',
      '+9665' || lpad(floor(random() * 100000000)::bigint::text, 8, '0'),
      v_city,
      now() - (1 + random() * 170) * interval '1 day'
    );
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Orders: ~400 over the last 120 days with a gentle upward trend and
-- Thursday/Friday peaks. Status depends on the order's age; ~6% cancelled.
-- The history trigger is disabled so we can write a realistic timeline with
-- past timestamps ourselves.
-- -----------------------------------------------------------------------------
alter table public.orders disable trigger orders_record_status_on_insert;

do $$
declare
  v_admin   constant uuid := 'a0000000-0000-4000-8000-000000000001';
  v_staff   constant uuid := 'a0000000-0000-4000-8000-000000000002';
  streets   text[] := array['King Fahd Rd','Prince Sultan St','Olaya St','Tahlia St','King Abdulaziz Rd',
                            'Prince Mohammed bin Abdulaziz St','Al Madinah Rd','Corniche Rd'];
  districts text[] := array['Al Olaya','Al Nakheel','Al Rawdah','Al Hamra','Al Shati','Al Malqa','Al Yasmin','Al Safa'];
  notes     text[] := array['Please call before delivery','Gift wrap, please','يرجى التغليف كهدية',
                            'Leave at reception','التوصيل بعد العصر من فضلك'];
  d integer; n integer; j integer;
  v_today   date := (now() at time zone 'Asia/Riyadh')::date;
  v_day     date;
  v_lambda  numeric;
  v_ts      timestamptz;
  v_age     numeric;
  v_r       numeric;
  v_status  public.order_status;
  v_path    public.order_status[];
  v_customer record;
  v_order_id uuid;
  v_item_count integer;
  v_product record;
  v_qty     integer;
  v_sub     numeric(10, 2);
  v_ids     uuid[];
  v_qtys    integer[];
  v_t       timestamptz;
  v_prev    public.order_status;
  idx       integer;
begin
  for d in reverse 119..0 loop
    v_day := v_today - d;
    -- Trend: 0.65x → 1.35x over the period. Thursday (4) and Friday (5) get a 1.55x boost.
    v_lambda := 2.9 * (0.65 + 0.7 * (119 - d) / 119.0)
                    * case when extract(isodow from v_day) in (4, 5) then 1.55 else 1 end;
    n := floor(v_lambda + random())::integer;

    for j in 1..n loop
      -- Shop hours 09:00–23:00 Riyadh time.
      v_ts := (v_day + make_interval(hours => 9 + floor(random() * 14)::integer,
                                     mins => floor(random() * 60)::integer))
              at time zone 'Asia/Riyadh';
      if v_ts > now() - interval '10 minutes' then
        v_ts := now() - (10 + random() * 300) * interval '1 minute';
      end if;
      v_age := extract(epoch from now() - v_ts) / 86400;

      -- Final status and the path that led to it.
      v_r := random();
      if v_r < 0.06 then
        v_path := case when random() < 0.5
                       then array['pending','cancelled']::public.order_status[]
                       else array['pending','processing','cancelled']::public.order_status[] end;
      elsif v_age < 1 then
        v_path := case when random() < 0.7
                       then array['pending']::public.order_status[]
                       else array['pending','processing']::public.order_status[] end;
      elsif v_age < 3 then
        v_path := case when random() < 0.5
                       then array['pending','processing']::public.order_status[]
                       else array['pending','processing','shipped']::public.order_status[] end;
      elsif v_age < 7 then
        v_path := case when random() < 0.7
                       then array['pending','processing','shipped']::public.order_status[]
                       else array['pending','processing','shipped','delivered']::public.order_status[] end;
      else
        v_path := array['pending','processing','shipped','delivered']::public.order_status[];
      end if;
      v_status := v_path[array_length(v_path, 1)];

      -- A customer who already existed when the order was placed.
      select id, city into v_customer
      from public.customers
      where created_at <= v_ts
      order by random()
      limit 1;
      if not found then
        select id, city into v_customer from public.customers order by created_at limit 1;
      end if;

      -- 1–4 distinct active products; cheaper ones sell more often.
      v_item_count := 1 + floor(power(random(), 1.6) * 4)::integer;
      v_sub := 0; v_ids := '{}'; v_qtys := '{}';
      for v_product in
        select id, price from public.products
        where is_active
        order by random() * (1 + price / 400)
        limit v_item_count
      loop
        v_r := random();
        v_qty := case when v_r < 0.78 then 1 when v_r < 0.95 then 2 else 3 end;
        v_ids := v_ids || v_product.id;
        v_qtys := v_qtys || v_qty;
        v_sub := v_sub + v_product.price * v_qty;
      end loop;

      insert into public.orders (
        customer_id, status, subtotal, shipping_fee, total,
        shipping_city, shipping_address, notes, created_at, updated_at
      )
      values (
        v_customer.id, v_status, v_sub,
        case when v_sub > 300 then 0 else 25 end,
        v_sub + case when v_sub > 300 then 0 else 25 end,
        v_customer.city,
        (10 + floor(random() * 890))::integer || ' ' || streets[1 + floor(random() * 8)::integer]
          || ', ' || districts[1 + floor(random() * 8)::integer],
        case when random() < 0.15 then notes[1 + floor(random() * 5)::integer] end,
        v_ts, v_ts
      )
      returning id into v_order_id;

      insert into public.order_items (order_id, product_id, product_name_en, product_name_ar, unit_price, quantity)
      select v_order_id, p.id, p.name_en, p.name_ar, p.price, x.qty
      from unnest(v_ids, v_qtys) as x (product_id, qty)
      join public.products as p on p.id = x.product_id;

      -- Timeline: placed by the storefront, then moved along by the team.
      v_t := v_ts;
      v_prev := null;
      for idx in 1..array_length(v_path, 1) loop
        if idx > 1 then
          v_t := v_t + case v_path[idx]
                         when 'processing' then (2 + random() * 8) * interval '1 hour'
                         when 'shipped'    then (12 + random() * 24) * interval '1 hour'
                         when 'delivered'  then (24 + random() * 48) * interval '1 hour'
                         else (1 + random() * 11) * interval '1 hour'
                       end;
          v_t := least(v_t, now() - interval '1 minute');
        end if;

        insert into public.order_status_history (order_id, from_status, to_status, changed_by, created_at)
        values (
          v_order_id, v_prev, v_path[idx],
          case when idx = 1 then null when random() < 0.6 then v_staff else v_admin end,
          v_t
        );
        v_prev := v_path[idx];
      end loop;
    end loop;
  end loop;
end;
$$;

alter table public.orders enable trigger orders_record_status_on_insert;

-- Set orders.updated_at to the last status change. The updated_at trigger is
-- paused for this statement, otherwise it would overwrite the value with now().
alter table public.orders disable trigger orders_set_updated_at;
update public.orders as o
set updated_at = h.last_at
from (
  select order_id, max(created_at) as last_at
  from public.order_status_history
  group by order_id
) as h
where h.order_id = o.id;
alter table public.orders enable trigger orders_set_updated_at;
