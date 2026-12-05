# Architecture reference

Detailed companion to the root `CLAUDE.md`. Every claim below is traced to
specific files in this repo as of the current commit (post feature-module
restructure).

## 1. Routing table

Defined in `src/routes/router.jsx` via `createBrowserRouter`. All routes nest
under `App` (`src/App.jsx`), which renders `<Header />`, `<Outlet />` (inside
a `<main>`), `<Footer />`.

| Path | Element | Guarded by `AuthGuard`? |
|---|---|---|
| `/` | `pages/HomePage.jsx` | no |
| `/login` | `pages/LoginPage.jsx` → `components/auth/LoginForm.jsx` | yes, `authentication={false}` (redirects away if already logged in) |
| `/signup` | `pages/SignupPage.jsx` → `components/auth/SignupForm.jsx` | yes, `authentication={false}` |
| `/all-posts` | `pages/AllPostsPage.jsx` | yes, `authentication` (default true) |
| `/add-post` | `pages/AddPostPage.jsx` | yes, `authentication` |
| `/edit-post/:slug` | `pages/EditPostPage.jsx` | yes, `authentication` |
| `/post/:slug` | `pages/PostPage.jsx` | no (public) |
| `/admin` | `pages/AdminPage.jsx` | no (page itself guards by checking `user` truthiness via `useAuthStatus()`) |

`AuthGuard` is `src/components/auth/AuthGuard.jsx`. It reads
`useAuthStatus().isAuthenticated`, and on mismatch with the `authentication`
prop, `navigate("/login")` or `navigate("/")`. While resolving, it renders a
`Spinner`.

`/admin` is NOT wrapped in `AuthGuard` in the router — it only guards itself
at render time (`if (!user) return null`), so an unauthenticated visit
renders nothing rather than redirecting.

## 2. Module layout

### Frontend (`src/`)

- `src/api/backend/` — HTTP client for our own API, one file per
  responsibility: `client.js` (`request()` fetch wrapper: sends the auth
  cookie, JSON or `FormData` bodies, throws `Error(message)` on non-2xx),
  `auth.service.js` (`AuthService`), `posts.service.js` (`PostsService`).
  Barrel: `index.js` exports `{ authService, postsService }`. There is no
  frontend storage service — images travel with the post request.
- `src/components/common/` — generic UI primitives, no app/domain knowledge:
  `Button`, `Input`, `Select`, `Logo`, `Spinner`, `Container`, `ImageFallback`.
- `src/components/layout/` — app chrome: `Header`, `Footer`, `Logout`.
- `src/components/auth/` — `LoginForm`, `SignupForm`, `AuthGuard`.
- `src/components/posts/` — `PostCard`, `PostForm`, `RichTextEditor`.
- `src/hooks/useAuthStatus.js` — auth selector wrapper.
- `src/utils/slug.js` — `createSlug(title)`, pure function.
- `src/pages/` — one route-level component per route (`*Page.jsx`).
- `src/store/` — `index.js` (store setup), `slices/authSlice.js`.
- `src/routes/router.jsx` — the route tree.
- `src/config/env.js` — `apiUrl` (`VITE_API_URL`, default `/api`) and
  `tinymcekey` (`VITE_TINYMCE_KEY`).

### Backend (`server/` + `api/`)

Express 5 + Mongoose (MongoDB Atlas) + Cloudinary, layered the same way as
the frontend (one responsibility per file, barrels per folder):

- `server/config/env.js` — the only place that reads `process.env`.
- `server/db/connect.js` — cached Mongoose connection (reused across warm
  serverless invocations).
- `server/models/` — `user.model.js` (`passwordHash` is `select: false`),
  `post.model.js` (`POST_STATUS`, unique `slug`, `author` ref,
  `image: { url, publicId }`). Each model has `toPublic()` — the only shape
  ever sent to the client.
- `server/services/` — business logic: `auth.service.js` (bcrypt, JWT),
  `posts.service.js` (CRUD + ownership + slug uniqueness),
  `storage.service.js` (Cloudinary upload/delete).
- `server/controllers/` — thin HTTP adapters (read `req`, call a service,
  send JSON).
- `server/routes/` — `auth.routes.js`, `posts.routes.js`, `index.js`
  (mounted at `/api`).
- `server/middleware/` — `auth.js` (`attachUser`, `requireAuth`),
  `upload.js` (multer, single optional `image`, 4 MB, images only),
  `errorHandler.js` (errors → `{ message }`).
- `server/utils/httpError.js` — `HttpError(status, message)`, thrown by
  services.
