Buatkan aplikasi web lengkap berbasis **Vite + React + TypeScript** dengan backend **Supabase** untuk **Landing Page Edukasi Orang Tua & Buah Hati** (artikel edukasi dan FAQ/pertanyaan yang sering ditanyakan orang tua) lengkap dengan **Admin CMS Dashboard** untuk mengelola seluruh konten dan media.

### 1. Stack, UI Library & Anti-AI Slop Design System
- **Frontend:** Vite, React 18+, TypeScript (strict mode), React Router DOM v6+, Tailwind CSS, **shadcn/ui** (gunakan komponen resmi seperti `Button`, `Card`, `Input`, `Textarea`, `Badge`, `Dialog`, `Sheet`, `Accordion`, `Select`, `Tabs`, `Table`, `AlertDialog`, `Skeleton`, `Toast`/`Sonner`), dan Lucide React.
- **Aturan Desain Anti-AI Slop (Wajib Diterapkan):**
  - **Hindari estetika template generik:** Dilarang menggunakan gradasi ungu/biru neon standar AI, dilarang membuat kartu-kartu seragam yang membosankan, dan hindari teks klise seperti *"Temukan solusi terbaik untuk..."* atau *"Platform terpercaya masa kini"*.
  - **Arah Visual Editorial & Ramah Keluarga:** Gunakan palet warna hangat dan organik (misalnya latar belakang *warm off-white / cream* `#FAF8F5`, permukaan kartu bersih `#FFFFFF`, aksen *sage green* atau *terracotta* lembut yang kontras dan aksesibel WCAG AA, serta teks *charcoal* hangat `#1F2933`).
  - **Tipografi & Hierarki Jelas:** Kombinasikan font editorial yang hangat untuk judul (misal `Plus Jakarta Sans` atau `Lora`/`Fraunces`) dengan font yang sangat mudah dibaca untuk isi artikel panjang (`Inter` atau `Plus Jakarta Sans` dengan *line-height* nyaman `1.7`).
  - **Layout Asimetris & Terkurasi:** Pada Landing Page, tampilkan *Featured Editorial Article* berukuran besar berdampingan dengan artikel pilihan lainnya (bukan sekadar grid 3 kolom datar), gunakan *micro-interactions* halus, serta pastikan *whitespace* lega dan responsif sempurna di mobile maupun desktop.

### 2. Keamanan Route / Middleware & Proteksi Backend
Karena ini menggunakan Vite SPA + Supabase, implementasikan lapisan keamanan berlapis (Client Route Guard + Supabase RLS + Session Validation):
- **Auth & Role Guard (`src/components/auth/ProtectedRoute.tsx` & `GuestOnlyRoute.tsx`):**
  - Buat komponen *route middleware* di React Router untuk membungkus seluruh rute `/admin/*`.
  - Validasi sesi aktif via `supabase.auth.getSession()` dan dengarkan perubahan auth secara real-time via `supabase.auth.onAuthStateChange`.
  - Cek otorisasi role dari tabel `profiles` (`role === 'admin' || role === 'editor'`). Jika belum login atau role tidak sesuai, langsung redirect ke `/admin/login` (atau tampilkan halaman `403 Unauthorized`) dan bersihkan state sensitif.
- **Session & Request Security (`src/lib/security.ts`):**
  - Terapkan auto-logout / peringatan sesi kedaluwarsa, sanitasi input HTML/Markdown pada konten artikel sebelum dirender di halaman publik (menggunakan `DOMPurify` untuk mencegah XSS), serta validasi ketat MIME type dan ukuran file di sisi klien sebelum upload.
- **Database & Storage RLS (Pertahanan Utama):**
  - Lindungi seluruh tabel (`education_articles`, `parent_faqs`, `education_categories`, `profiles`) dan Supabase Storage Bucket dengan kebijakan **Row Level Security (RLS)** ketat menggunakan helper function `public.is_staff()` di PostgreSQL agar operasi `INSERT`, `UPDATE`, dan `DELETE` tidak bisa ditembus lewat API langsung meskipun seseorang melewati UI.

### 3. Kompresi & Konversi Media (Image ke WebP & Video)
Implementasikan modul utilitas pemrosesan media di sisi klien (`src/utils/mediaCompressor.ts`) sebelum upload ke Supabase Storage:
- **Gambar (Image -> WebP):**
  - Konversi otomatis semua gambar (`JPG`, `PNG`, `JPEG`, `WEBP`) ke format **`.webp`** menggunakan HTML5 Canvas / `OffscreenCanvas` di browser.
  - Resize proporsional jika melebihi lebar maksimum (`1600px` untuk banner/artikel utama, `800px` untuk thumbnail/poster).
  - Kompresi kualitas (`0.8` / `80%`) dan tampilkan perbandingan ukuran asli vs hasil `.webp` (misal: `2.4 MB -> 185 KB (-92%)`) di UI Admin sebelum maupun sesudah upload.
  - Simpan ke Supabase Storage dengan ekstensi `.webp` (`image/webp`) sehingga semua gambar yang tampil di Landing Page otomatis berformat `.webp`.
