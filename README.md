# Krikbuzz Live

A live cricket match centre demo: ball-by-ball scoring, over predictions, fan chat and an optional AI helper.

> All teams, players and results are **simulated**. Real matches are shown separately, and only when `CRICKET_API_KEY` is set.

## Features
- Live score and commentary over WebSocket (one ball every 2.5 seconds), with replay of missed balls after a reconnect
- Predict the next over: `0-5`, `6-10` or `11+` runs (10 points if right, 3 for an adjacent bucket), with a leaderboard
- Fan chat with rate limiting and abuse filtering
- "Ask the match" questions and innings summary
- Voice commentary (English, Tamil, Hindi, depending on the browser), colour themes and TV mode
- Saved login, and wicket / four / six alerts while the app is open in a background tab

## How to run (Windows PowerShell)
1. Install Node.js 22.13 or newer, then unzip the project.
2. Open PowerShell **inside the project folder** (the one that has `server.js`).
3. Install packages: `npm install` (if PowerShell blocks it, use `npm.cmd install`).
4. Create the `.env` file. Paste this one line and enter your keys when asked:

```powershell
$c = Read-Host "Cricket key"; $l = Read-Host "Groq key"; $s = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N"); "CRICKET_API_KEY=$($c.Trim())", "LLM_API_KEY=$($l.Trim())", "SECRET=$s" | Set-Content -Encoding ascii .env
```

5. Start the server: `npm start`
6. Open http://localhost:3000. Keep the PowerShell window open. Stop with `Ctrl + C`.

**Check real matches:** open http://localhost:3000/api/cricket
- `Set CRICKET_API_KEY ...`: the server did not get the key. Check the `.env` file.
- `Could not refresh ...`: wrong key, no internet, or the daily limit is used up.
- `.env: not found`: the file is missing or was saved as `.env.txt`.

Never upload `.env` to GitHub. On Render, add the same three names under **Environment**.

## Quick start
Needs **Node.js 22.13 or newer**.

```bash
npm install
npm start
```

Open http://localhost:3000

## Settings
All are environment variables, and all are optional.

| Name | Purpose | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `CRICKET_API_KEY` | cricketdata.org key for real matches | off |
| `CRICKET_LIVE_SECONDS` | Refresh gap while a real match is live | `180` |
| `DB` | SQLite file path | `krikbuzz.db` |
| `SECRET` | Signs login tokens. Set it so logins survive a restart | random on each start |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Creates an admin account (if the email is not already registered) | none |
| `LLM_API_KEY` | Turns on AI features | off |
| `LLM_MODEL` | AI model name | `openai/gpt-oss-20b` |
| `AI_COMMENTARY` | Set to `0` to turn AI commentary off | on with a key |
| `LLM_URL` | Any OpenAI-compatible chat completions URL | Groq |

Without an AI key the app uses template commentary, keyword-based answers and a word-list chat filter.

## Tests
```bash
npm test            # unit tests, no server needed
npm run test:api    # API contract test, start the server first
```
To test another server, set `URL`, for example `URL=https://your-app.example npm run test:api`.

## API
| Method and path | Purpose | Login |
|---|---|---|
| `GET /api/health` | Health check | No |
| `POST /api/auth/signup`, `/api/auth/login` | Create account, log in | No |
| `GET /api/auth/me` | Check a saved login | Yes |
| `GET /api/matches` | Current score | No |
| `GET /api/matches/demo/balls?since=0` | Balls after a sequence number | No |
| `GET /api/matches/demo/summary` | Innings summary | No |
| `GET /api/matches/demo/leaderboard` | Prediction points | No |
| `POST /api/matches/demo/predictions` | Predict the next over | Yes |
| `GET`, `POST /api/matches/demo/chat` | Read, send chat | To send |
| `POST /api/matches/demo/ask` | Ask about the match | No |
| `POST /api/matches/demo/simulate` | Bowl one ball | Admin |

Live updates: `ws://localhost:3000/ws?matchId=demo&since=0`

## Files
| File | Contents |
|---|---|
| `server.js` | REST API, WebSocket hub, match simulator |
| `index.html` | Full app, plus an offline demo used when no server answers |
| `logic.js` | Scoring rules |
| `logic.test.js`, `api.test.js` | Unit and API tests |
| `sw.js`, `manifest.json` | Basic installable web app (PWA) |
| `render.yaml` | Render deployment |
| `ARCHITECTURE.md` | Design notes |

## Deploy
**Full app (Render):** New → Blueprint → pick this repo. Add `LLM_API_KEY` if you want AI features.

**Offline demo (GitHub Pages):** Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The demo has no login, or shared chat.

## Known limitations
- On Render's free plan, users, chat and points are lost on restart. Keeping them needs a persistent disk (paid) or an external database.
- Extra instances scale the WebSocket hub only; the first instance still runs the API, database and simulator.
- Logins expire after 24 hours.
- "Overs" count legal balls only.

## Two instances
```bash
export REDIS_URL=redis://localhost:6379 SECRET=change-me
PORT=3000 npm start
PORT=3001 LEADER_URL=http://localhost:3000 npm start   # can be another machine
```
