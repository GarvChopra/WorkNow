-- WorkNow MVP v1 — Seed Data for Supabase (Clearly labelled demonstration dataset)

insert into public.skills (slug, name_en, name_hi, description_en, description_hi, sort_order) values
  ('carpenter', 'Carpenter', 'बढ़ई', 'Furniture assembly, door repair, wooden fittings', 'फर्नीचर असेंबली, दरवाजा मरम्मत, लकड़ी का काम', 1),
  ('general_helper', 'General Helper', 'सामान्य सहायक', 'Site assistance, cleaning, packing, general labour', 'साइट सहायता, सफाई, पैकिंग और सामान्य कार्य', 2),
  ('painter', 'Painter', 'पेंटर', 'Wall painting, touch-ups, primer and polish work', 'दीवार पेंटिंग, टच-अप, प्राइमर और पॉलिश काम', 3),
  ('plumber', 'Plumber', 'प्लंबर', 'Pipe leaks, tap fitting, bathroom and tank repair', 'पाइप लीकेज, नल फिटिंग, बाथरूम और टैंक मरम्मत', 4),
  ('electrician', 'Electrician', 'इलेक्ट्रीशियन', 'Switchboard repair, fan/light fitting, wiring checks', 'स्विचबोर्ड मरम्मत, पंखा/लाइट फिटिंग, वायरिंग जांच', 5),
  ('loading_unloading', 'Loading and Unloading Worker', 'लोडिंग और अनलोडिंग कामगार', 'Goods loading, truck unloading, warehouse shifting', 'सामान लोडिंग, ट्रक अनलोडिंग, गोदाम शिफ्टिंग', 6)
on conflict (slug) do nothing;

insert into public.locations (city, locality, state, latitude, longitude, is_operational, is_demo_location) values
  ('Delhi', 'Civil Lines', 'Delhi', 28.6814, 77.2226, true, false),
  ('Delhi', 'Kamla Nagar', 'Delhi', 28.6805, 77.2044, true, false),
  ('Delhi', 'Rohini Sector 7', 'Delhi', 28.7041, 77.1180, true, false),
  ('Delhi', 'Laxmi Nagar', 'Delhi', 28.6304, 77.2773, true, false),
  ('Delhi', 'Karol Bagh', 'Delhi', 28.6519, 77.1909, true, false),
  ('Delhi', 'Saket', 'Delhi', 28.5245, 77.2066, true, false),
  ('Patna', 'Kankarbagh', 'Bihar', 25.5941, 85.1583, false, true),
  ('Patna', 'Boring Road', 'Bihar', 25.6155, 85.1187, false, true),
  ('Noida', 'Sector 62', 'Uttar Pradesh', 28.6279, 77.3649, false, true),
  ('Gurugram', 'DLF Phase 3', 'Haryana', 28.4946, 77.0954, false, true),
  ('Jaipur', 'Malviya Nagar', 'Rajasthan', 26.8549, 75.8243, false, true)
on conflict (city, locality) do nothing;
