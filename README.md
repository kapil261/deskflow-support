# DeskFlow — Support Ticket Triage Board

A full-stack MERN application for triaging support tickets with SLA tracking, priority management, and a drag-and-drop kanban board.

## Features

- 📋 **Kanban Board** — 4-column board (Open → In Progress → Resolved → Closed)
- 🎯 **SLA Tracking** — Per-priority SLA targets with breach detection
- 🔀 **Drag & Drop** — Powered by @hello-pangea/dnd with snap-back on invalid transitions
- 📊 **Stats Strip** — Live ticket counts auto-refreshing every 30s
- 🔍 **Filters** — Filter by priority and SLA breach status
- ✅ **Transition Enforcement** — Strict one-step status transitions with HTTP 400 on invalid moves

## Tech Stack

| Layer     | Technology                  |
|-----------|----------------------------|
| Database  | MongoDB Atlas               |
| Backend   | Node.js + Express + Mongoose|
| Frontend  | React 18 + Vite             |
| DnD       | @hello-pangea/dnd           |
| Hosting   | Render (BE) + Netlify (FE)  |

## Local Development

### Backend

```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI in .env
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## SLA Targets

| Priority | Target  |
|----------|---------|
| Urgent   | 60 min  |
| High     | 240 min |
| Medium   | 1440 min|
| Low      | 4320 min|

## API Endpoints

| Method | Path              | Description             |
|--------|-------------------|-------------------------|
| GET    | /tickets          | List tickets (filterable)|
| POST   | /tickets          | Create ticket            |
| PATCH  | /tickets/:id      | Update/move ticket       |
| DELETE | /tickets/:id      | Delete ticket            |
| GET    | /tickets/stats    | Board stats              |
| GET    | /health           | Health check             |

## Status Transitions

```
open → in_progress → resolved → closed
         ↑←←←←←←←↓    ↑←←←←←←↓
```
(One-step forward or one-step backward only)
