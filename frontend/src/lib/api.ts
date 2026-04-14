import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

/**
 * Shared Axios instance for all API calls.
 *
 * Key settings:
 *  - baseURL       → reads from VITE_API_URL (falls back to local FastAPI port)
 *  - withCredentials → sends the HttpOnly session cookie on every request
 *                      automatically; the frontend never reads the cookie directly
 *  - Content-Type  → JSON by default; override per-request when needed (e.g. FormData)
 */
export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // required for HttpOnly cookie auth
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Injected reset callback — avoids a circular import between api.ts ↔ useAuthStore.ts.
 *
 * useAuthStore calls `registerAuthReset(store.reset)` once on creation.
 * The 401 interceptor then calls it to wipe client-side auth state before
 * redirecting, so no stale user data lingers in the Zustand store.
 */
let _resetAuthStore: (() => void) | null = null

export function registerAuthReset(fn: () => void) {
  _resetAuthStore = fn
}

// ── Response interceptor ────────────────────────────────────────────────────
api.interceptors.response.use(
  // 2xx — pass through unchanged
  (response) => response,

  // Non-2xx — handle 401 globally
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      // Clear Zustand auth state so the UI reflects the signed-out condition
      _resetAuthStore?.()

      // Only redirect if we are not already on an auth page to avoid loops
      const publicPaths = ['/login', '/signup', '/']
      const isPublic = publicPaths.includes(window.location.pathname)
      if (!isPublic) {
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  },
)
