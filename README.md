# 🎬 MovieFlix — Movie Recommendation System

Discover films, save a watchlist, review what you watch — and now **watch free movies right here on the site**. Built with Express + EJS + MongoDB (Mongoose), powered by TMDb metadata, with authentication, watchlists, reviews, history and recommendations.

> Based on the open-source [sudesh3107/movie-recommendation-app](https://github.com/sudesh3107/movie-recommendation-app) project, extended with direct free-movie streaming. Not affiliated with TMDb or the Internet Archive.

## ▶️ Watch free movies right here

The home page has a **“Watch free movies right here”** section with 13 full-length films streamed directly from the **Internet Archive** (public-domain and open-license works — *Big Buck Bunny*, *Sintel*, *Elephants Dream*, *Night of the Living Dead*, *Metropolis*, *Nosferatu*, *Plan 9 from Outer Space*, *His Girl Friday*, *House on Haunted Hill*, *The Last Man on Earth*, *Carnival of Souls*, *The Great Train Robbery*, *A Trip to the Moon*).

- Click **Watch free** on any card → the full film plays in the built-in player (`/free-movie/:archiveId/watch`)
- The same films are also detected on their TMDb details pages — “Watch free movie” streams the real film instead of the demo sample
- Other titles still use the trailer/demo player flow (see *Video sources* below)

## ✨ Features

- **Discovery** — trending, top-rated, now-playing and Indian-cinema rows with a hero slideshow and title search (TMDb)
- **Accounts** — register/login with JWT cookies, profiles, friends, watch history
- **Watchlist, reviews & ratings** — save films, review them, view community scores
- **Recommendations & history** pages built on your activity
- **In-page player** — HTML5 video with HLS (hls.js) and MP4 fallback handling, autoplay-safe error surfacing
- **Free-movie streaming** — `services/freeMovies.js` curates the films and resolves the best stream file (prefers the small 512kb encode) from Archive metadata at request time; posters use the Archive image service
- **Resilience** — if MongoDB or TMDb is unreachable the site still serves browsing and free-movie playback instead of crashing

## 🎞️ Video sources (important)

| Source | What plays | Where |
|---|---|---|
| **Internet Archive (built-in)** | 13 curated public-domain / open-license full films | Home “Watch free movies” section + matching TMDb detail pages |
| **OMDb (fallback metadata)** | When TMDb is unreachable/empty, rows and search fill from OMDb (needs `OMDB_API_KEY`, free at omdbapi.com/apikeys) with real posters/ratings | Home rows + search + details for IMDb ids |
| **Archive catalogue (fallback)** | Archive.org advanced search fills search results and the Trending row when TMDb is unreachable or returns nothing, so the site never looks empty | Home search + Trending |
| `VIDEO_MANIFEST_BASE_URL` (optional env) | Your configured provider manifest for TMDB titles | `/movie/:id/watch` |
| Demo fallback | Mux's Big Buck Bunny sample stream | When neither above is available |

Only films that are legally free to stream are played in full. For everything else use the trailer button / your own licensed provider.

## 🚀 Run locally

Prerequisites: Node.js 18+ and MongoDB (local instance or an Atlas connection string).

```bash
npm install
cp .env.example .env   # then fill in your own values (see below)
npm start              # http://localhost:5000
```

### Environment variables (`.env`)

| Variable | Required | Notes |
|---|---|---|
| `PORT` | No | Defaults to 5000 |
| `MONGODB_URI` | For accounts | Atlas or local MongoDB URI. If unreachable, the site still runs in read-only browsing mode |
| `JWT_SECRET` | For accounts | Long random string you invent |
| `TMDB_API_KEY` | For metadata | Free key from https://www.themoviedb.org/settings/api |
| `OMDB_API_KEY` | No (fallback) | Free key by email from https://www.omdbapi.com/apikeys — fills rows/search when TMDb is down |
| `VIDEO_MANIFEST_BASE_URL` | No | Optional external manifest provider; leave blank to use Archive free movies + demo |
| `VIDEO_SERVER` | No | Passed through to the manifest provider |
| `ADMIN_EMAILS` | No | Comma-separated admin emails |

> ⚠️ Never commit a real `.env`. The previous `.env.example` contained real credentials — it has been scrubbed to placeholders, and the exposed database password / TMDB key should be rotated.

## 📁 Project structure

```
app.js                  # Express bootstrap, security headers, route mounting
config/db.js            # Mongoose connection (non-fatal if DB is down)
config/demoStreams.js   # demo HLS/MP4 fallback streams
controllers/            # movie, auth, watchlist, review, history, profile, rating, recommendations
models/                 # user, movie, review, watchlist, history, rating, friends…
routes/                 # movieRoutes (incl. /free-movie/:archiveId/watch), auth, watchlist, reviews…
services/
  omdbService.js        # TMDb client (search, details, trending, similar, by genre…)
  VideoProvider.js      # optional external manifest provider
  freeMovies.js         # curated Archive films + stream resolver + poster URLs
middleware/             # auth, currentUser, requireAdmin
views/                  # EJS pages: index, movie-details, watch, watchlist, history, profile…
public/                 # css + js (player, effects, trailer popup)
DATABASE.md             # schema documentation
```

## 🛠️ Adding a free film

Add an entry to `CURATED_FILMS` in `services/freeMovies.js` (title, year, genres, your own one-line synopsis, and the film's **Internet Archive identifier**). It appears on the home page automatically, and its TMDb details page gets the “Watch free movie” button via title matching.

## Tech

Node.js · Express 5 · EJS · Mongoose/MongoDB · JWT cookies · bcrypt · TMDb API · Internet Archive streaming · Vanilla JS player (hls.js)

## License

MIT — see `package.json`. Film streams remain under their respective public-domain/open licenses via the Internet Archive.
