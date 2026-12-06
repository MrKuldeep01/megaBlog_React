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

Detailed component/data-flow reference: `docs/ARCHITECTURE.md`; flow diagrams: `docs/FLOW.md`.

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
    client.js           request() — single entry point; interceptor chains; GET dedupe
    interceptors.js      default interceptors (JSON/FormData, ApiError, 401 event, dev timing)
    errors.js            ApiError(.status, .message), isAbortError
    authEvents.js        onUnauthorized(fn) — app-level "session expired" signal
    dedupe.js            shares identical in-flight GETs, per-caller AbortSignal
    auth.service.js      AuthService — signup/login/logout/me
    posts.service.js     PostsService — post CRUD + paginated lists
    users.service.js     UsersService — public profile + posts, update profile, avatar upload/remove
    index.js             Barrel: { client, request, interceptors, ApiError, isAbortError, onUnauthorized, authService, postsService, usersService }
  api/cache/queryCache.js  generic query cache: memory + optional localStorage, invalidate/remove by key or prefix
  api/queries/           query definitions (key + fetcher + cache policy) per domain, clearUserCache()

  components/
    common/              Generic UI primitives: Button, Input, Select, Logo, Spinner, Container, Avatar ({ src, name, size: sm|md|lg, className })
    layout/              Header (avatar -> /account when signed in), Footer (product-only), Logout (app chrome)
    account/             AvatarUploader, ProfileForm, DeveloperCard (AccountPage pieces)
    auth/                LoginForm, SignupForm, AuthGuard (route protection)
    posts/                PostCard, PostGrid, PostForm, RichTextEditor, PostActions, AuthorBadge,
                          Comments, CommentForm, CommentItem, UserRepostsList
    index.js              Top-level barrel — re-exports every submodule's own index.js

  hooks/
    useAuthStatus.js      Wraps the (flat) auth selector — components never read state.status/state.userData directly
    useQuery.js           cached, abortable data fetching (stale-while-revalidate)
    useMutation.js        write calls with pending/error + cache invalidation
    useLoadMore.js        appends the next cursor page into a useQuery list
    useSession.js         signIn(user)/signOut(): Redux auth + user-scoped cache in one place
    useUpdateAccount.js   mutation for profile/avatar calls: seeds user:me, invalidates users:* + post lists

  pages/                 One route-level component per route, wired in routes/router.jsx
    HomePage.jsx, PostPage.jsx, LoginPage.jsx, SignupPage.jsx,
    AllPostsPage.jsx, AddPostPage.jsx, EditPostPage.jsx,
    ProfilePage.jsx (/u/:id, public), AccountPage.jsx (/account, guarded; /admin redirects here)

  routes/
    router.jsx            createBrowserRouter route tree (extracted out of main.jsx)

  store/
    index.js               configureStore setup
    slices/authSlice.js     auth slice: { status, userData }, login/logout actions

  utils/
    slug.js                 createSlug() — pure title -> slug helper
    storage.js              namespaced ("lafz:") localStorage: JSON, TTL, versioned, never throws
    emitter.js              createEmitter() — tiny pub/sub

  config/
    env.js                  Central config object reading import.meta.env.VITE_* vars

  App.jsx                  Root layout: Header/Outlet/Footer, bootstraps auth session on mount
  main.jsx                 ReactDOM root + Redux Provider + RouterProvider only

server/                  Express API, same layering (details: docs/ARCHITECTURE.md)
  config/env.js          only place that reads process.env
  db/connect.js          cached Mongoose connection (serverless-safe)
  models/                User (+ toPublic() own shape, toProfile() public shape), Post (+ toPublic())
  services/              auth (bcrypt/JWT), posts (CRUD + ownership), users (profiles, avatars), storage (Cloudinary)
  controllers/           thin req -> service -> JSON adapters
  routes/                /api/auth, /api/posts, /api/users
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
- **State management**: Redux Toolkit, one slice only (`auth`). Server data
  is not in Redux: pages read it with `useQuery(postQueries.x())` (see "Data
  fetching" below). The store's root reducer *is* the auth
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
- **Data fetching**: services only describe endpoints; `useQuery` + the
  query cache do caching. Cached data renders immediately and is refetched in
  the background when older than the query's `staleTime` or invalidated.
  Identical in-flight GETs share one request; requests abort on unmount/key
  change and never update state after that. Persisted to localStorage (with
  TTL): public post list, `user:me` profile summary, single posts (short TTL).
  User-specific keys start with `user:`; `useSession().signOut()` clears them
  (plus single posts). Mutations invalidate/seed keys (`invalidatePostLists()`,
  `setQueryData()`). Never store tokens client-side.
- **Auth bootstrap**: `App.jsx` reads `useQuery(authQueries.me())` (cached
  profile shows instantly, `/auth/me` always revalidates) and mirrors it into
  the Redux slice; it shows a spinner until Redux matches. It also listens to
  `onUnauthorized` (any 401 from an authed call) and signs out. Public pages
  stay visible to guests.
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
  client every service method throws an `ApiError` (`.status`, `.message`;
  status 0 = network). `useQuery`/`useMutation` expose it as `error`; aborts
  are ignored.
- New reads: add a service method that accepts `{ signal }`, then a query
  definition in `src/api/queries/` (key, fetcher, `staleTime`, optional
  `persist: { ttl }`). Put user-specific keys under `user:`. Persist only
  small, non-sensitive data.
- Lists: `GET /api/posts` and `/api/posts/mine` return summaries (no
  `content`, has `excerpt`) and are cursor-paginated (`?limit=` default 20,
  max 50, `?cursor=` -> `nextCursor`). Reuse `server/utils/pagination.js`.
- Interactions: `PUT|DELETE /api/posts/:slug/like|repost|bookmark`,
  `GET|POST /api/posts/:slug/comments`, `DELETE .../comments/:commentId`,
  `GET /api/users/:id/reposts`, `GET /api/bookmarks` (the viewer's saved posts: private
  "Saved" tab on their own profile, `SavedPostsList`) (`interactions.{routes,controller,service}.js`; models `Like`,
  `Repost`, `Bookmark` (private, no counter), `Comment`; counters on Post, `$inc` only on a real
  change). Post responses carry `author: { id, name, avatar }`, the three
  counts and `likedByMe/repostedByMe/bookmarkedByMe` (one `$in` query per page via
  `interactionsService.withViewerState`). On the client, change a post in
  every cache entry with `updateCachedPost(postId, updater)`
  (`api/queries/postCache.js`); `usePostReaction` / `useComments` build the
  optimistic updates on it. Components: `PostActions`, `Comments`,
  `AuthorBadge`, `UserRepostsList` (in `components/posts/`).
- Profiles: `/api/users/:id` (+ `/posts`) are public; `PATCH /api/users/me`,
  `PUT|DELETE /api/users/me/avatar` change the current user and return
  `{ user }`. On the client run them through `useUpdateAccount()`, which writes
  `user:me` (Redux follows via App.jsx) and invalidates `users:*` + post lists.
  User avatars are `{ url, publicId }` in Mongo; clients only ever get the URL.
