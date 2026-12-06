import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export function GuestOnlyRoute() {
  const { session, isStaff, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#4A6B5D] border-t-transparent animate-spin" />
      </div>
    )
  }

  if (session && isStaff) {
    return <Navigate to="/admin" replace />
  }

  return <Outlet />
}
