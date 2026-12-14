// Vite replaces the exact text `process.env.X` at build time (see `define` in vite.config.ts).
// Do not use optional chaining (`process?.env?.X`): it is not replaced, and the browser crashes
// with "process is not defined" (blank page). Cypress runs in Node and reads the real process.env.
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000"
export const BACKEND_URL = process.env.BACKEND_URL || "/api"
export const AUTH0_USERNAME = process.env.AUTH0_USERNAME || ""
export const AUTH0_PASSWORD = process.env.AUTH0_PASSWORD || ""
