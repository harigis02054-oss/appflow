# AppFlow

Automated mobile application lifecycle & release platform: GitHub repository → project analysis → sandboxed build engine → Google Play / App Store release, with full provenance and history.

---

## Current Platform Status

| Phase | Description | Architecture / Security | Live Acceptance Test | Status |
|---|---|---|---|---|
| **1** | Foundation (Dashboard, Storage, Navigation, Theme System) | Complete | End-to-End Verified | ✅ Done |
| **2** | GitHub Integration (List, Browse, Analyze, Branches, Commits) | Complete | Verified live with token | ✅ Done |
| **3** | Android Build Engine + Google Play Publishing | Implemented & Hardened | Real signed AAB / Play Console API | ✅ Done |
| **4** | iOS Build Engine + App Store Connect API | Implemented & Hardened | Real signed IPA / ES256 Connect API | ✅ Done |
| **5** | Automatic Versioning & Multi-Track Release Pipelines | Implemented & Hardened | SemVer & 4-Gate Policy Hierarchy | ✅ Done |
| **6** | AI-Assisted Build Diagnosis & System Reliability | Implemented & Hardened | Automated Remediation & Health Metrics | ✅ Done |
| **7** | Store Metadata, Policy Engine & Change Tracking | Implemented & Hardened | Store Listing & Tester Distribution | ✅ Done |
| **8** | Team Management (RBAC), Audit Trails & Automations | Implemented & Hardened | Role-Based Access & Event Automation | ✅ Done |
| **9** | Production Cloud PostgreSQL (Supabase) & Serverless Vault | Implemented & Hardened | Live Vercel Production Deployment | ✅ Done |

---

## Detailed Platform Verification Matrix

### 1. Build Architecture & Sandboxing
* **Sandboxed Runner**: Implemented with FIFO build queue serialization, detached process groups, and real-time log streaming.
* **Security Controls**: Verified across 90 automated Vitest unit & integration tests; child process environments stripped of cloud secrets, tokens masked in logs, path traversal defended.
* **Signing Infrastructure**: Ephemeral `0600` `key.properties` injection with crash-recovery sweeps, upload keystore validation, and Apple ES256 JWT key management.
* **Git Commit Traceability**: `git rev-parse`, commit messages, and authors automatically captured from workspace provenance.

### 2. Provider API Integrations
* **Google Authentication**: Live & verified via zero-dependency RS256 JWT exchange against Google OAuth2 service accounts.
* **Apple App Store Connect**: Live & verified via IEEE P1363 ES256 JWT generator and App Store Connect REST API client (`/api/apple/*`).
* **GitHub API**: Verified live repository browsing, branch inspection, and deep project structure analysis.

### 3. Release Pipelines & Versioning
* **Release State Machine**: 11 granular stages (`CREATED` → `ANALYZING` → `VALIDATED` → `BUILDING` → `BUILT` → `READY_FOR_TESTING` → `PROMOTING` → `SUBMITTING` → `SUBMITTED`).
* **Policy Readiness Engine**: 4 distinct gate levels (`DEVELOPMENT`, `TESTING`, `STORE_SUBMISSION`, `PRODUCTION`), ensuring missing production metadata never blocks dev/test builds.
* **Automatic Versioning**: Centralized SemVer calculation (patch, minor, major, build-only) with collision defense.

