import type { FC } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminDashboard from './admin/AdminDashboard'
import { AuthProvider } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'
import { ThemeProvider } from './context/ThemeContext'
import HomePage from './pages/HomePage'

/**
 * Public site: `/`
 * Admin dashboard / login: `/admin` and `/admin/*` (matched before the catch-all)
 * Unknown paths fall back to the public home — never steal `/admin`.
 */
const App: FC = () => (
  <ThemeProvider>
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            {/* splat form also covers `/admin` itself in React Router v6 */}
            <Route path="/admin/*" element={<AdminDashboard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  </ThemeProvider>
)

export default App
