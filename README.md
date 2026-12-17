# ExportIntel – Automated Export Buyer Discovery & Email Marketing Dashboard

A full-stack SaaS application to discover international buyers, manage leads, classify them with AI, and run personalized email campaigns.

---

## Tech Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Frontend   | React + TypeScript + Tailwind CSS + Recharts    |
| Backend    | Python FastAPI + SQLAlchemy + Pydantic          |
| Database   | PostgreSQL                                      |
| AI         | Google Gemini API                               |
| Email      | Gmail API (OAuth 2.0)                           |
| Discovery  | Google Places API + Google Custom Search API    |

---

## Project Structure

```
exportintel/
├── frontend/          # React TypeScript app
├── backend/           # FastAPI Python app
├── .env.example       # Environment variable template
├── README.md
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL 15+

### 1. Clone and configure environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 2. Backend setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
alembic upgrade head            # Run migrations
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

App runs at: http://localhost:5173  
API docs at: http://localhost:8000/docs

---

## Required API Credentials

Add these to your `.env` file:

| Variable                    | Purpose                        | How to get                                      |
|-----------------------------|--------------------------------|-------------------------------------------------|
| `DATABASE_URL`              | PostgreSQL connection string   | Your local or cloud PostgreSQL instance         |
| `SECRET_KEY`                | JWT signing key                | Generate with `openssl rand -hex 32`            |
| `GEMINI_API_KEY`            | AI classification              | https://aistudio.google.com/app/apikey          |
| `GOOGLE_PLACES_API_KEY`     | Business discovery             | https://console.cloud.google.com/               |
| `GOOGLE_SEARCH_API_KEY`     | Web search                     | https://console.cloud.google.com/               |
| `GOOGLE_SEARCH_CX`          | Custom Search Engine ID        | https://programmablesearchengine.google.com/    |
| `GMAIL_CLIENT_ID`           | Gmail OAuth                    | https://console.cloud.google.com/               |
| `GMAIL_CLIENT_SECRET`       | Gmail OAuth                    | https://console.cloud.google.com/               |

---

## Implementation Status by Phase

| Phase | Feature                         | Status              |
|-------|---------------------------------|---------------------|
| 1     | Setup, Auth, Dashboard UI       | ✅ Implemented       |
| 2     | Lead Management, CSV, Duplicates| ✅ Implemented       |
| 3     | Buyer Discovery APIs            | ✅ Implemented (requires API keys) |
| 4     | Email Validation                | ✅ Implemented       |
| 5     | Gemini AI Classification        | ✅ Implemented (requires API key) |
| 6     | Gmail OAuth & Campaigns         | ✅ Implemented (requires OAuth credentials) |
| 7     | Analytics & Polish              | ✅ Implemented       |

---

## Notes on External Integrations

- **Google Places / Custom Search**: Discovery returns empty results when API keys are missing. Manual CSV import is always available as a fallback.
- **Gemini AI**: Classification returns a "not configured" status when the API key is absent. Leads can still be manually classified.
- **Gmail OAuth**: Email sending is disabled until OAuth credentials are configured and the user completes the OAuth flow.
- **No data is ever fabricated**. All leads must come from real API responses, CSV imports, or manual entry.
