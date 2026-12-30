export default defineNuxtPlugin((app) => {
  const { restoreSession } = useAuth()
  // Hydrate public pages as guests first. Client-only workspace routes need
  // the stored session synchronously, before their auth middleware runs.
  if (app.payload.serverRendered) {
    app.hook('app:mounted', () => { void restoreSession() })
  } else {
    void restoreSession()
  }
})

