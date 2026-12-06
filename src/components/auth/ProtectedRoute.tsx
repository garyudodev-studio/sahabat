import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export function ProtectedRoute() {
  const { session, profile, isStaff, loading, signOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[#52606D]">
          <div className="h-8 w-8 rounded-full border-2 border-[#4A6B5D] border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Memverifikasi sesi staff...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-[#E6E0D6] rounded-2xl p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-[#FBF0EC] text-[#C96A4B] flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold text-[#1F2933] mb-2">403 — Akses Ditolak</h1>
          <p className="text-sm text-[#52606D] mb-6">
            Akun Anda ({session.user.email}) memiliki role{' '}
            <span className="font-semibold text-[#1F2933]">{profile?.role ?? 'tidak terdaftar'}</span>{' '}
            dan tidak diizinkan mengakses halaman Panel Staff.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 rounded-lg bg-[#4A6B5D] text-white text-sm font-medium hover:bg-[#385347] transition-colors cursor-pointer"
            >
              Keluar &amp; Ganti Akun
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <Outlet />
}
