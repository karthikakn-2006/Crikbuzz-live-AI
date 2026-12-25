# Architecture
One Node process (`server.js`): REST API, WebSocket hub and ball simulator, with a SQLite file.

```mermaid
flowchart LR
 Sim[Simulator 2.5s] --> DB[(SQLite)] --> WS[WebSocket hub] --> Fans
 Fans -->|predict, chat, ask| API --> DB
 API --> LLM
```

- Reconnect: the client sends its last seq; the server replays later balls, then subscribes it, in one synchronous step.
- Grounding: code computes all numbers. The LLM only picks an intent for Ask. AI commentary with any other number is dropped.
- Commentary is not awaited, so a slow LLM never delays a ball.
- Predictions: only the next over is open; a UNIQUE constraint stops duplicates.
- Scaling limit: single process. With REDIS_URL, broadcasts go through pub/sub.

## At 100,000 fans
First to break (estimate, not load tested): WebSocket fan-out and reconnect replay on one Node event loop, then the single SQLite writer. Next steps: more hub instances, Postgres, cached replay.
