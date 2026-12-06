-- =============================================================================
-- Edukasi Orang Tua & Buah Hati - Supabase PostgreSQL Schema & Storage RLS
-- =============================================================================

-- 1. Profiles table (compatible with existing public.profiles if present)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  role text NOT NULL DEFAULT 'editor',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS full_name text;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Ensure users can read their own profile and staff can view profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can read own profile'
  ) THEN
    CREATE POLICY "Users can read own profile"
      ON public.profiles FOR SELECT
      TO authenticated
      USING (auth.uid() = id);
  END IF;
END $$;

-- 2. Staff authorization helper function
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'editor')
  );
$$;

-- 3. Education Categories
CREATE TABLE IF NOT EXISTS public.education_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  age_group text NOT NULL CHECK (
    age_group IN ('0-6 Bulan', '6-12 Bulan', '1-3 Tahun', '3-5 Tahun', 'Semua Usia')
  ),
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.education_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view education categories" ON public.education_categories;
CREATE POLICY "Public can view education categories"
  ON public.education_categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Staff can insert education categories" ON public.education_categories;
CREATE POLICY "Staff can insert education categories"
  ON public.education_categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff can update education categories" ON public.education_categories;
CREATE POLICY "Staff can update education categories"
  ON public.education_categories FOR UPDATE
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff can delete education categories" ON public.education_categories;
CREATE POLICY "Staff can delete education categories"
  ON public.education_categories FOR DELETE
  TO authenticated
  USING (public.is_staff());

-- 4. Education Articles
CREATE TABLE IF NOT EXISTS public.education_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  summary text NOT NULL,
  content text NOT NULL,
  category_id uuid REFERENCES public.education_categories(id) ON DELETE SET NULL,
  age_group text NOT NULL CHECK (
    age_group IN ('0-6 Bulan', '6-12 Bulan', '1-3 Tahun', '3-5 Tahun', 'Semua Usia')
  ),
  media_type text NOT NULL DEFAULT 'none' CHECK (media_type IN ('none', 'image', 'video')),
  media_url text,
  poster_url text,
  media_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  reading_time_minutes integer NOT NULL DEFAULT 3,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_education_articles_status_published
  ON public.education_articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_education_articles_age_group
  ON public.education_articles (age_group);
CREATE INDEX IF NOT EXISTS idx_education_articles_category_id
  ON public.education_articles (category_id);

ALTER TABLE public.education_articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published articles or staff all" ON public.education_articles;
CREATE POLICY "Public can view published articles or staff all"
  ON public.education_articles FOR SELECT
  TO anon, authenticated
  USING (status = 'published' OR public.is_staff());

DROP POLICY IF EXISTS "Staff can insert articles" ON public.education_articles;
CREATE POLICY "Staff can insert articles"
  ON public.education_articles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff can update articles" ON public.education_articles;
CREATE POLICY "Staff can update articles"
  ON public.education_articles FOR UPDATE
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff can delete articles" ON public.education_articles;
CREATE POLICY "Staff can delete articles"
  ON public.education_articles FOR DELETE
  TO authenticated
  USING (public.is_staff());

-- 5. Parent FAQs
CREATE TABLE IF NOT EXISTS public.parent_faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  answer text NOT NULL,
  category_id uuid REFERENCES public.education_categories(id) ON DELETE SET NULL,
  age_group text NOT NULL CHECK (
    age_group IN ('0-6 Bulan', '6-12 Bulan', '1-3 Tahun', '3-5 Tahun', 'Semua Usia')
  ),
  related_article_id uuid REFERENCES public.education_articles(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_parent_faqs_sort_order
  ON public.parent_faqs (sort_order ASC, created_at DESC);

ALTER TABLE public.parent_faqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published faqs or staff all" ON public.parent_faqs;
CREATE POLICY "Public can view published faqs or staff all"
  ON public.parent_faqs FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_staff());

