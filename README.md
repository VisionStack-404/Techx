<div align="center">
  <img src="https://github.com/VisionStack-404/Techx/blob/main/public/pwa-512x512.png?raw=true" alt="TechX app icon" width="112" height="112" />
  <h1>TechX</h1>
  <p><strong>Your signal in the noise of technology.</strong></p>
  <p>A personalized technology intelligence feed, source-aware explainers, and hands-on learning—together in one modern, installable web app.</p>
  <p>
    <a href="https://techx-15.vercel.app/"><strong>🚀 Open the live app</strong></a>
    &nbsp;·&nbsp;
    <a href="#getting-started">Run it locally</a>
    &nbsp;·&nbsp;
    <a href="#how-it-works">How it works</a>
  </p>
  <p>
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-73%25-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" />
    <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" />
    <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black" />
  </p>
</div>

---

## 🌐 See TechX in action

<div align="center">
  <a href="https://techx-15.vercel.app/">
    <img src="https://github.com/VisionStack-404/Techx/blob/main/public/pwa-512x512.png?raw=true" alt="TechX app icon — click to open the live TechX app" width="180" />
  </a>
  <p><a href="https://techx-15.vercel.app/"><strong>Open TechX in your browser →</strong></a></p>
</div>

> **What is TechX?** TechX (also branded in the app as **Tech+**) is a technology discovery and learning platform. It brings live and curated tech stories into a personalized feed, gives readers ways to inspect sources and evidence, and turns complex subjects into structured learning journeys.

## ✨ Explore the experience

| | Feature | What you can do |
|---|---|---|
| 📰 | **A feed tuned to you** | Browse *For you*, *Following*, or *Latest*; filter by topic and source; discover live updates alongside curated stories. |
| 🔄 | **Live source connectors** | Refresh incoming research, developer news, community discussions, and other supported feeds. See connector health and fall back to cached or curated stories when a source is unavailable. |
| 🧭 | **Explore & trending** | Find technology stories, topics, developer tools, and emerging conversations in dedicated discovery views. |
| 🧾 | **Source trust & notes** | Inspect corroborating links, source claims, evidence status, AI synthesis, and caveats—keeping reported material distinct from interpretation. |
| 🤖 | **AI explainers** | Request a source-grounded, level-aware explanation of a story, or ask a follow-up question. |
| 🎓 | **Deep Dive learning** | Learn a topic through an 11-part outline with beginner and technical explanations, code patterns, an interactive architecture view, tools, repositories, limitations, and a knowledge check. Generate a custom outline with Gemini. |
| 📚 | **Daily briefings & saved knowledge** | Read briefings, save stories and learning modules, organize collections, and keep a reading history. |
| 👥 | **Community** | Follow creators, browse community posts, publish updates, and interact with the feed. |
| 📱 | **Made for the web** | Responsive interface, installable PWA support, theme preferences, and cached feed data for a more resilient experience. |

### A quick tour

- **Home** is the main timeline. Choose *For you*, *Following*, or *Latest*, then narrow the stream by topic or source. Scroll for more stories or refresh the live connectors.
- **Explore** helps surface stories and topics beyond your current feed.
- **Briefing** collects daily technology highlights into a focused reading session.
- **Deep Dive** turns a subject into a guided learning thread, from a beginner explanation to code patterns, architecture, references, and a quiz.
- **Source Trust** shows the story's source links, claims, evidence status, and caveats so you can follow the material back to its publisher.
- **Bookmarks** lets you save knowledge and group it into collections for later.
- **Community** brings together creator discovery, follows, and reader posts.

## 🧩 How it works

```mermaid
flowchart LR
    A[News, research, developer & community sources] --> B[Source connectors]
    B --> C[Normalize and cluster records]
    C --> D[Evidence signals and story feed]
    D --> E[Personalized TechX experience]
    E --> F[Read, filter, save, follow]
    E --> G[Source verification]
    E --> H[AI explanation or Deep Dive]
    H --> I[Gemini API — server-side]
    F --> J[Local browser storage]
    F --> K[Firebase Auth & Firestore — signed-in sync]
```

1. **Collect:** The Express server runs the ingestion pipeline and asks configured connectors for recent records.
2. **Shape:** Records are normalized, sorted, clustered into stories, and annotated with source links, evidence status, and story signals.
3. **Discover:** The client combines the live feed with curated reference content, then ranks and filters stories for the selected feed and interests. Feed responses are briefly cached server-side, and recent stories are cached in the browser.
4. **Understand:** Open a story to inspect its sources, or use the optional Gemini-powered API for an explanation or custom learning outline. AI requests are handled on the server and use the provided story context.
5. **Keep learning:** Save items, track reading, and personalize your experience. Preferences and saved content work locally; signing in with Google enables supported Firestore sync and community features.

