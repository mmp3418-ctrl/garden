import type { FC } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AdminDashboard from './admin/AdminDashboard'
import { AuthProvider } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'
import { ThemeProvider } from './context/ThemeContext'
import HomePage from './pages/HomePage'

/**
 * Safety net for the `*` route: never redirect `/admin...` to the public home.
 * (Some RR versions / trailing-slash edge cases can miss splat-only admin routes.)
 */
const CatchAll: FC = () => {
  const { pathname } = useLocation()
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminDashboard />
  }
  return <Navigate to="/" replace />
}

/**
 * Public website: `/`
 * Admin dashboard / login: `/admin`
 */
const App: FC = () => (
  <ThemeProvider>
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/*" element={<AdminDashboard />} />
            <Route path="/" element={<HomePage />} />
            <Route path="*" element={<CatchAll />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  </ThemeProvider>
)

export default App