DROP POLICY IF EXISTS "Staff can insert faqs" ON public.parent_faqs;
CREATE POLICY "Staff can insert faqs"
  ON public.parent_faqs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff can update faqs" ON public.parent_faqs;
CREATE POLICY "Staff can update faqs"
  ON public.parent_faqs FOR UPDATE
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff can delete faqs" ON public.parent_faqs;
CREATE POLICY "Staff can delete faqs"
  ON public.parent_faqs FOR DELETE
  TO authenticated
  USING (public.is_staff());

-- 6. Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_education_articles_updated_at ON public.education_articles;
CREATE TRIGGER trg_education_articles_updated_at
  BEFORE UPDATE ON public.education_articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_parent_faqs_updated_at ON public.parent_faqs;
CREATE TRIGGER trg_parent_faqs_updated_at
  BEFORE UPDATE ON public.parent_faqs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Storage Bucket: parent-education-media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'parent-education-media',
  'parent-education-media',
  true,
  52428800,
  ARRAY['image/webp', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read access for parent-education-media" ON storage.objects;
CREATE POLICY "Public read access for parent-education-media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'parent-education-media');

DROP POLICY IF EXISTS "Staff upload access for parent-education-media" ON storage.objects;
CREATE POLICY "Staff upload access for parent-education-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'parent-education-media' AND public.is_staff());

DROP POLICY IF EXISTS "Staff update access for parent-education-media" ON storage.objects;
CREATE POLICY "Staff update access for parent-education-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'parent-education-media' AND public.is_staff())
  WITH CHECK (bucket_id = 'parent-education-media' AND public.is_staff());

DROP POLICY IF EXISTS "Staff delete access for parent-education-media" ON storage.objects;
CREATE POLICY "Staff delete access for parent-education-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'parent-education-media' AND public.is_staff());

-- 8. Seed initial categories, articles, and FAQs (idempotent)
INSERT INTO public.education_categories (name, slug, age_group, description, sort_order)
VALUES
  ('ASI & Menyusui', 'asi-dan-menyusui', '0-6 Bulan', 'Panduan pelekatan, jadwal menyusu, serta pemantauan kecukupan ASI di bulan-bulan pertama.', 1),
  ('MPASI & Gizi', 'mpasi-dan-gizi', '6-12 Bulan', 'Pengenalan makanan pendamping ASI bertahap dengan tekstur dan nutrisi seimbang.', 2),
  ('Tumbuh Kembang & Stimulasi', 'tumbuh-kembang-stimulasi', '1-3 Tahun', 'Tahapan motorik, bahasa, dan aktivitas bermain bermakna bersama orang tua.', 3),
  ('Imunisasi & Kesehatan', 'imunisasi-dan-kesehatan', 'Semua Usia', 'Jadwal imunisasi dasar, penanganan demam di rumah, dan tanda bahaya yang perlu diwaspadai.', 4),
  ('Kemandirian & Emosi', 'kemandirian-dan-emosi', '3-5 Tahun', 'Mendampingi anak prasekolah mengenali emosi, toilet training, dan kesiapan sosial.', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.education_articles (
  title, slug, summary, content, category_id, age_group, media_type, reading_time_minutes, is_featured, status, published_at
)
SELECT
  'Memahami Tanda Lapar Bayi Baru Lahir Sebelum Menangis',
  'tanda-lapar-bayi-baru-lahir',
  'Menangis adalah tanda lapar yang sudah terlambat. Mengenali sinyal halus sejak awal membantu proses menyusui lebih tenang dan nyaman.',
  '<h2>Mengapa Sinyal Awal Penting?</h2><p>Pada minggu-minggu pertama kehidupan, bayi berkomunikasi melalui gerakan tubuh yang halus. Menyusui saat bayi menunjukkan tanda lapar awal membuat pelekatan lebih mudah karena bayi belum terlalu lelah atau panik.</p><h3>Tanda Lapar Awal (Early Cues)</h3><ul><li>Bayi mulai menggerakkan kepala ke kanan dan kiri (<em>rooting reflex</em>).</li><li>Membuka mulut, menjulurkan lidah, atau mengecap-ngecap bibir.</li><li>Memasukkan jari atau kepalan tangan ke dalam mulut.</li></ul><h3>Tanda Lapar Lanjut</h3><p>Gerakan tubuh makin aktif, napas memburu, hingga akhirnya menangis kencang. Jika bayi sudah terlanjur menangis, tenangkan dulu dengan dekapan kulit ke kulit (<em>skin-to-skin</em>) sebelum mencoba menyusui.</p><blockquote>Menyusui mengikuti kemauan bayi (<em>on demand</em>) umumnya terjadi 8–12 kali dalam 24 jam pada bayi baru lahir.</blockquote>',
  c.id,
  '0-6 Bulan',
  'none',
  4,
  true,
  'published',
  now() - interval '3 days'
FROM public.education_categories c
WHERE c.slug = 'asi-dan-menyusui'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.education_articles (
  title, slug, summary, content, category_id, age_group, media_type, reading_time_minutes, is_featured, status, published_at
)
SELECT
  'Panduan Tekstur MPASI Bertahap: Dari Puree ke Makanan Keluarga',
  'panduan-tekstur-mpasi-bertahap',
  'Menyesuaikan kekentalan dan tekstur MPASI sesuai usia membantu melatih keterampilan mengunyah dan mencegah gerakan tutup mulut (GTM).',
  '<h2>Mengapa Tekstur Harus Naik Bertahap?</h2><p>Mulai usia 6 bulan, ASI saja tidak lagi mencukupi kebutuhan energi dan zat besi bayi. Selain komposisi gizi, kenaikan tekstur sangat penting untuk menstimulasi otot rahang dan kesiapan bicara.</p><ul><li><strong>Usia 6–8 bulan:</strong> Bubur kental (<em>puree</em>) yang tidak langsung tumpah saat sendok dimiringkan, lalu bertahap dilumatkan kasar.</li><li><strong>Usia 9–11 bulan:</strong> Makanan cincang halus hingga cincang kasar, serta <em>finger food</em> lunak yang mudah digenggam.</li><li><strong>Usia 12 bulan ke atas:</strong> Makanan keluarga dengan potongan kecil yang aman dan rasa yang lembut.</li></ul><h3>Tips Mengatasi Penolakan Tekstur Baru</h3><p>Perkenalkan tekstur baru di pagi atau siang hari saat anak sedang bugar. Hindari memaksa; tawarkan kembali secara konsisten dalam suasana makan yang hangat tanpa distraksi layar.</p>',
  c.id,
  '6-12 Bulan',
  'none',
  5,
  false,
  'published',
  now() - interval '2 days'
FROM public.education_categories c
WHERE c.slug = 'mpasi-dan-gizi'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.education_articles (
  title, slug, summary, content, category_id, age_group, media_type, reading_time_minutes, is_featured, status, published_at
)
SELECT
  'Menangani Demam Anak di Rumah: Kapan Cukup Observasi, Kapan ke Dokter?',
  'menangani-demam-anak-di-rumah',
  'Demam bukan penyakit, melainkan respons alami tubuh melawan infeksi. Pelajari langkah pertolongan pertama dan tanda bahaya yang perlu segera diperiksakan.',
  '<h2>Pahami Fungsi Demam</h2><p>Suhu tubuh anak dikatakan demam bila pengukuran termometer mencapai <strong>38°C atau lebih</strong>. Fokus utama orang tua bukanlah semata menurunkan angka di termometer, melainkan menjaga kenyamanan dan kecukupan cairan anak.</p><h3>Langkah Nyaman di Rumah</h3><ul><li>Pastikan anak cukup minum (ASI, air putih, atau kuah hangat) untuk mencegah dehidrasi.</li><li>Kenakan pakaian tipis berbahan katun yang menyerap keringat; hindari selimut tebal.</li><li>Kompres hangat di area lipatan (ketiak/selangkangan) bila anak merasa tidak nyaman.</li></ul><h3>Segera ke Dokter Bila:</h3><ul><li>Bayi berusia di bawah 3 bulan mengalami demam ≥ 38°C.</li><li>Anak tampak lemas berlebihan, sulit dibangunkan, atau menangis terus-menerus.</li><li>Disertai kejang, sesak napas, ruam yang tidak memudar saat ditekan, atau tanda dehidrasi (jarang pipis, bibir kering).</li></ul>',
  c.id,
  'Semua Usia',
  'none',
  4,
  false,
  'published',
  now() - interval '1 day'
FROM public.education_categories c
WHERE c.slug = 'imunisasi-dan-kesehatan'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.parent_faqs (
  question, answer, category_id, age_group, related_article_id, sort_order, is_published
)
SELECT
  'Bagaimana cara mengetahui bayi mendapat cukup ASI di minggu pertama?',
  'Perhatikan frekuensi buang air kecil dan perubahan berat badan. Setelah hari ke-5, bayi umumnya membasahi minimal 6 popok per hari dengan urine berwarna jernih atau kuning pucat, tampak puas setelah menyusu, dan berat badannya mulai naik kembali setelah minggu kedua.',
  c.id,
  '0-6 Bulan',
  a.id,
  1,
  true
FROM public.education_categories c
LEFT JOIN public.education_articles a ON a.slug = 'tanda-lapar-bayi-baru-lahir'
WHERE c.slug = 'asi-dan-menyusui'
  AND NOT EXISTS (
    SELECT 1 FROM public.parent_faqs WHERE question = 'Bagaimana cara mengetahui bayi mendapat cukup ASI di minggu pertama?'
  );

INSERT INTO public.parent_faqs (
  question, answer, category_id, age_group, related_article_id, sort_order, is_published
)
SELECT
  'Apakah MPASI pertama harus selalu buah atau bubur tepung tunggal?',
  'Tidak harus menu tunggal. Ikatan Dokter Anak Indonesia (IDAI) menganjurkan MPASI menu lengkap sejak awal usia 6 bulan yang mengandung karbohidrat, protein hewani, lemak tambahan, serta sedikit sayur atau buah untuk memenuhi kebutuhan zat besi dan energi.',
  c.id,
  '6-12 Bulan',
  a.id,
  2,
  true
FROM public.education_categories c
LEFT JOIN public.education_articles a ON a.slug = 'panduan-tekstur-mpasi-bertahap'
WHERE c.slug = 'mpasi-dan-gizi'
  AND NOT EXISTS (
    SELECT 1 FROM public.parent_faqs WHERE question = 'Apakah MPASI pertama harus selalu buah atau bubur tepung tunggal?'
  );

INSERT INTO public.parent_faqs (
  question, answer, category_id, age_group, related_article_id, sort_order, is_published
)
SELECT
  'Bolehkah mengompres anak demam dengan air dingin atau alkohol?',
  'Tidak disarankan. Kompres air dingin justru membuat pembuluh darah menyempit dan anak menggigil, sedangkan alkohol dapat terserap melalui kulit dan mengiritasi. Gunakan kompres air hangat suam-suam kuku dan berikan cairan yang cukup.',
  c.id,
  'Semua Usia',
  a.id,
  3,
  true
FROM public.education_categories c
LEFT JOIN public.education_articles a ON a.slug = 'menangani-demam-anak-di-rumah'
WHERE c.slug = 'imunisasi-dan-kesehatan'
  AND NOT EXISTS (
    SELECT 1 FROM public.parent_faqs WHERE question = 'Bolehkah mengompres anak demam dengan air dingin atau alkohol?'
  );