### Where stories come from

The connector registry includes a mix of public APIs, RSS/Atom feeds, and community streams. Availability and returned results vary by upstream service.

| Source family | Examples in the connector registry | What it contributes |
|---|---|---|
| Developer communities | Hacker News, Dev.to, Reddit, Lobste.rs | Engineering conversations, community posts, and discussion signals |
| Open source | GitHub repository search and GitHub Blog | Project discoveries, repository metadata, and ecosystem updates |
| Research | arXiv and Hugging Face Blog | Research publications and AI ecosystem news |
| Video | YouTube engineering and research channels | Recent technical videos and channel updates |
| Technology publishers | OpenAI, Google Developers, AWS, NVIDIA, TechCrunch, The Verge | Product, platform, industry, and developer updates |

A connector can fail independently. The application reports connector health and can continue to show cached live stories and curated reference content rather than treating one upstream outage as a total feed failure.

## 🛠️ Built with

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4
- **Server:** Node.js, Express, TypeScript (`tsx` in development)
- **AI:** Google Gemini via `@google/genai` (optional; server-side API key)
- **Identity & cloud data:** Firebase Authentication and Cloud Firestore
- **PWA & UI:** `vite-plugin-pwa`, Motion, Lucide icons

## 🚀 Getting started

### Requirements

