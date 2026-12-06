import { HeartHandshake } from 'lucide-react'
import { Link } from 'react-router-dom'

export function PublicFooter() {
  return (
    <footer className="mt-20 border-t border-[#E2E8F0] bg-white pb-24 md:pb-10">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1E38] text-white">
                <HeartHandshake className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold text-[#0B1E38]">Sahabat Tumbuh</span>
            </div>
            <p className="text-sm leading-relaxed text-[#64748B]">
              Panduan kesehatan dan tumbuh kembang anak yang ringkas, akurat, dan ramah bagi
              orang tua di setiap tahap usia buah hati.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Navigasi Cepat
            </p>
            <ul className="space-y-2 text-sm text-[#0F172A]">
              <li>
                <a href="/#artikel" className="hover:text-[#0B1E38] font-medium transition-colors">
                  Artikel Edukasi Orang Tua
                </a>
              </li>
              <li>
                <a href="/#faq" className="hover:text-[#0B1E38] font-medium transition-colors">
                  Pertanyaan yang Sering Ditanyakan
                </a>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#0B1E38] font-medium transition-colors">
                  Masuk Portal Dokter &amp; Staff
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-3xl bg-[#EAF1FA] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B1E38] mb-1.5">
              Catatan Medis
            </p>
            <p className="text-xs leading-relaxed text-[#334155]">
              Informasi di portal ini bersifat edukatif dan tidak menggantikan pemeriksaan langsung
              oleh dokter anak. Segera kunjungi fasilitas kesehatan bila anak menunjukkan tanda
              bahaya.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-[#E2E8F0] pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>&copy; {new Date().getFullYear()} Sahabat Tumbuh — Edukasi Orang Tua &amp; Buah Hati</span>
          <span>Disusun untuk kemudahan akses di mobile maupun desktop</span>
        </div>
      </div>
    </footer>
  )
}
