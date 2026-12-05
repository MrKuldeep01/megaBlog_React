# Lafz Diary (repo: megaBlog_React)

A personal/learning blog app branded **Lafz Diary** ("lafz" = word), live at
https://lafzdiary.vercel.app/ (formerly "Our Mini Media"). Branding lives in
`index.html` (title, meta/OG tags, icon links), `Header.jsx`, `Footer.jsx`,
`common/Logo.jsx` and `public/` (favicon.svg, favicon-16/32.png,
apple-touch-icon.png, og-image.png). Users sign up, log in, and create/edit/delete rich-text blog posts
with a featured image. Public (active) posts are visible on the home page to
everyone; a logged-in user's own posts show under "All Posts". Built from the
"Chai aur React" (Hitesh Choudhary) course project, then restructured into
feature-based submodules (see below).

Detailed component/data-flow reference: `docs/ARCHITECTURE.md`.

## Tech stack

- React 18 (Vite 5, `@vitejs/plugin-react`) — CRA-free, plain Vite setup
- React Router DOM 6 (`createBrowserRouter`, nested routes off `App`)
- Redux Toolkit 2 + React Redux 9 — single `auth` slice (no other slices)
- React Hook Form 7 — all forms (login, signup, post form)
- TinyMCE via `@tinymce/tinymce-react` — rich text editor for post content
- Own backend in `server/`: Express 5 + Mongoose 9 (MongoDB Atlas), bcryptjs +
  jsonwebtoken (httpOnly cookie auth), multer + Cloudinary (images). Runs as a
  Vercel serverless function (`api/index.js`). Replaced Appwrite (Dec 2026)
  after the Appwrite Cloud project was deleted.
- Tailwind CSS 3 (Inter font via Google Fonts) — neutral/professional palette
  (slate + a single indigo accent), no heavy custom theme
- `html-react-parser` — renders stored HTML content from TinyMCE
- Remix Icon (loaded via CDN `<link>` in `index.html`, not npm) for icons

No TypeScript (plain `.jsx`/`.js`).

## Running the project

```bash
npm install
npm run dev        # vite dev server (proxies /api -> localhost:5000)
npm run dev:server # Express API on :5000 (node --watch, reads root .env)
npm run build     # vite build -> dist/
npm run preview   # preview a production build
npm run lint      # eslint . --ext js,jsx --max-warnings 0 (clean)
```

Requires a `.env` at the repo root (gitignored). Names are listed in
`.env.example`: `VITE_TINYMCE_KEY` (+ optional `VITE_API_URL`) for the
frontend; `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLOUDINARY_*` for the
server. The same server vars must be set in Vercel project settings.

Do not commit `.env` or print its values; treat them as secrets even though
they are client-side.

## Folder structure (feature-based submodules)

```
src/
  api/backend/          HTTP client for our API — one file per responsibility (SRP)
    client.js           request() fetch wrapper: cookie, JSON/FormData, throws Error(message)
    auth.service.js      AuthService — signup/login/logout/me
    posts.service.js     PostsService — post CRUD (image goes with the post as multipart)
    index.js             Barrel: { authService, postsService }

  components/
    common/              Generic UI primitives: Button, Input, Select, Logo, Spinner, Container
    layout/              Header, Footer, Logout (app chrome)
    auth/                LoginForm, SignupForm, AuthGuard (route protection)
    posts/                PostCard, PostForm, RichTextEditor
    index.js              Top-level barrel — re-exports every submodule's own index.js

  hooks/
    useAuthStatus.js      Wraps the (flat) auth selector — components never read state.status/state.userData directly

  pages/                 One route-level component per route, wired in routes/router.jsx
    HomePage.jsx, PostPage.jsx, LoginPage.jsx, SignupPage.jsx,
    AllPostsPage.jsx, AddPostPage.jsx, EditPostPage.jsx, AdminPage.jsx

  routes/
    router.jsx            createBrowserRouter route tree (extracted out of main.jsx)

  store/
    index.js               configureStore setup
    slices/authSlice.js     auth slice: { status, userData }, login/logout actions

  utils/
    slug.js                 createSlug() — pure title -> slug helper

  config/
    env.js                  Central config object reading import.meta.env.VITE_* vars

  App.jsx                  Root layout: Header/Outlet/Footer, bootstraps auth session on mount
  main.jsx                 ReactDOM root + Redux Provider + RouterProvider only

server/                  Express API, same layering (details: docs/ARCHITECTURE.md)
  config/env.js          only place that reads process.env
  db/connect.js          cached Mongoose connection (serverless-safe)
  models/                User, Post (+ toPublic() = client shape)
  services/              auth (bcrypt/JWT), posts (CRUD + ownership), storage (Cloudinary)
  controllers/           thin req -> service -> JSON adapters
  routes/                /api/auth, /api/posts
  middleware/            attachUser/requireAuth, upload (multer), errorHandler
  utils/httpError.js     HttpError(status, message)
  app.js / index.js      Express app / local listener
api/index.js             Vercel function entry (vercel.json rewrites /api/* here)
```

