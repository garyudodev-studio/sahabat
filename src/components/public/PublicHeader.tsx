import { Link } from 'react-router-dom'
import { HeartHandshake, ShieldCheck } from 'lucide-react'

interface PublicHeaderProps {
  variant?: 'navy' | 'light'
}

export function PublicHeader({ variant = 'navy' }: PublicHeaderProps) {
  const isNavy = variant === 'navy'

  return (
    <header
      className={
        isNavy
          ? 'bg-[#0B1E38] text-white'
          : 'sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md text-[#0F172A]'
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div
            className={
              isNavy
                ? 'flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition-transform group-hover:scale-105'
                : 'flex h-10 w-10 items-center justify-center rounded-full bg-[#0B1E38] text-white transition-transform group-hover:scale-105'
            }
          >
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">Sahabat Tumbuh</span>
            <span
              className={
                isNavy
                  ? 'block text-[11px] font-medium text-[#93C5FD]'
                  : 'block text-[11px] font-medium text-[#64748B]'
              }
            >
              Edukasi Dokter Anak &amp; Keluarga
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-5">
          <a
            href="/#artikel"
            className={
              isNavy
                ? 'hidden sm:inline-block text-sm font-medium text-white/80 hover:text-white transition-colors'
                : 'hidden sm:inline-block text-sm font-medium text-[#64748B] hover:text-[#0B1E38] transition-colors'
            }
          >
            Artikel
          </a>
          <a
            href="/#faq"
            className={
              isNavy
                ? 'hidden sm:inline-block text-sm font-medium text-white/80 hover:text-white transition-colors'
                : 'hidden sm:inline-block text-sm font-medium text-[#64748B] hover:text-[#0B1E38] transition-colors'
            }
          >
            Tanya Jawab
          </a>
          <Link
            to="/admin"
            className={
              isNavy
                ? 'inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors'
                : 'inline-flex items-center gap-1.5 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-semibold text-[#0B1E38] hover:bg-[#DCE7F7] transition-colors'
            }
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Staff
          </Link>
        </nav>
      </div>
    </header>
  )
}