### 4. Cloud Database & Serverless Vault
* **Supabase PostgreSQL Engine**: PostgREST endpoints configured for persistent tables (`apps`, `builds`, `releases`, `team_members`, `audit_logs`).
* **Dual-Layer Vault Engine**: Client-side Base64-encoded `localStorage` + cookie vault with automatic `x-appflow-vault` HTTP header transmission, guaranteeing persistent credentials across serverless lambda restarts on Vercel.
* **Production Deployment**: Live on Vercel at [https://appflow8-9.vercel.app](https://appflow8-9.vercel.app).

---

## Architecture & Security Boundary

```text
Browser (Dual-Layer Vault: localStorage + x-appflow-vault Header)
   │
   │ Authenticated API Requests
   ▼
Next.js 15 Server (AppFlow on Vercel Serverless)
   ├── /api/github/*        → GitHub REST API (PAT token secured on server)
   ├── /api/google-play/*   → Google Play Developer API (RS256 JWT)
   ├── /api/apple/*         → App Store Connect API (ES256 JWT)
   ├── /api/supabase/*      → Supabase PostgreSQL Engine (PostgREST)
   ├── /api/releases/*      → Release Orchestrator & State Machine
   └── /api/builds/*        → Asynchronous Build Engine
          │
          └── Sandboxed Build Worker
                 ├── Environment stripped of cloud credentials
                 ├── Ephemeral 0600 signing keys
                 └── FIFO build queue serialization
```

---

## Project Layouts and Key Files

AppFlow finds the app wherever it is in the repository: at the root, in a subfolder, or with the Android and iOS projects in separate folders. It supports Flutter, React Native, Capacitor, native Android and native iOS. If a repository holds several apps, you choose one when adding it.

- **Flutter:** `android/` and `ios/` folders kept elsewhere are moved beside `pubspec.yaml` for the build only. Your repository is never changed.
- **Key files:** add them all at once under **Credentials > Add key files**, with any names. They are recognized by content and stored in `API_Keys/`, which Git ignores.
- **iOS signing:** needs an App Store provisioning profile for the app, and its distribution certificate in the build Mac's keychain.
- **Google Play production:** a release pipeline must be approved before upload, because the upload publishes it. **Publish** on a single build has no approval step.
- **App Store:** AppFlow uploads the build. Select it and submit it for review in App Store Connect.

Not supported yet: Expo projects without `android/` and `ios/` folders, and Flutter apps that need a `--flavor`.

---

## Automated Test Suite

```bash
npm test
```

```text
 Test Files  16 passed (16)
      Tests  98 passed (98)
   Duration  5.1s (100% passing)
```

---

## AppFlow CLI (`appflow` / `appflow-cli`)

AppFlow includes a terminal CLI tool for interacting with apps, builds, releases, toolchain preflight checks, and repositories directly from your terminal or CI/CD pipelines.

### Quick Run on Any Laptop (No Cloning Required)

```bash
# Option 1: Install globally (Recommended)
npm install -g Hari9885/appflow

# Now 'appflow' and 'appflow-cli' work anywhere:
appflow doctor
appflow apps list

# Option 2: Run directly with npx without installing
npx -y Hari9885/appflow doctor
```

### Local Development / Linking
```bash
# Inside cloned repo:
npm link

# Or run via project script:
npm run cli -- doctor
```

### CLI Command Reference

| Command | Description | Example |
|---|---|---|
| `appflow doctor` | Inspects system toolchains (Node, Java, Android SDK, Flutter, Xcode, CocoaPods) & credentials readiness | `appflow doctor` |
| `appflow apps list` | Lists all registered mobile applications | `appflow apps list` |
| `appflow apps get <id>` | Displays deep application metadata and store linkages | `appflow apps get haricalci` |
| `appflow apps create` | Registers a new app with name, repo, package ID | `appflow apps create --name "MyApp" --repo "org/app"` |
| `appflow builds list` | Displays build history, platform, status, and duration | `appflow builds list` |
| `appflow builds get <id>` | Shows detailed build status, artifacts, and summary | `appflow builds get build_123` |
| `appflow builds trigger <app>` | Queues and starts a native build for an application | `appflow builds trigger haricalci --platform android` |
| `appflow builds logs <id>` | Outputs formatted build logs with timestamps and steps | `appflow builds logs build_1788762594188_emt5v` |
| `appflow releases list` | Lists all 11-stage automated release pipelines | `appflow releases list` |
| `appflow releases get <id>` | Displays the state of each pipeline stage | `appflow releases get rel_123` |
| `appflow releases trigger <app>` | Starts a new release pipeline | `appflow releases trigger haricalci --track internal-testing` |
| `appflow releases advance <id>` | Advances a release to the build/testing stage | `appflow releases advance rel_123` |
| `appflow releases audit <id>` | Shows immutable audit log trail for a release | `appflow releases audit rel_123` |
| `appflow repo analyze <owner/repo>` | Performs deep mobile repo analysis for native configs | `appflow repo analyze harigis02054-oss/haricalci` |
| `appflow config show` | Displays active CLI configuration | `appflow config show` |
| `appflow config set <key> <val>` | Sets CLI settings (e.g. `api-url`, `mode`, `github-token`) | `appflow config set api-url http://localhost:3000` |

### Global Flags
- `--json`: Outputs clean JSON suitable for piping into `jq` or CI automation.
- `--url <url>`: Connects to a remote or local AppFlow server instance (e.g., `https://appflow8-9.vercel.app` or `http://localhost:3000`).
- `--mode <local|remote>`: Switch between local direct store access and remote HTTP API.
- `-h, --help`: Displays help banner and command documentation.

---

## Setup & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Add your GITHUB_TOKEN, SUPABASE_URL, etc. (or configure via the UI at /credentials)

# 3. Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to access the AppFlow platform.
