# SabhaVerse

### A Digital Sabha for Thoughtful Exchange

**SabhaVerse** is a community platform for exploring Indian Knowledge Systems and a wider range of ideas through posts, threaded conversations, structured debates, and AI-assisted discovery and writing.

Share a perspective, ask a question, challenge an argument respectfully, and learn from the community.

**[Visit the live application →](https://sabhaverse.vercel.app/)** · [Backend API](https://sabhaverse-main.onrender.com/)

---

## Overview

Social platforms are built for sharing, but meaningful discussion can get lost in fast-moving feeds. SabhaVerse is designed around the idea of a **digital sabha**: a place where people can publish considered ideas, respond to one another, and examine different sides of a question.

The application brings together community publishing, structured debate spaces, and AI tools in one responsive web experience.

## Features

### Community discussions
- Create, read, edit, and delete posts.
- Organise posts and debates by knowledge category.
- Search posts by title or content.
- Filter, sort, and paginate post and debate listings.
- Open individual discussion pages with author and contribution details.

### Structured debates
- Create debates with a proposition, description, and category.
- Participate through role-labelled replies: **Proponent**, **Opponent**, or **Neutral**.
- Explore replies in the context of the original debate.

### Community participation
- Upvote posts, comments, and debates.
- Build reputation through community participation.
- Save posts to revisit later.
- View posts and comments you've liked.
- Add threaded comments and nested replies to posts.
- Edit or delete your own content, with ownership checks enforced by the backend.

### Sabha AI

SabhaVerse includes AI features powered by the Groq API:

- **Sabha AI:** a conversational assistant for exploring concepts and questions.
- **Discussion Intelligence:** analyses a post or debate together with available community contributions and returns a structured analysis.
- **AI Writing Companion:** helps draft or refine post titles, post content, debate propositions, descriptions, and possible perspectives.

AI endpoints require authentication and are rate-limited. AI suggestions are optional; they do not publish or change a user's content automatically.

### Personalisation and experience
- User registration and login with JWT-based authentication.
- Profile and account settings pages.
- Light, dark, and system theme support.
- Responsive layouts for desktop and smaller screens.

---

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router, Axios |
| UI and styling | Bootstrap 5, Bootstrap Icons, custom CSS |
| Backend | Node.js, Express 5 |
| ORM | Prisma 6 |
| Database | TiDB Cloud (MySQL-compatible) |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| AI integration | Groq SDK; configurable model via `GROQ_MODEL` |
| Frontend hosting | Vercel |
| Backend hosting | Render |

## Architecture

```mermaid
flowchart LR
    A[React frontend<br/>Vercel] -->|HTTPS / JSON API| B[Express API<br/>Render]
    B --> C[Prisma ORM]
    C --> D[(TiDB Cloud)]
    B -->|AI requests| E[Groq API]
```

The React application communicates with the Express API through Axios. The API uses Prisma to access the TiDB database. Protected routes validate JWTs, and AI requests are sent to Groq from the backend so the provider key is not exposed in the browser.

## Repository structure

```text
sabhaverse/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── index.js
│   └── package.json
├── public/
├── src/
│   ├── components/
│   │   ├── ai/
│   │   ├── auth/
│   │   ├── debates/
│   │   ├── layout/
│   │   └── posts/
│   ├── context/
│   ├── pages/
│   ├── services/
│   └── styles/
├── package.json
└── README.md
```

## Getting started locally

### Prerequisites

- Node.js and npm
- A MySQL-compatible database (the deployed project uses TiDB Cloud)
- A Groq API key to use Sabha AI features

### 1. Clone the repository

```bash
git clone https://github.com/AgrimaOjha/sabhaverse.git
cd sabhaverse
```

### 2. Install frontend dependencies

From the repository root:

```bash
npm install
```

### 3. Configure the frontend

Create a `.env.local` file in the repository root:

```env
REACT_APP_API_URL=http://localhost:3000
```

`REACT_APP_API_URL` is the backend base URL. Do not add `/api` to the end; API service paths already include it.

### 4. Install backend dependencies

```bash
cd backend
npm install
```

The backend `postinstall` script generates the Prisma client.

### 5. Configure the backend

Create `backend/.env`:

```env
DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/DATABASE?sslaccept=strict"
JWT_SECRET="replace-with-a-long-random-secret"
GROQ_API_KEY="your-groq-api-key"
GROQ_MODEL="openai/gpt-oss-120b"
FRONTEND_URL="http://localhost:3001,https://sabhaverse.vercel.app"
```

- Set `DATABASE_URL` to the connection string generated for your own TiDB/MySQL database. For TiDB Cloud, use the connection details and TLS parameters provided by TiDB.
- Use a unique, strong value for `JWT_SECRET`.
- `GROQ_API_KEY` is required for AI features. `GROQ_MODEL` is optional; the backend has a default model if it is omitted.
- `FRONTEND_URL` is a comma-separated list of allowed frontend origins. Add your local and deployed frontend origins as needed.
- `PORT` is optional locally (the backend defaults to `3000`). Hosting platforms such as Render provide their own `PORT` value.

**Never commit `.env`, `.env.local`, database credentials, JWT secrets, or API keys.** The repository's `.gitignore` excludes environment files.

### 6. Prepare a new development database

If you are connecting a **new, empty development database**, run this from the `backend` directory:

```bash
npx prisma db push
```

This synchronises the Prisma schema with that database. Review the proposed changes carefully and back up any database containing data before applying schema changes. Do not run this casually against the production database.

### 7. Start the backend

In the `backend` directory:

```bash
npm run dev
```

The API runs on `http://localhost:3000` by default.

### 8. Start the frontend

Open a second terminal at the repository root:

```bash
npm start
```

The React development server starts locally. If port `3000` is already occupied by the backend, Create React App may prompt to use another port (for example, `3001`). Keep the frontend origin consistent with `FRONTEND_URL` in the backend environment.

---

## API overview

All API routes are prefixed with `/api`. Routes marked **Auth** require a valid JWT in the `Authorization: Bearer <token>` header.

| Area | Method | Endpoint | Access |
|---|---|---|---|
| Authentication | `POST` | `/api/auth/register` | Public |
| Authentication | `POST` | `/api/auth/login` | Public |
| Authentication | `GET` | `/api/auth/me` | Auth |
| Posts | `GET` | `/api/posts` | Public |
| Posts | `GET` | `/api/posts/:id` | Public; optional auth context |
| Posts | `POST` | `/api/posts` | Auth |
| Posts | `PUT` | `/api/posts/:id` | Auth; owner only |
| Posts | `DELETE` | `/api/posts/:id` | Auth; owner only |
| Posts | `POST` | `/api/posts/:id/upvote` | Auth |
| Posts | `GET` | `/api/posts/liked` | Auth |
| Comments | `POST` | `/api/comments` | Auth |
| Comments | `PUT` | `/api/comments/:id` | Auth; owner only |
| Comments | `DELETE` | `/api/comments/:id` | Auth; owner only |
| Comments | `POST` | `/api/comments/:id/upvote` | Auth |
| Comments | `GET` | `/api/comments/liked` | Auth |
| Debates | `GET` | `/api/debates` | Public |
| Debates | `GET` | `/api/debates/:id` | Public |
| Debates | `POST` | `/api/debates` | Auth |
| Debates | `PUT` | `/api/debates/:id` | Auth; owner only |
| Debates | `DELETE` | `/api/debates/:id` | Auth; owner only |
| Debates | `POST` | `/api/debates/:debateId/replies` | Auth |
| Debates | `POST` | `/api/debates/:id/upvote` | Auth |
| Saved posts | `GET` | `/api/saved-posts` | Auth |
| Saved posts | `POST` | `/api/saved-posts/:postId` | Auth |
| Saved posts | `DELETE` | `/api/saved-posts/:postId` | Auth |
| Sabha AI | `POST` | `/api/ai/chat` | Auth; rate-limited |
| AI Writing Companion | `POST` | `/api/ai/writing` | Auth; rate-limited |
| Discussion Intelligence | `POST` | `/api/ai/analyze/post/:id` | Auth; rate-limited |
| Discussion Intelligence | `POST` | `/api/ai/analyze/debate/:id` | Auth; rate-limited |

The AI rate limiter currently allows up to 20 requests per 10-minute window per client for the AI router.

## Deployment

### Frontend — Vercel

- Import the GitHub repository into Vercel.
- Use the repository root as the frontend root directory.
- Framework preset: **Create React App**.
- Build command: `npm run build`.
- Output directory: `build`.
- Add the environment variable `REACT_APP_API_URL` with the deployed backend base URL (for example, `https://your-backend.onrender.com`). Do not append `/api`.
- Redeploy after changing frontend environment variables; Create React App reads them at build time.

### Backend — Render

- Create a Web Service from the same GitHub repository.
- Root directory: `backend`.
- Build command: `npm install`.
- Start command: `npm start`.
- Configure `DATABASE_URL`, `JWT_SECRET`, and `GROQ_API_KEY`; optionally configure `GROQ_MODEL` and `FRONTEND_URL`.
- Keep the frontend origins in `FRONTEND_URL` in sync with the domains from which the browser will call the API.

### Database — TiDB Cloud

The backend uses Prisma with the MySQL datasource provider. Configure `DATABASE_URL` using the connection string and TLS settings supplied by your TiDB Cloud cluster. Keep the connection string only in the hosting provider's environment settings and local environment files.

---

## Security notes

- Passwords are hashed with bcrypt before being stored.
- Authenticated endpoints use JWT verification middleware.
- Post, debate, and comment edit/delete operations enforce author ownership in the backend.
- AI endpoints are authenticated and rate-limited.
- Secrets and database credentials must remain in environment variables and must never be committed to Git.

## Roadmap

Potential areas for future development include:

- Image uploads for posts and debates.
- In-app notifications and unread notification counts.
- A personalised activity feed.
- Expanded automated tests and observability.

## Contributing

Contributions, bug reports, and thoughtful feature suggestions are welcome. For significant changes, open an issue first to discuss the proposed approach. Keep changes focused and avoid committing secrets, generated build output, or dependency directories.

## Author

**Agrima Ojha** — [GitHub](https://github.com/AgrimaOjha)

---

<p align="center">
  <strong>SabhaVerse</strong><br />
  Discover. Discuss. Contribute.
</p>
