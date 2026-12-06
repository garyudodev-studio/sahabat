import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  FolderTree,
  HeartHandshake,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/admin', label: 'Beranda', fullLabel: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/articles', label: 'Artikel', fullLabel: 'Artikel Edukasi', icon: FileText, end: false },
  { to: '/admin/faqs', label: 'FAQ', fullLabel: 'FAQ Orang Tua', icon: HelpCircle, end: false },
  { to: '/admin/categories', label: 'Topik', fullLabel: 'Topik & Kategori', icon: FolderTree, end: false },
  { to: '/admin/media', label: 'Media', fullLabel: 'Media Library', icon: ImageIcon, end: false },
]

function SidebarLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-[#0B1E38] text-white shadow-xs'
                  : 'text-[#64748B] hover:bg-[#EAF1FA] hover:text-[#0B1E38]',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.fullLabel}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

export function AdminLayout() {
  const { user, profile, sessionExpiringSoon, signOut } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  const initials = (profile?.full_name || user?.email || 'ST')
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E2E8F0] lg:bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E2E8F0] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1E38] text-white">
            <HeartHandshake className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold text-[#0B1E38]">Sahabat Tumbuh</span>
            <span className="block text-[11px] font-medium text-[#64748B]">Panel Pengelola</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <SidebarLinks />
        </div>

        <div className="border-t border-[#E2E8F0] p-4 space-y-3">
          <div className="rounded-2xl bg-[#EAF1FA]/70 p-3.5">
            <p className="text-xs font-bold text-[#0B1E38] truncate">
              {profile?.full_name || user?.email || 'Staff'}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B] truncate">{user?.email}</span>
              <Badge variant="dark" className="text-[10px] uppercase">
                {profile?.role}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="flex-1" asChild>
              <Link to="/" target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                Lihat Situs
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void handleLogout()}
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar matching mobile reference */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden" aria-label="Buka menu">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="bg-white">
                <SheetHeader>
                  <SheetTitle>Menu Pengelola</SheetTitle>
                </SheetHeader>
                <div className="flex-1">
                  <SidebarLinks onNavigate={() => setMobileOpen(false)} />
                </div>
                <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link to="/">Lihat Halaman Publik</Link>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full"
                    onClick={() => void handleLogout()}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-[#0B1E38] lg:hidden">Sahabat Tumbuh</span>
              <span className="hidden lg:inline text-sm font-semibold text-[#0B1E38]">
                Panel Pengelolaan Edukasi Keluarga
              </span>
              <Badge className="text-[10px] uppercase">{profile?.role ?? 'staff'}</Badge>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" className="hidden sm:inline-flex" asChild>
              <Link to="/">
                <ExternalLink className="h-3.5 w-3.5" />
                Halaman Orang Tua
              </Link>
            </Button>
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1E38] text-xs font-bold text-white lg:hidden"
              title={profile?.full_name || user?.email || 'Staff'}
            >
              {initials}
            </div>
          </div>
        </header>

        {sessionExpiringSoon && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Sesi login Anda akan segera berakhir. Simpan pekerjaan Anda atau login ulang bila
              diperlukan.
            </span>
          </div>
        )}

        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile 5-Tab Bottom Navigation matching reference */}
      <nav
        aria-label="Navigasi Admin Mobile"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors',
                    isActive ? 'text-[#0B1E38]' : 'text-[#94A3B8] hover:text-[#475569]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-7 w-11 items-center justify-center rounded-full transition-colors',
                        isActive ? 'bg-[#EAF1FA] text-[#0B1E38]' : 'bg-transparent',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