- `server/app.js` — the Express app; `server/index.js` runs it locally,
  `api/index.js` exports it as the Vercel serverless function.

## 3. API

All responses are JSON; errors are `{ message }` with a proper status.
Auth is a JWT in an httpOnly `token` cookie (7 days, `SameSite=Lax`,
`Secure` in production).

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/health` | — | `{ ok: true }` |
| POST | `/api/auth/signup` | — | `{ name, email, password }` → `{ user }`, sets cookie; 409 duplicate email |
| POST | `/api/auth/login` | — | `{ email, password }` → `{ user }`, sets cookie; 401 bad credentials |
| POST | `/api/auth/logout` | — | clears cookie |
| GET | `/api/auth/me` | optional | `{ user }` or `{ user: null }` |
| GET | `/api/posts` | — | active posts, newest first |
| GET | `/api/posts/mine` | required | the caller's posts, any status |
| GET | `/api/posts/:slug` | optional | 404 if missing, or private and not the author |
| POST | `/api/posts` | required | multipart: `title, slug, content, status, image?`; 409 slug taken |
| PUT | `/api/posts/:slug` | author | same fields; can rename slug; new image replaces + deletes old |
| DELETE | `/api/posts/:slug` | author | also deletes the Cloudinary image |

Public shapes: user `{ id, name, email, createdAt }`; post `{ id, slug,
title, content, status, author, image, createdAt, updatedAt }` (`image` is a
URL or `null`, `author` is the user id).

## 4. Data flow in the UI

- **Create/Edit** (`PostForm.jsx`): RHF form (title, slug auto-derived via
  `createSlug()` until edited, TinyMCE content, Public/Private toggle,
  click-to-upload image with local object-URL preview). Submit calls
  `postsService.createPost(data)` or `updatePost(post.slug, data)`, which
  send one multipart request; the server uploads the image. These two
  methods **throw**, and the form shows the message (slug taken, image too
  big, ...). On success it navigates to `/post/<slug>`.
- **EditPostPage** loads the post and redirects non-authors to the post page
  (the server also returns 403).
- **HomePage** → `listPosts()` (public). **AllPostsPage** / **AdminPage** →
  `listMyPosts()` (filtered on the server, so other users' private posts
  never reach the browser).
- **PostPage** → `getPost(slug)`; shows `post.image` directly (click opens
  the full image), renders `parse(post.content)` in `.post-content`.
  Edit/Delete show when `post.author === user.id`; delete removes the image
  server-side.
- **Auth**: `App.jsx` calls `authService.getCurrentUser()` (`/auth/me`) once
  on mount and dispatches `login`/`logout`. `LoginForm`/`SignupForm` call
  `login`/`createAccount` (these throw; the form shows `error.message`).
  Route protection is `AuthGuard`'s job.
- Read-only service methods (`getPost`, `list*`, `deletePost`,
  `getCurrentUser`) catch and log, returning `false`/`null`.

## 5. State management (Redux Toolkit)

**Store** (`src/store/index.js`): `configureStore({ reducer: authReducer })`
where `authReducer` is the default export of `slices/authSlice.js` — the
**auth reducer is the entire root reducer**, not namespaced under
`state.auth`. Components no longer read `state.status`/`state.userData`
directly; they call `useAuthStatus()` (`src/hooks/useAuthStatus.js`), which
is the one place that knows this flat shape:

```js
export function useAuthStatus() {
  const isAuthenticated = useSelector((state) => state.status);
  const user = useSelector((state) => state.userData);
  return { isAuthenticated, user };
}
```

**`store/slices/authSlice.js`**:
```js
initialState = { status: false, userData: null }
reducers: {
  login(state, action)  { state.status = true;  state.userData = action.payload.userData },
  logout(state)          { state.status = false; state.userData = null }
}
```
Both actions are dispatched with a payload shaped `{ userData }`, consumed
via `action.payload.userData`.

No slice/state exists for posts — post data is never put in Redux; pages
fetch through `postsService` in a `useEffect` and hold it in local `useState`.

## 6. Styling

Tailwind CSS 3, `theme.extend.fontFamily.sans` set to Inter (loaded via
Google Fonts in `index.html`) with a system-font fallback stack. Palette is
neutral slate + a single indigo accent (buttons, links, focus rings) — no
custom color tokens beyond that. `src/index.css` also defines a small
`.post-content` block that styles headings/lists/links/code/tables/images
inside parsed TinyMCE HTML, since the project doesn't depend on
`@tailwindcss/typography`. Icons remain Remix Icon via CDN stylesheet
(`<i className="ri-...">`), not an npm dependency.
