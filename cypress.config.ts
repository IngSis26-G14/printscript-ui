import { defineConfig } from "cypress";
import dotenv from "dotenv";

dotenv.config({ path: ".env.cypress.local" });

export default defineConfig({
  video: false,
  screenshotOnRunFailure: false,
  e2e: {
    baseUrl: process.env.FRONTEND_URL || "http://localhost:3000",
    setupNodeEvents(_, config) {
      const base = new URL(config.baseUrl!);
      const hosted = process.env.GITHUB_ACTIONS === 'true' && process.env.RUNNER_ENVIRONMENT === 'github-hosted';
      const isolatedOrigin = hosted ? 'http://localhost:3000' : 'http://localhost:3100';
      if (base.origin !== isolatedOrigin || base.pathname !== '/' ||
          base.username || base.password || base.search || base.hash ||
          process.env.ACCEPTANCE_ISOLATED !== 'true') {
        throw new Error('Use the disposable stack at ' + isolatedOrigin + ' and set ACCEPTANCE_ISOLATED=true');
      }
      const backend = new URL(process.env.BACKEND_URL || '/api', base);
      if (backend.origin !== base.origin || backend.pathname.replace(/\/$/, '') !== '/api') {
        throw new Error('Acceptance requests must use the local /api gateway');
      }
      if (process.env.AUTH0_READER_USERNAME && process.env.AUTH0_READER_USERNAME.toLowerCase() ===
          process.env.AUTH0_USERNAME?.toLowerCase()) {
        throw new Error('Owner and Reader must be distinct dedicated accounts');
      }
      config.env = {
        auth0_domain: process.env.AUTH0_DOMAIN || "",
        AUTH0_USERNAME: process.env.AUTH0_USERNAME || "",
        AUTH0_PASSWORD: process.env.AUTH0_PASSWORD || "",
        AUTH0_READER_USERNAME: process.env.AUTH0_READER_USERNAME || "",
        AUTH0_READER_PASSWORD: process.env.AUTH0_READER_PASSWORD || "",
      };

      return config;
    },
  },
});
