import { create } from 'zustand'
import { api, registerAuthReset } from '@/lib/api'

// ── Types ────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string
  email: string
  role?: string
}

interface AuthState {
  /** Authenticated user data — null when signed out or not yet checked */
  user: AuthUser | null
  /** True once checkAuth has confirmed a valid session with the backend */
  isAuthenticated: boolean
  /**
   * True while checkAuth is in flight.
   * ProtectedRoute renders nothing during this window to avoid a flash
   * of protected content before the redirect fires.
   */
  isChecking: boolean
}

interface AuthActions {
  /**
   * Calls GET /users/me on the backend.
   * The HttpOnly session cookie is sent automatically by the browser via
   * the Axios instance's `withCredentials: true` setting — the frontend
   * never reads or stores the raw token.
   *
   * Sets isAuthenticated + user on success; clears state on 401.
   */
  checkAuth: () => Promise<void>
  /**
   * Calls POST /auth/logout on the backend, which instructs the server to
   * clear the HttpOnly cookie.  Clears client-side state regardless of the
   * response so the UI is always consistent.
   */
  logout: () => Promise<void>
  /** Internal — resets all auth state to the signed-out baseline. */
  reset: () => void
}

type AuthStore = AuthState & AuthActions

// ── Initial state ────────────────────────────────────────────────────────────

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isChecking: true, // start as true so ProtectedRoute waits for first check
}

// ── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthStore>((set) => {
  const store: AuthStore = {
    ...initialState,

    checkAuth: async () => {
      set({ isChecking: true })
      try {
        const { data } = await api.get<AuthUser>('/users/me')
        set({ user: data, isAuthenticated: true, isChecking: false })
      } catch {
        // 401 or network error — treat as unauthenticated
        set({ user: null, isAuthenticated: false, isChecking: false })
      }
    },

    logout: async () => {
      try {
        await api.post('/auth/logout')
      } finally {
        // Always clear client state even if the server call fails
        set({ user: null, isAuthenticated: false, isChecking: false })
      }
    },

    reset: () => {
      set({ user: null, isAuthenticated: false, isChecking: false })
    },
  }

  // Register the reset callback with the Axios interceptor so that a 401
  // on any request automatically wipes client-side auth state without
  // creating a circular import between api.ts and this store.
  registerAuthReset(store.reset)

  return store
})

// ── Selectors (use these in components to avoid unnecessary re-renders) ───────

export const selectUser = (s: AuthStore) => s.user
export const selectIsAuthenticated = (s: AuthStore) => s.isAuthenticated
export const selectIsChecking = (s: AuthStore) => s.isChecking
export const selectCheckAuth = (s: AuthStore) => s.checkAuth
export const selectLogout = (s: AuthStore) => s.logout
