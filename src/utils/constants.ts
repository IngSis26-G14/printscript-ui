// Vite supplies public application configuration. Test credentials stay in Cypress.
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000"
export const BACKEND_URL = process.env.BACKEND_URL || "/api"
