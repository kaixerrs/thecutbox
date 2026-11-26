-- The Cutbox: Data Awal (3 Cabang, 6 Kapster, 5 Layanan Cukur)
-- Jalankan setelah supabase/schema.sql selesai dijalankan.

insert into public.branches (id, code, name, address, phone, printer_mode, printer_width, receipt_footer)
values
  ('11111111-1111-4111-8111-111111111101', 'A', 'The Cutbox Kemang', 'Jl. Kemang Raya No. 42, Jakarta Selatan', '0812-1000-0001', 'preview', '58mm', 'Wajib ambil tiket sebelum cukur. Terima kasih!'),
  ('11111111-1111-4111-8111-111111111102', 'B', 'The Cutbox Tebet', 'Jl. Tebet Barat Dalam No. 18, Jakarta Selatan', '0812-1000-0002', 'preview', '58mm', 'Wajib ambil tiket sebelum cukur. Terima kasih!'),
  ('11111111-1111-4111-8111-111111111103', 'C', 'The Cutbox Bintaro', 'Ruko Emerald Blok A3, Bintaro Sektor 9', '0812-1000-0003', 'preview', '58mm', 'Wajib ambil tiket sebelum cukur. Terima kasih!')
on conflict (id) do nothing;

insert into public.barbers (id, branch_id, name, pin_code, is_active)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Rizky Pratama', '1111', true),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'Dimas Saputra', '2222', true),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', 'Fajar Nugroho', '3333', true),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', 'Bagas Wijaya', '4444', true),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111103', 'Ilham Maulana', '5555', true),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111103', 'Arif Hidayat', '6666', true)
on conflict (id) do nothing;

insert into public.services (id, name, default_price, duration_minutes, sort_order, is_active)
values
  ('33333333-3333-4333-8333-333333333301', 'Cukur Dewasa', 50000, 35, 1, true),
  ('33333333-3333-4333-8333-333333333302', 'Cukur Anak', 40000, 25, 2, true),
  ('33333333-3333-4333-8333-333333333303', 'Cukur + Cuci + Pijat', 70000, 45, 3, true),
  ('33333333-3333-4333-8333-333333333304', 'Rapikan Jenggot', 25000, 15, 4, true),
  ('33333333-3333-4333-8333-333333333305', 'Line Up / Hair Tattoo', 35000, 20, 5, true)
on conflict (id) do nothing;
