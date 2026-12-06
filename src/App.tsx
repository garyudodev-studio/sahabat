import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { GuestOnlyRoute } from '@/components/auth/GuestOnlyRoute'
import { LandingPage } from '@/pages/public/LandingPage'
import { ArticleDetailPage } from '@/pages/public/ArticleDetailPage'
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminArticlesPage } from '@/pages/admin/AdminArticlesPage'
import { AdminFaqsPage } from '@/pages/admin/AdminFaqsPage'
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage'
import { AdminMediaPage } from '@/pages/admin/AdminMediaPage'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Patient / Parent Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/artikel/:slug" element={<ArticleDetailPage />} />

          {/* Guest-only Admin Login */}
          <Route element={<GuestOnlyRoute />}>
            <Route path="/admin/login" element={<AdminLoginPage />} />
          </Route>

          {/* Protected Staff CMS Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="articles" element={<AdminArticlesPage />} />
              <Route path="faqs" element={<AdminFaqsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="media" element={<AdminMediaPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
    </AuthProvider>
  )
}

export default App
