# Printscript UI

This is a React project using Vite and Node.js 20. This README will guide you on how to set up and start the project locally.

## Prerequisites

Before you begin, ensure you have met the following requirements:

- You have installed Node.js 20 or later
- You have installed npm

## Getting Started

To get a local copy up and running, follow these steps:

### 1. Fork this Repository in your github account

### 2. Clone the Repository

```bash
git clone https://github.com/your-username/printscript-ui.git
```

###  3. Navigate to the Project Directory
```bash
cd printscript-ui
```

### 4. Install Dependencies
```bash
npm install
```

### 5. Start the Development Server

```bash
npm run dev
```

This will start the Vite development server. You can now open your browser and navigate to http://localhost:5173/ to see the application running.

## Build production version

To use this UI in production you should use an optimized and static version, this command will generate this version in `dist` directory:  

```bash
npm run build
```

## Cypress

The 13 acceptance scenarios create and delete disposable snippets through
the live application. Use the dedicated Owner and Reader accounts and the
isolated Compose project on port 3100. The regular local project on port
3000 is excluded. See section 3 of snippet-infrastructure/HOST-CHECKLIST.md
for the complete commands and ACCEPTANCE.md for the scenario-by-scenario
comparison with f340e64. Keep credentials in the ignored .env.cypress.local
file. Never expose them as VITE variables.

## Local setup (Snippet Searcher)

Auth0 is enabled (`withAuthenticationRequired` in `App.tsx`, API audience in `main.tsx`).

1. Start the backend stack from `snippet-infrastructure` (`docker compose up -d`).
2. `cp .env.example .env` and fill in `VITE_AUTH0_CLIENT_ID`.
3. `npm install && npm run dev` and open http://localhost:3000

| Variable | Purpose |
|---|---|
| `VITE_AUTH0_DOMAIN` | Auth0 tenant |
| `VITE_AUTH0_CLIENT_ID` | Auth0 SPA application |
| `VITE_AUTH0_AUDIENCE` | API identifier (`https://printscript-api`). Without it the backend returns 401 |
| `BACKEND_URL` | API base path used by the app (`/api`) |
| `API_PROXY_TARGET` | Where the Vite dev server forwards `/api/*` (SnippetService, `http://localhost:8082`) |

The dev server runs on port **3000** (allowed origin in Auth0 and the backend) and proxies
`/api/*` to SnippetService, so the browser sees a single origin and never sends CORS
preflights. In deployment nginx does the same.

If you get a 401 loop when getting the token: in Auth0, Application Settings > Credentials >
"Authentication Method" must be "None".

## Start working

1. Fork the Project
2. Do your magic

## Contributing

1. Create your Feature Branch in this repo (git checkout -b feature/AmazingFeature)
2. Commit your Changes (git commit -m 'Add some AmazingFeature')
3. Push to the Branch (git push origin feature/AmazingFeature)
4. Open a Pull Request

## Tasks

- [ ] Integrate Auth0 UI and private routes
- [ ] Integrate your endpoints to the UI (Create custom "SnippetOperations")
- [ ] Dockerize
- [ ] CI/CD
- [ ] Sockets*
