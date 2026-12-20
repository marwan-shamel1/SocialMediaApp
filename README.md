# SocialMediaApp

A full-stack social media application built with **Node.js (ES modules)**, **Express 5**, **MySQL/MariaDB** (`mysql2/promise` pool), **Socket.IO**, and a **React 19 + Vite** frontend (bilingual Arabic/English with RTL/LTR support).

## Features

- **Authentication & Security:** JWT (`HS256`) authentication, `bcryptjs` password hashing, `helmet` security headers, `cors` origin allowlisting, auth rate limiting (10 requests per 15 minutes per IP on `/auth/signup` and `/auth/login`), and centralized JSON error handling.
- **User Profiles & Media:** Public profiles with follower/following counts, self-service profile updates (`firstName`, `DOB`), account deletion with media cleanup, and avatar/cover image uploads (`multer` + magic-byte validation for JPEG, PNG, and WebP).
- **Blogs & Feed:** Full blog CRUD with ownership enforcement, paginated blog listing, search, user-specific blog lists, and a personalized following feed (`isLiked`, `likesCount`, `commentsCount`).
- **Social Interactions:** Idempotent likes/unlikes, paginated comments with author/post-owner deletion rules, and follow/unfollow with self-follow prevention.
- **Notifications:** Follow, like, and comment notifications with unread count and mark-as-read endpoints.
- **Real-Time Direct Chat:** Direct messaging over **Socket.IO** with message persistence, cursor-based history pagination, presence, and typing indicators.

## Project Structure

- `src/` — Express 5 API, MySQL connection pool, SQL migrations (`src/DB/migrations/`), modules (`auth`, `user`, `blog`, `notification`, `chat`), and Socket.IO server.
- `frontend/` — React 19 + Vite SPA (`frontend/vercel.json` included for SPA routing).
- `tests/` — Automated `node --test` suites covering security middleware, end-to-end social flows, and chat validation/integration.

## Local Setup

### 1. Backend

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your database credentials and `JWT_SECRET`.
3. Create the `blogapp` database in MySQL/MariaDB and run all SQL migrations in `src/DB/migrations/` in order:
   - `000_create_users_blogs.sql`
   - `001_create_likes_comments.sql`
   - `002_create_follows.sql`
   - `003_create_notifications.sql`
   - `004_add_user_profile_image_keys.sql`
   - `005_create_chat_messages.sql`
4. Start the development server:
   ```bash
   npm run start:dev
   ```
   *(The server verifies database connectivity before listening on `PORT`.)*

### 2. Frontend

1. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Optionally configure `frontend/.env` with `VITE_API_BASE_URL` (defaults to `http://localhost:3000`).

### 3. Tests

Run the backend test suite (requires a running MySQL/MariaDB instance with the migrations applied):
```bash
npm test
```

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `JWT_SECRET` | Strong random secret for signing JWTs (at least 32 bytes). |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL/MariaDB connection settings. |
| `DB_CONNECTION_LIMIT` | Connection pool size (default `10`). |
| `PORT` | HTTP server port (default `3000`). |
| `CORS_ORIGINS` | Comma-separated allowed origins (default `http://localhost:5173,http://127.0.0.1:5173`). |
| `JSON_BODY_LIMIT` | Maximum JSON request body size (default `1mb`). |
| `UPLOAD_DIR` | Directory for uploaded profile images (default `./uploads/profile`). |
| `TRUST_PROXY` | Set to `1` behind a reverse proxy (e.g. Railway) so rate limiting uses the client IP. |

## API Reference

Protected routes require `Authorization: Bearer <accessToken>`. Routes marked with optional auth accept requests without a token and enrich the response (e.g. `isLiked`, `isFollowing`) when a valid token is provided, returning `401` if a malformed/expired token is sent.

### Health

- `GET /health` — Verifies server and database pool connectivity (`200` or `503`).

### Authentication

- `POST /auth/signup` — Create an account (`firstName`, `middleName`, `lastName`, `email`, `password`, `confirmpassword`).
- `POST /auth/login` — Authenticate and receive `accessToken` + safe user data (`email`, `password`).

### Users, Profiles & Follows

- `GET /user/search?searchKey=<text>&page=1&limit=10` — Paginated user search.
- `GET /user/:id/profile` — Public profile, follower/following counts, avatar/cover URLs, and `isFollowing` (optional auth).
- `GET /user/:id/blogs?page=1&limit=10` — User's blogs (optional auth).
- `GET /user/me/blogs?page=1&limit=10` — Current user's blogs (auth required).
- `PUT /user/me/avatar` — Upload avatar image (`multipart/form-data`, field `image`, JPEG/PNG/WebP up to 2 MB, auth required).
- `PUT /user/me/cover` — Upload cover image (`multipart/form-data`, field `image`, JPEG/PNG/WebP up to 5 MB, auth required).
- `GET /media/profile/<filename>` — Serves uploaded profile media.
- `PATCH /user/:id` — Update own `firstName` and/or `DOB` (auth required).
- `DELETE /user/:id` — Delete own account and associated uploaded media (auth required).
- `POST /user/:id/follow` / `DELETE /user/:id/follow` — Follow or unfollow a user (auth required).
- `GET /user/:id/followers?page=1&limit=10` / `GET /user/:id/following?page=1&limit=10` — Paginated follow lists.

### Blogs, Feed & Interactions

- `POST /blog/create` — Create a blog (`title`, `content`, auth required).
- `GET /blog/list?page=1&limit=10` — Paginated blog list (optional auth).
- `GET /blog/search?searchKey=<text>&page=1&limit=10` — Paginated blog search (optional auth).
- `GET /blog/feed?page=1&limit=10` — Paginated feed of followed users' blogs (auth required).
- `GET /blog/:id` — Single blog details (optional auth).
- `PATCH /blog/:id` / `DELETE /blog/:id` — Update or delete own blog (auth required).
- `POST /blog/:id/like` / `DELETE /blog/:id/like` — Like or unlike a blog (auth required).
- `GET /blog/:id/likes?page=1&limit=10` — Paginated likes list for a blog.
- `GET /blog/:id/comments?page=1&limit=10` — Paginated comments for a blog.
- `POST /blog/:id/comments` — Create a comment (`content`, auth required).
- `PATCH /blog/comments/:commentId` — Edit own comment (`content`, auth required).
- `DELETE /blog/comments/:commentId` — Delete comment as comment author or blog author (auth required).

### Notifications (Auth Required)

- `GET /notification/list?page=1&limit=10` — Current user's notifications.
- `GET /notification/unread-count` — Unread notifications count.
- `PATCH /notification/:id/read` — Mark a single notification as read.
- `PATCH /notification/read-all` — Mark all notifications as read.

### Direct Chat (Auth Required)

- `GET /chat/conversations` — List active conversations.
- `GET /chat/:userId/messages?limit=50&before=<messageId>` — Cursor-paginated direct message history.
- **Socket.IO:** Connects to the backend origin with JWT authentication for real-time messaging, presence, and typing indicators.

## Deployment (Railway + Vercel)

- **Backend + MySQL on Railway:** Recommended for persistent Express + Socket.IO connections. Apply all migrations (`000`–`005`), set `TRUST_PROXY=1`, attach a persistent **Volume** and set `UPLOAD_DIR` (e.g. `/data/uploads/profile`) so uploaded images persist across deploys, and set `CORS_ORIGINS` to your Vercel frontend URL.
- **Frontend on Vercel:** Import the repository with **Root Directory** set to `frontend`, framework preset **Vite**, and set `VITE_API_BASE_URL` to your Railway backend URL.