Each `components/<submodule>/index.js` is that submodule's public API; the
top-level `components/index.js` just re-exports them (`export * from "./common"`,
etc.), so pages keep importing from `"../components"`.

## Architecture notes

- **Routing**: `src/routes/router.jsx`, `createBrowserRouter`. All routes are
  children of `App` (shared Header/Outlet/Footer). Protected routes are
  wrapped in `<AuthGuard>` (`src/components/auth/AuthGuard.jsx`), which
  redirects based on the `authentication` prop vs. auth status from
  `useAuthStatus()`.
- **State management**: Redux Toolkit, one slice only (`auth`). No slice per
  post/list — pages fetch posts directly via `postsService` in `useEffect`
  and hold them in local `useState`. The store's root reducer *is* the auth
  reducer (state is flat: `state.status` / `state.userData`, not nested under
  `state.auth`) — this quirk is now isolated behind `useAuthStatus()` so
  components don't depend on it directly.
- **Backend**: our Express API under `/api` (same origin on Vercel; Vite
  proxies it in dev). The frontend reaches it only through
  `src/api/backend/*.service.js`. Ownership is enforced on the server: only
  the author can update/delete, private posts are 404 to everyone else, and
  `/posts/mine` filters by the cookie's user.
- **Images**: optional, sent with the post as multipart `image` (images only,
  4 MB max — Vercel's body limit is 4.5 MB). The server uploads to Cloudinary,
  stores `{ url, publicId }`, deletes the old image on replace and on post
  delete. The client only ever sees `post.image` (URL or `null`).
- **Slugs**: unique per post and used in URLs (`/post/:slug`). `createSlug()`
  truncates to 12 chars, so collisions are likely — the server returns 409
  and `PostForm` shows the message.
- **Auth bootstrap**: `App.jsx` calls `authService.getCurrentUser()` once on
  mount and dispatches `login`/`logout` accordingly, showing a spinner until
  it resolves. It no longer force-redirects logged-out visitors to `/login`
  — public pages (Home, a post) must stay visible to guests.
- **Forms**: `react-hook-form` throughout. Custom `Input`/`Select` use
  `forwardRef` so RHF's `register` attaches directly.
- **Rich text**: `RichTextEditor.jsx` wraps TinyMCE in an RHF `Controller`;
  content is stored as an HTML string in MongoDB and rendered via
  `html-react-parser` inside a `.post-content` typography block (see
  `src/index.css`).
- **Styling**: Tailwind utility classes, neutral slate palette + indigo
  accent, Inter font. No CSS modules, no design-token layer beyond a small
  `.post-content` block for parsed HTML.

## Conventions / working in this repo

- New API calls: add a route → controller → service on the server, and a
  method on the matching `src/api/backend/` service. Keep each single-purpose;
  business rules live in `server/services/`, not controllers.
- Read auth state through `useAuthStatus()`, not `useSelector(state => state.status)`
  directly — it's the one place that knows the store's flat shape.
- New shared components go through their submodule's `index.js`
  (`common`/`layout`/`auth`/`posts`); import from `"../components"` in pages.
- Page components live in `src/pages/`, named `*Page.jsx`, and are wired into
  `src/routes/router.jsx` manually — there's no file-based routing.
- Config/env access goes through `src/config/env.js`, not raw
  `import.meta.env.*` in components.
- Errors: the server throws `HttpError` and replies `{ message }`. On the
  client, write calls (`login`, `createAccount`, `createPost`, `updatePost`)
  throw so forms can show the message; read calls catch, log and return
  `null`/`false`.