- **Video:**
  - Validasi MIME type (`video/mp4`, `video/webm`), ukuran file maksimal (misal 50 MB), dan baca metadata durasi video.
  - Wajibkan/sediakan upload thumbnail video yang juga otomatis dikonversi ke **`.webp`** (`poster_url`) agar video di Landing Page menggunakan `preload="metadata"` dan ringan saat dimuat.

### 4. Skema Database Supabase (PostgreSQL) & Storage
Sertakan script SQL lengkap (`supabase/schema.sql`) mencakup:
1. **`profiles`:** `id` (FK ke `auth.users`), `email`, `full_name`, `role` (`'admin' | 'editor'`), `created_at`.
2. **`education_categories`:** `id`, `name`, `slug`, `age_group` (`0-6 Bulan`, `6-12 Bulan`, `1-3 Tahun`, `3-5 Tahun`, `Semua Usia`), `description`, `sort_order`, `created_at`.
3. **`education_articles`:** `id`, `title`, `slug`, `summary`, `content`, `category_id` (FK), `age_group`, `media_type` (`'none' | 'image' | 'video'`), `media_url`, `poster_url`, `media_metadata` (JSONB), `reading_time_minutes` (int), `is_featured` (boolean), `status` (`'draft' | 'published'`), `published_at`, `created_at`, `updated_at`.
4. **`parent_faqs`:** `id`, `question`, `answer`, `category_id` (FK), `age_group`, `related_article_id` (FK opsional), `sort_order`, `is_published` (boolean), `created_at`, `updated_at`.
5. **Storage Bucket (`parent-education-media`):**
   - Publik untuk `SELECT` (agar aset cepat diakses pasien/orang tua), dan dibatasi hanya untuk `public.is_staff()` untuk `INSERT`, `UPDATE`, dan `DELETE`.
   - Struktur folder rapi: `articles/webp/`, `articles/videos/`, dan `posters/webp/`.

### 5. Halaman & Fitur Lengkap
- **Landing Page Pasien / Orang Tua (`/` & `/artikel/:slug`):**
  - Header navigasi bersih dengan pencarian instan (artikel & pertanyaan orang tua).
  - Hero editorial hangat + filter cepat berdasarkan **Usia Si Buah Hati** dan **Topik Edukasi**.
  - Sorotan artikel utama (*Featured Article*) + daftar artikel edukasi dengan gambar `.webp` teroptimasi dan estimasi waktu baca.
  - Section **Pertanyaan yang Sering Ditanyakan Orang Tua (FAQ)** menggunakan `Accordion` dari shadcn/ui, dilengkapi filter kategori/usia dan tautan ke artikel terkait.
  - Halaman detail artikel (`/artikel/:slug`) dengan konten yang sudah disanitasi (`DOMPurify`), media `.webp`/video player, serta rekomendasi bacaan berikutnya.
- **Admin CMS (`/admin/login`, `/admin`, `/admin/articles`, `/admin/faqs`, `/admin/categories`, `/admin/media`):**
  - Halaman login staff dengan validasi form & penanganan error yang jelas.
  - Sidebar navigasi berbasis komponen shadcn/ui dengan ringkasan statistik konten & media.
  - CRUD Artikel lengkap dengan upload gambar (auto-convert `.webp`) atau video + poster `.webp`.
  - CRUD Pertanyaan Orang Tua (FAQ) dengan pengaturan urutan tampil (`sort_order`) dan toggle status tayang.
  - Media Library untuk memantau file di Supabase Storage bucket, menyalin URL `.webp`/video, dan menghapus file yang tidak terpakai.

### 6. Output yang Diharapkan
- Instruksi instalasi dependensi & komponen `shadcn/ui` yang diperlukan.
- Script SQL lengkap (`supabase/schema.sql`) termasuk fungsi `is_staff()` dan seluruh kebijakan RLS Database & Storage.
- Kode lengkap dan terstruktur rapi di folder `src/` (komponen shadcn/ui, route guard middleware, utilitas kompresi WebP, sanitasi HTML, hooks Supabase, halaman publik, dan halaman Admin CMS).