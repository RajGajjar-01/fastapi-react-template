import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router'
import { ThemeProvider } from '@/components/theme-provider'
import {
  useAuthStore,
  selectIsAuthenticated,
  selectIsChecking,
  selectCheckAuth,
} from '@/stores/useAuthStore'

// Pages (stubs — replace in Step 2)
import LandingPage from '@/pages/Landing'
import LoginPage from '@/pages/Login'
import SignupPage from '@/pages/Signup'
import DashboardPage from '@/pages/Dashboard'
import ProfilePage from '@/pages/Profile'

/**
 * ProtectedRoute
 *
 * Reads auth state reactively from the Zustand store.
 * checkAuth() is called once at App mount — NOT here — so navigating
 * between protected routes never fires duplicate /users/me requests.
 *
 * Auth flow:
 *  - Cookie is HttpOnly — the frontend never reads or stores the raw token.
 *  - Axios sends it automatically via `withCredentials: true`.
 *  - On 401, the Axios interceptor resets the store; this component then
 *    redirects to /login reactively via the Zustand subscription.
 */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const isChecking = useAuthStore(selectIsChecking)

  // Still loading — render nothing to prevent flash of protected content
  if (isChecking) return null

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function App() {
  const checkAuth = useAuthStore(selectCheckAuth)

  // Single auth check on app boot — shared across all ProtectedRoutes
  // via the Zustand store. Re-running on checkAuth identity change is safe
  // because Zustand action references are stable across renders.
  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return (
    <ThemeProvider defaultTheme="system" storageKey="app-theme">
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Protected routes — session cookie verified once at App mount */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Catch-all → landing */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  )
}
