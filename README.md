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
    <img alt="License" src="https://img.shields.io/badge/License-Apache--2.0-blue?style=flat-square" />
  </p>
</div>

---

## 🌐 See TechX in action

<div align="center">
  <a href="https://techx-15.vercel.app/">
    <img src="https://s.wordpress.com/mshots/v1/https%3A%2F%2Ftechx-15.vercel.app/?w=1200" alt="Preview of the live TechX application — click to open TechX" width="900" />
  </a>
  <br />
  <sub>Click the preview to explore the live application.</sub>
</div>

> **What is TechX?** TechX (also branded in the app as **Tech+**) is a technology discovery and learning platform. It brings live and curated tech stories into a personalized feed, gives readers tools to inspect sources and evidence, and turns complex subjects into structured learning journeys.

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

1. **Collect:** The Express server runs the live ingestion pipeline and asks configured connectors for recent records.
2. **Shape:** Records are normalized, sorted, clustered into stories, and annotated with source links, evidence status, and story signals.
3. **Discover:** The client combines the live feed with curated reference content, then ranks and filters stories for the selected feed and interests. Feed responses are briefly cached server-side, and recent stories are cached in the browser.
4. **Understand:** Open a story to inspect its sources, or use the optional Gemini-powered API for an explanation or custom learning outline. AI requests are handled on the server and use the provided story context.
5. **Keep learning:** Save items, track reading, and personalize your experience. Preferences and saved content work locally; signing in with Google enables supported Firestore sync and community features.

## 🛠️ Built with

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4
- **Server:** Node.js, Express, TypeScript (`tsx` in development)
- **AI:** Google Gemini via `@google/genai` (optional; server-side API key)
- **Identity & cloud data:** Firebase Authentication and Cloud Firestore
- **PWA & UI:** `vite-plugin-pwa`, Motion, Lucide icons

## 🚀 Getting started

### Requirements

- [Bun](https://bun.sh/) (the repository includes `bun.lock`)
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

## 🔐 Environment & services

| Setting | Required? | Purpose |
|---|---:|---|
| `GEMINI_API_KEY` | Optional | Server-side Gemini access for `/api/ai/explain` and `/api/ai/deep-dive`. Required only for AI-generated content. |
| `APP_URL` | Optional | Public application URL for deployments that need it. |
| `NODE_ENV` | Usually platform-managed | Selects development middleware or production static serving. |
| Firebase web config | Needed for Firebase features | Stored in `firebase-applet-config.json` and consumed by the Firebase client initialization. |

**Security note:** Never put `GEMINI_API_KEY` in a `VITE_` variable or expose it in browser code. Configure production secrets in your hosting provider's environment settings. Use Firebase Security Rules appropriate for your own project and review them before publishing.

## 🗂️ Project map

```text
Techx/
├── api/                   # Deployment API entry points
├── public/                # PWA icons and static assets
├── src/
│   ├── components/        # Shared interface components
│   ├── context/            # App state, preferences, auth and sync
│   ├── data/               # Curated stories, tools and learning content
│   ├── screens/            # Feed, discovery, learning, community and more
│   ├── server/             # AI handlers, ingestion pipeline and connectors
│   ├── types/              # Shared TypeScript types
│   └── utils/              # Ranking, evidence, validation and helpers
├── firestore.rules        # Firestore security rules
├── server.ts              # Express + Vite development/production server
└── package.json           # Scripts and dependencies
```

## 🧪 Development notes

- Live feed updates are available from `GET /api/feed/live`; add `?refresh=1` to force a refresh.
- AI endpoints: `POST /api/ai/explain` and `POST /api/ai/deep-dive`.
- If a connector is unavailable, the feed reports the issue and can continue with cached and curated stories.
- To test sign-in locally, make sure your Firebase project configuration, Google provider, authorized domain, and Firestore rules are set up.

## 🤝 Contributing

Ideas, bug reports, and pull requests are welcome. For a useful report, include steps to reproduce, expected and actual behavior, and relevant browser or server logs. Please do not include API keys, personal data, or other secrets in an issue.

1. Fork the repository and create a focused branch.
2. Install dependencies with `bun install`.
3. Run `bun run lint` and `bun run build` before opening a pull request.
4. Describe the change and any configuration or testing details.

## 📄 License

This repository includes Apache-2.0 SPDX headers in source files. Add or consult the repository's license file for the authoritative terms before redistribution.

---

<div align="center">
  <strong>Stay curious. Follow the signal. Keep building.</strong>
  <br />
  <a href="https://techx-15.vercel.app/">Explore TechX →</a>
</div>