- [Bun](https://bun.sh/) (the repository includes `bun.lock`)
- Node.js compatible with the project's Vite and server dependencies
- A Firebase project for Google sign-in and Firestore-backed features
- A Gemini API key only if you want to enable AI explainers and generated Deep Dives

### 1. Get the code

```bash
git clone https://github.com/VisionStack-404/Techx.git
cd Techx
```

### 2. Install dependencies

```bash
bun install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env` to enable the AI endpoints. Without it, the rest of the app can run, but AI-powered requests will return a configuration error. Keep real secrets out of Git; `.env` is ignored.

The Firebase web configuration is loaded from `firebase-applet-config.json` by `src/firebase.ts`. For your own Firebase project, provide its web-app configuration and Firestore database ID in the expected shape. Enable Google as an Authentication provider, configure Firestore, and add your local and deployed domains to Firebase Authentication's authorized domains. Review `firestore.rules` before deploying rules to your project.

### 4. Start the app

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server serves the Vite app and the `/api` endpoints together.

### 5. Check and build

```bash
bun run lint       # TypeScript check
bun run build      # Production frontend build
bun run preview    # Preview the Vite production build
```

> `bun run preview` runs Vite's static build preview; the Express development server is started by `bun run dev`. The production deployment on Vercel uses the Vite build and the API handlers under `api/`.

## 🔐 Environment & services

| Setting | Required? | Purpose |
|---|---:|---|
| `GEMINI_API_KEY` | Optional | Server-side Gemini access for `/api/ai/explain` and `/api/ai/deep-dive`. Required only for AI-generated content. |
| `APP_URL` | Optional | Public application URL for deployments that need it. |
| `NODE_ENV` | Usually platform-managed | Selects development middleware or production static serving. |
| Firebase web config | Needed for Firebase features | Stored in `firebase-applet-config.json` and consumed by the Firebase client initialization. |

**Security note:** Never put `GEMINI_API_KEY` in a `VITE_` variable or expose it in browser code. Configure production secrets in your hosting provider's environment settings. Use Firebase Security Rules appropriate for your own project and review them before publishing.

## 🔌 API routes

The Vercel deployment exposes these server-side endpoints:

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/feed/live` | Fetches, clusters, and returns live stories with connector health and ingestion time. |
| `GET` | `/api/feed/live?refresh=1` | Requests a forced live-feed refresh, bypassing the in-process feed cache. |
| `POST` | `/api/ai/explain` | Generates a story explanation or answers a follow-up question using Gemini. |
| `POST` | `/api/ai/deep-dive` | Generates a structured learning outline for a requested topic. |

Example requests:

```bash
# Live feed and connector health
curl https://techx-15.vercel.app/api/feed/live

# Force a feed refresh
curl 'https://techx-15.vercel.app/api/feed/live?refresh=1'

# Generate a custom learning outline (requires GEMINI_API_KEY)
curl -X POST https://techx-15.vercel.app/api/ai/deep-dive \
  -H 'Content-Type: application/json' \
  -d '{"topic":"Vector databases","level":"Intermediate"}'
```

AI routes require a configured server-side Gemini key. Requests can also be affected by upstream model availability, permissions, and quota limits.

## ⚡ Preview loading: what may take time

The app shell and the feed data are separate parts of the initial experience. The repository code points to a few likely sources of delay; actual timings depend on Vercel, the visitor's network, and upstream providers:

1. **Cold start / uncached feed:** The live feed is fetched as the app starts. The server runs many connectors concurrently and waits for their results before completing a fresh feed response. Several connectors have 3.5–4.5 second request timeouts; the slowest connector can therefore delay the first complete live-feed response.
2. **Fan-out to upstream services:** This is not a single feed request upstream. Connectors query multiple services; the Hacker News connector also requests individual item records, and GitHub search makes multiple queries. Slow or rate-limited providers can make the first uncached response less predictable.
3. **Caching only helps after a successful response:** The server keeps an in-process result for a short period, Vercel is configured to cache the feed response, and the PWA uses a network-first runtime cache with a five-second network timeout. A new deployment, cold function, forced refresh, or expired cache may still need fresh upstream data.
4. **External fonts:** The page loads Google Fonts. The browser can display fallback fonts while those download, but a slow connection to the font host may affect when the final typography appears.
5. **README preview images:** This README intentionally avoids an on-demand third-party website screenshot generator. Those services render the live page into an image on demand and can make the *GitHub README preview* itself appear to load slowly; the app icon and direct live link are used instead.

The code provides fallbacks: curated stories are included in the client, recent live stories are cached in browser storage, and the UI has a refresh/loading state. So if the screen appears quickly but the newest live stories arrive later, the wait is likely the live-feed request rather than the app's initial HTML.

### Quick checks when the live preview feels slow

- Open the app in a private window or a second browser to compare a warm visit with a fresh visit.
- In browser developer tools, check **Network** and compare the document/JavaScript load with `/api/feed/live`. A long feed request points toward connector or function latency; a long initial document points toward deployment/network delivery.
- Open `/api/feed/live` directly to see whether the feed endpoint itself is slow. Avoid `?refresh=1` when testing a warm cached request, since that forces new upstream work.
- Check whether a service worker has an older cached deployment. After a release, a hard reload or clearing the site's stored data can help diagnose stale client assets.
- Inspect the Vercel deployment's function logs and upstream errors to identify the specific connector or cold start. A public browser timing alone cannot identify which provider was slow.

Potential engineering improvements, if measurement confirms feed latency, include returning cached/curated items immediately and refreshing in the background, adding per-connector latency metrics, enforcing a shorter overall feed deadline, and limiting or batching high-volume upstream requests. These are design options, not changes made by this README update.

## 🗂️ Project map

```text
Techx/
├── api/
│   ├── ai/                 # Vercel AI endpoint handlers
│   └── feed/               # Vercel live-feed handler
├── public/                 # PWA icons and static assets
├── src/
│   ├── components/         # Shared interface components
│   ├── context/            # App state, preferences, auth and sync
│   ├── data/               # Curated stories, tools and learning content
│   ├── screens/            # Feed, discovery, learning, community and more
│   ├── server/             # AI handlers, ingestion pipeline and connectors
│   ├── types/               # Shared TypeScript types
│   └── utils/               # Ranking, evidence, validation and helpers
├── firestore.rules         # Firestore security rules
├── server.ts               # Express + Vite development/production server
├── vercel.json             # Vercel build, routes and cache headers
└── package.json            # Scripts and dependencies
```

## 🧪 Development notes

- Live feed updates are available from `GET /api/feed/live`; add `?refresh=1` to force a refresh.
- AI endpoints: `POST /api/ai/explain` and `POST /api/ai/deep-dive`.
- If a connector is unavailable, the feed reports the issue and can continue with cached and curated stories.
- To test sign-in locally, make sure your Firebase project configuration, Google provider, authorized domain, and Firestore rules are set up.
- The service worker is registered by the client and configured for automatic updates. During PWA debugging, account for cached JavaScript and feed responses.
- `bun run lint` is currently a TypeScript no-emit check (`tsc --noEmit`); `bun run build` performs the Vite production build.

## 🤝 Contributing

Ideas, bug reports, and pull requests are welcome. For a useful report, include steps to reproduce, expected and actual behavior, and relevant browser or server logs. Please do not include API keys, personal data, or other secrets in an issue.

1. Fork the repository and create a focused branch.
2. Install dependencies with `bun install`.
3. Run `bun run lint` and `bun run build` before opening a pull request.
4. Describe the change and any configuration or testing details.

## 📄 License

No `LICENSE` file is currently listed in the repository root. Check with the maintainers before reusing or redistributing this project, and add an explicit license file if open-source reuse is intended.

---

<div align="center">
  <strong>Stay curious. Follow the signal. Keep building.</strong>
  <br />
  <a href="https://techx-15.vercel.app/">Explore TechX →</a>
</div>
