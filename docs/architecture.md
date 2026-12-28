# Tenali: architecture and deployment

[← Back to the README](../README.md)

## Tech stack and production build

```
Frontend : React 19 + Vite 8 + framer-motion + Three.js + mafs + face-api.js
Backend  : Node.js 24 · Express 5 · Mongoose 9 · Socket.IO 4
Security : JWT · express-rate-limit · CORS allowlist
Data     : MongoDB with in-memory fallback
```

```bash
cd client && npm run build
cd ../server && NODE_ENV=production node --env-file=.env index.js
```

The Express server serves `client/dist/`. See `render.yaml` for the Render template.

---

## 🧩 Content & Puzzle System Architecture

There isn't one canonical "puzzle count" — different parts of the codebase group content differently, and that's worth naming instead of collapsing into a single number: the server exposes **93 distinct `*-api` route pairs** (the real unit of "a puzzle type"), grouped under **69 topic areas** in the `/graph` prerequisite map, and the home-screen tile registry (`client/src/features/tiles.js`) lists **101 tiles**, because several route pairs surface as more than one tile (e.g. an MCQ "gym" drill and a full-form drill on the same topic, via `foldInto`). Use whichever number matches what you're actually counting.

It is built to run on a single VPS — `tenali.fun` — with one Node process serving the React app, the puzzle APIs, the JWT auth, the Socket.IO Battle Arena, and the multi-language code playground.

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                       Browser (React 19 + Vite)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │ HomeGrid │  │ QuizApps │  │ Battle   │  │ Detec-   │          │
│  │   App.jsx│  │ factory  │  │ Arena    │  │ tive     │          │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘          │
│       └──────────────┴────────────┴─────────────┘                 │
│                          │                                       │
│                  axios / socket.io                               │
└──────────────────────────┼───────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                  Express Server  (Node 20+, port 4000)           │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Solve MW     │  │ Rate Limiter │  │ JWT Auth     │            │
│  │ (explain)    │  │ + CORS       │  │ (bcrypt)     │            │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘            │
│         └────────────┬────┴────────────┬────┘                   │
│                      ▼                 ▼                         │
│  ┌──────────────────────────────────────────────────────┐        │
│  │  93 puzzle routes, grouped into router modules under │        │
│  │  server/routes/ (GET ?question, POST ?check)         │        │
│  └──────┬───────────────────────────────────────────────┘        │
│         │                                                        │
│  ┌──────▼───────────────────────────────────────────────┐        │
│  │  Utility layer: gcd, lcm, simplify, randomInt, ...    │        │
│  └──────┬───────────────────────────────────────────────┘        │
│         │                                                        │
│  ┌──────▼───────────────────────────────────────────────┐        │
│  │  Data: 991 GK JSON · 7,662 vocab JSON · algorithm    │        │
│  └──────────────────────────────────────────────────────┘        │
│                          │                                       │
│                          ▼                                       │
│              ┌─────────────────────────┐                         │
│              │  MongoDB (Mongoose 9)   │                         │
│              │  users · progress · ... │                         │
│              └─────────────────────────┘                         │
└──────────────────────────────────────────────────────────────────┘
```

---

## 🌐 Deployment Topology

`tenali.fun` is **not one deployment of this repo** — it's one nginx host fronting three separately-running apps on one server, each on its own port and systemd unit:

```
tenali.fun
  ├── /            → tenali-root branch (separate branch, PR + maintainer merge required — no direct pushes)
  ├── /summership/ → THIS REPO's `main` branch  ← PRs from this README land here
  └── /fln/        → vicharanashala/fln (a different repo entirely)
```

**`main` is the source for `tenali.fun/summership/`, not for the bare `tenali.fun` domain.** The root path is a separate branch (`tenali-root`) with its own PR-and-merge workflow; see that branch's own docs before touching it.

> 🔒 **Security note:** The droplet IP, SSH host, and admin SSH credentials are never committed to source — they live only in server-side systemd unit files and deploy tooling outside this repo.
