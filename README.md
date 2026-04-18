# HCP CRM — AI-First CRM for Life Sciences

An AI-powered Customer Relationship Management system for pharmaceutical field representatives to log and manage interactions with Healthcare Professionals (HCPs).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Redux Toolkit |
| Backend | Python 3.11+ + FastAPI |
| AI Agent | LangGraph |
| LLM | Groq API — `gemma2-9b-it` (fallback: `llama-3.3-70b-versatile`) |
| Database | PostgreSQL (SQLAlchemy ORM) |
| Font | Google Inter |

---

## Features

### Log Interaction Screen
- **Dual-mode input**: Structured form OR conversational AI chat
- **AI-powered chat**: Describe interactions in natural language — LangGraph agent extracts entities, summarizes, and logs automatically
- **5 LangGraph Tools** (detailed below)

### Dashboard
- Sentiment breakdown (positive/neutral/negative)
- Interaction type distribution
- Top HCPs by engagement
- Recent activity feed

### Interaction History
- Search by HCP name or topics
- Filter by sentiment and type
- Expandable cards with full detail
- Edit and delete with live Redux state sync

---

## LangGraph AI Agent — 5 Tools

### Tool 1: `log_interaction`
Logs a new HCP interaction. The LLM (gemma2-9b-it) automatically:
- Summarizes free-text notes into a professional summary
- Extracts entities: HCP name, topics, materials, samples
- Infers sentiment (positive / neutral / negative)
- Generates 3 suggested follow-up actions
- Saves structured data to PostgreSQL

### Tool 2: `edit_interaction`
Modifies a specific field of an existing logged interaction by ID. Supports editing: `hcp_name`, `interaction_type`, `attendees`, `topics_discussed`, `materials_shared`, `samples_distributed`, `sentiment`, `outcomes`, `follow_up_actions`, `ai_summary`.

### Tool 3: `get_hcp_history`
Retrieves interaction history for a named HCP with:
- Full interaction list (date, type, topics, sentiment)
- Dominant sentiment analysis
- Engagement statistics

### Tool 4: `suggest_followups`
Generates AI-powered, personalized follow-up recommendations considering:
- Past interaction history
- Current context
- Product/therapeutic focus
- Returns prioritized actions with timeline and rationale

### Tool 5: `analyze_sentiment`
Deep LLM-based sentiment analysis on interaction notes:
- Classifies sentiment with confidence score
- Identifies sentiment drivers
- Detects HCP objections
- Provides rep coaching tips
- Updates sentiment in the database

---

## Project Structure

```
hcp-crm/
├── backend/
│   ├── main.py          # FastAPI app, all routes
│   ├── agent.py         # LangGraph agent + 5 tools
│   ├── models.py        # SQLAlchemy ORM models
│   ├── schemas.py       # Pydantic request/response schemas
│   ├── database.py      # DB connection + session
│   ├── seed.py          # Seed script for sample data
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Sidebar.jsx              # Navigation
    │   │   ├── LogInteractionScreen.jsx # Main screen with mode toggle
    │   │   ├── InteractionForm.jsx      # Structured form mode
    │   │   ├── ChatInterface.jsx        # AI chat mode
    │   │   ├── HistoryScreen.jsx        # Interaction history + search
    │   │   ├── DashboardScreen.jsx      # Analytics dashboard
    │   │   ├── EditModal.jsx            # Edit interaction modal
    │   │   └── Notification.jsx         # Toast notifications
    │   ├── store/
    │   │   ├── store.js                 # Redux store
    │   │   ├── interactionsSlice.js     # Interactions state
    │   │   ├── chatSlice.js             # Chat state
    │   │   └── uiSlice.js               # UI state (modals, view, mode)
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Setup & Run

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL running locally
- Groq API key from [console.groq.com](https://console.groq.com)

### 1. Database Setup
```sql
CREATE DATABASE hcp_crm;
```

### 2. Backend Setup
```bash
cd backend

# Copy env file
cp .env.example .env
# Edit .env: add your GROQ_API_KEY and DATABASE_URL

# Create virtual environment
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run seed data (optional but recommended)
python seed.py

# Start backend
uvicorn main:app --reload --port 8000
```

Backend runs at: `http://localhost:8000`
API docs: `http://localhost:8000/docs`

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## Environment Variables

```env
# backend/.env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hcp_crm
GROQ_API_KEY=your_groq_api_key_here
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hcps` | List all HCPs |
| POST | `/api/hcps` | Create HCP |
| GET | `/api/interactions` | List all interactions |
| POST | `/api/interactions` | Create interaction (form) |
| PUT | `/api/interactions/{id}` | Update interaction |
| DELETE | `/api/interactions/{id}` | Delete interaction |
| POST | `/api/agent/chat` | AI agent chat (LangGraph) |
| GET | `/api/health` | Health check |

---

## LangGraph Agent Flow

```
User Message
     │
     ▼
  Agent Node (gemma2-9b-it)
     │
     ├── Has tool calls?
     │         │
     │        YES ──► Tool Node (executes tool) ──► back to Agent
     │         │
     │        NO
     │
     ▼
 Final Response to user
```

The agent runs in a loop: it calls tools as needed, receives results, and continues reasoning until it produces a final answer.

---

## Chat Interface — Example Inputs

```
"Met Dr. Sharma today, discussed OncoPrime Phase III results, she was very interested — positive sentiment"
→ Tool: log_interaction → saves to DB with AI summary

"Get interaction history for Dr. Patel"
→ Tool: get_hcp_history → returns past 5 interactions

"Suggest follow-ups for Dr. Kumar, product focus: DiabeCure"
→ Tool: suggest_followups → returns prioritized action list

"Edit interaction 3: change sentiment to positive"
→ Tool: edit_interaction → updates DB field

"Analyze sentiment for interaction 2"
→ Tool: analyze_sentiment → deep LLM analysis with coaching tips
```

---

## Architecture Overview

```
Browser (React + Redux)
        │
        │  REST / SSE
        ▼
   FastAPI Server
        │
        ├── /api/interactions ──► PostgreSQL (SQLAlchemy)
        │
        └── /api/agent/chat
                  │
                  ▼
          LangGraph Agent
                  │
          ┌───────┴────────┐
          │   gemma2-9b-it  │  ◄── Groq API
          └────────────────┘
                  │
         ┌────────┴─────────┐
         │    Tool Calls     │
         └──────────────────┘
              │    │    │
       log  edit  history  suggest  analyze
```
