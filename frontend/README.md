# SocialMediaApp Frontend

Responsive React + Vite client for the SocialMediaApp Node/Express API. The frontend lives in this directory so the backend package and its dependencies remain separate.

## Run locally

1. Start the backend from the repository root with `npm run start:dev` (default API origin: `http://localhost:3000`).
2. In this directory, run `npm install` once, then `npm run dev`.
3. Open the Vite URL (normally `http://localhost:5173`). The backend's default `CORS_ORIGINS` already allows that origin.
4. To use a different API host, copy `.env.example` to `.env.local`, set `VITE_API_BASE_URL`, and restart Vite. Never place backend secrets in a `VITE_` variable.

## Screens and API contracts

- `/login`, `/signup`: `POST /auth/login` and `POST /auth/signup`; JWT is kept in browser local storage and sent as `Authorization: Bearer …`.
- `/`: authenticated following feed via `GET /blog/feed?page=&limit=`.
- `/search`: text-post and user search via `GET /blog/search` and `GET /user/search`.
- `/profile/:id`: profile, counts, posts, follow/unfollow, and owner-only first-name/DOB update via the existing user/blog routes.
- `/profile/:id/connections?tab=followers|following`: relationship lists with server pagination. The list response does not provide each row's `isFollowing` state, so this view links to the profile rather than inventing a relationship state.
- `/post/:id`: post detail, likes, paginated comments, comment creation, owner edit/delete, and authorized delete.
- `/create`: creates text posts using only `title` and `content`.
- `/notifications`: list, unread count in navigation, mark-one-read, and mark-all-read.

All list paging follows `pagination.page` and `pagination.totalPages` returned by the API. The user-list API does not return age or viewer follow status. The backend has no profile-avatar or post-media fields, so the UI uses generated initials and text-only posts; no fabricated media metadata is sent.

The interface defaults to Arabic/RTL. Use the language control to switch to English/LTR. Desktop and mobile share the same React views and adapt via CSS breakpoints rather than duplicating the page count.
