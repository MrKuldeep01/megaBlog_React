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
| `/u/:id` | `pages/ProfilePage.jsx` | no (public profile + public posts; `{/* REPOSTS_SLOT */}` marks where a Reposts tab goes) |
| `/account` | `pages/AccountPage.jsx` (`components/account/*`) | yes, `authentication` |
| `/admin` | `<Navigate to="/account" replace />` | via `/account` |

`AuthGuard` is `src/components/auth/AuthGuard.jsx`. It reads
`useAuthStatus().isAuthenticated`, and on mismatch with the `authentication`
prop, `navigate("/login")` or `navigate("/")`. While resolving, it renders a
`Spinner`.

`/admin` (the old profile page) now just redirects to `/account`. Logout lives
on the account page; the header shows the user's `Avatar` linking to `/account`.

## 2. Module layout

### Frontend (`src/`)

- `src/api/backend/` — HTTP client for our own API, one file per
  responsibility: `client.js` (`request()`, the single entry point, with
  registrable `interceptors.request` / `interceptors.response` chains and
  GET de-duplication), `interceptors.js` (defaults), `errors.js`
  (`ApiError`, `isAbortError`), `authEvents.js` (`onUnauthorized`),
  `dedupe.js`, `auth.service.js` (`AuthService`), `posts.service.js`
  (`PostsService`). Images travel with the post request.
- `src/api/cache/queryCache.js` — generic query cache (memory first,
  optional localStorage persistence, invalidate/remove by key or prefix).
- `src/api/queries/` — query definitions per domain (`postQueries`,
  `authQueries`, `userQueries`), key constants, `setQueryData`, `clearUserCache`.
- `src/components/common/` — generic UI primitives, no app/domain knowledge:
  `Button`, `Input`, `Select`, `Logo`, `Spinner`, `Container`, `ImageFallback`,
  `Avatar` (`{ src, name, size: "sm"|"md"|"lg", className }`; initial on indigo when no image).
- `src/components/layout/` — app chrome: `Header`, `Footer` (logo, tagline, Home/Write, ©), `Logout`.
- `src/components/account/` — `AvatarUploader` (pick → local preview → save; type/4 MB checks),
  `ProfileForm` (name + bio), `DeveloperCard` ("About the developer").
- `src/components/auth/` — `LoginForm`, `SignupForm`, `AuthGuard`.
- `src/components/posts/` — `PostCard`, `PostGrid`, `PostForm`, `RichTextEditor`.
- `src/hooks/` — `useAuthStatus` (auth selector wrapper), `useQuery`,
  `useMutation`, `useLoadMore`, `useSession`.
- `src/utils/` — `slug.js` (`createSlug`), `storage.js` (namespaced
  localStorage), `emitter.js` (`createEmitter`).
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
- `server/models/` — `user.model.js` (`passwordHash` is `select: false`;
  `bio` ≤ 160, `avatar: { url, publicId }`; `toPublic()` = own shape with
  email, `toProfile()` = public shape without it),
  `post.model.js` (`POST_STATUS`, unique `slug`, `author` ref,
  `image: { url, publicId }`). Each model has `toPublic()` — the only shape
  ever sent to the client.
- `server/services/` — business logic: `auth.service.js` (bcrypt, JWT),
  `posts.service.js` (CRUD + ownership + slug uniqueness),
  `users.service.js` (profiles, avatar upload/replace/remove, a user's public
  posts — reads `Post` read-only), `storage.service.js` (Cloudinary upload/delete).
- `server/controllers/` — thin HTTP adapters (read `req`, call a service,
  send JSON).
- `server/routes/` — `auth.routes.js`, `posts.routes.js`, `index.js`
  (mounted at `/api`).
- `server/middleware/` — `auth.js` (`attachUser`, `requireAuth`),
  `upload.js` (multer, single optional `image`, 4 MB, images only),
  `errorHandler.js` (errors → `{ message }`).
- `server/utils/` — `httpError.js` (`HttpError(status, message)`, thrown by
  services), `pagination.js` (`parsePageQuery`, `paginate` — newest-first
  keyset pagination on `createdAt, _id`), `text.js` (`htmlToText`,
  `toExcerpt`), `cacheControl.js` (`setPrivateCache`).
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
| GET | `/api/auth/me` | optional | `{ user }` or `{ user: null }`; `no-store` |
| GET | `/api/posts?limit&cursor` | — | active posts, newest first → `{ posts, nextCursor }`; public cache for guests |
| GET | `/api/posts/mine?limit&cursor` | required | the caller's posts, any status → `{ posts, nextCursor, total }`; `no-store` |
| GET | `/api/posts/:slug` | optional | 404 if missing, or private and not the author; public cache only for guests + active posts |
| POST | `/api/posts` | required | multipart: `title, slug, content, status, image?`; 409 slug taken |
| PUT | `/api/posts/:slug` | author | same fields; can rename slug; new image replaces + deletes old |
| DELETE | `/api/posts/:slug` | author | also deletes the Cloudinary image |
| GET | `/api/users/:id` | — | `{ user (profile), postCount (active posts) }`; 404 unknown/malformed id |
| GET | `/api/users/:id/posts?limit&cursor` | — | that user's active posts, newest first → `{ posts, nextCursor }` (summaries) |
| PATCH | `/api/users/me` | required | `{ name?, bio? }` (name 1–60, bio ≤ 160, trimmed) → `{ user }` |
| PUT | `/api/users/me/avatar` | required | multipart `image` → `{ user }`; old Cloudinary image deleted after save |
| DELETE | `/api/users/me/avatar` | required | clears avatar, deletes the Cloudinary image → `{ user }` |
| PUT / DELETE | `/api/posts/:slug/like` | required | idempotent → `{ liked, likesCount }`; active posts only (private: 404 non-author, 403 author) |
| PUT / DELETE | `/api/posts/:slug/repost` | required | idempotent → `{ reposted, repostsCount }`; same rules |
| PUT / DELETE | `/api/posts/:slug/bookmark` | required | private save, idempotent → `{ bookmarked }` (no count); same rules |
| GET | `/api/bookmarks?limit&cursor` | required | the viewer's saved active posts, newest first → `{ posts, nextCursor }` |
| GET | `/api/posts/:slug/comments?limit&cursor` | optional | newest first → `{ comments: [{ id, text, author, createdAt, canDelete }], nextCursor }` |
| POST | `/api/posts/:slug/comments` | required | `{ text }` (plain, trimmed, 1–1000) → 201 `{ comment, commentsCount }` |
| DELETE | `/api/posts/:slug/comments/:commentId` | comment or post author | → `{ commentsCount }`; 403 otherwise |
| GET | `/api/users/:id/reposts?limit&cursor` | — | active posts the user reposted, newest repost first → `{ posts, nextCursor }` |

Public shapes: user `{ id, name, email, avatar, bio, createdAt }` (own; profile
shape omits `email`; `avatar` is a URL or `null`); post `{ id, slug,
title, excerpt, content, status, author, image, createdAt, updatedAt }`
(`image` is a URL or `null`) plus `likesCount, commentsCount, repostsCount,
likedByMe, repostedByMe, bookmarkedByMe`; `author` is `{ id, name, avatar }` (populated with
`AUTHOR_POPULATE` = `name avatar.url`, `server/utils/author.js`). List
endpoints send summaries: the same shape without `content`.

**Interactions** (`server/services/interactions.service.js`, routes in
`interactions.routes.js` mounted at the `/api` root): `Like`, `Repost` and
`Bookmark` (private: no Post counter)
(`{ post, user }`, shared `reaction.schema.js`, unique `{ post, user }` +
`{ user, createdAt: -1 }`), `Comment` (`{ post, author, text }`,
`{ post, createdAt: -1, _id: -1 }`). Post keeps denormalized
`likesCount/commentsCount/repostsCount`. Toggles insert and treat duplicate
key 11000 as "already there", or `deleteOne`; the counter is `$inc`ed only
when a doc was really created/deleted, and decrements are guarded with
`{ counter: { $gt: 0 } }`. `withViewerState(posts, viewerId)` adds
`likedByMe`/`repostedByMe`/`bookmarkedByMe` with one `distinct` + `$in` query per collection
per page (guests: false). Deleting a post deletes its likes, reposts,
bookmarks and comments.

**Pagination**: `limit` defaults to 20 (max 50); pass the previous
`nextCursor` as `cursor` (`null` = last page). Bad cursor → 400.
**Excerpt**: ~160 chars of plain text, set in a `pre("save")` hook; posts
saved before the field existed are backfilled once per warm instance on the
first list call. **Indexes**: `{ status, createdAt: -1, _id: -1 }` and
`{ author, createdAt: -1, _id: -1 }` (the old single `author_1` index, if
present in Atlas, is now redundant). **Cache-Control**: post responses are
`private, no-store` (they carry viewer-specific fields and Vercel's CDN does
not key on cookies); speed comes from the client cache.

## 4. Data flow in the UI

### API client (`src/api/backend/client.js`)

`request(path, { method, body, params, headers, signal, auth, dedupe })`
resolves to the parsed JSON body. Pipeline: request interceptors →
`fetch` (always `credentials: "include"`) → response interceptors. Defaults
(`interceptors.js`): `serializeBody` (plain object → JSON, `FormData` as is),
`parseJson`, `normalizeErrors` (non-2xx/unknown → `ApiError`; aborts stay
`AbortError`), `notifyUnauthorized` (401 with `auth !== false` →
`emitUnauthorized`, coalesced to one event per second), dev-only timing log.
Identical GETs in flight share one fetch (`dedupe.js`); each caller's
`signal` only cancels its own promise, and the fetch is aborted when every
caller has aborted.

### Query cache + hooks

- `queryCache` stores immutable entries `{ data, updatedAt, invalidated,
  persist }` by string key. Patterns ending in `:` match by prefix.
  Persisted entries live under `lafz:q:<key>` with a TTL and are hydrated
  lazily on first read. `invalidate()` keeps data (still shown) but marks it
  stale and makes mounted `useQuery`s refetch; `remove()` deletes.
- `useQuery(query)` subscribes via `useSyncExternalStore`, renders cached data
  at once, fetches when missing/stale/invalidated, aborts on unmount or key
  change.
- Query definitions (`src/api/queries/`): `postQueries.list()` (`posts:list`,
  stale 30 s, persisted 10 min), `postQueries.mine()` (`user:posts`, memory
  only, AllPostsPage), `postQueries.detail(slug)`
  (`posts:detail:<slug>`, stale 1 min, persisted 5 min; shared by PostPage
  and EditPostPage), `authQueries.me()` (`user:me`, stale 0, persisted 7 days),
  `userQueries.profile(id)` (`users:profile:<id>`, stale 1 min, persisted
  10 min), `userQueries.posts(id)` (`users:posts:<id>`, memory only),
  `interactionQueries.comments(slug)` (`posts:comments:<slug>`, memory,
  user-scoped because of `canDelete`), `interactionQueries.userReposts(id)`
  (`users:reposts:<id>`, memory).
- **Optimistic updates**: `updateCachedPost(postId, updater)`
  (`src/api/queries/postCache.js`) applies a relative `post => post` updater
  to every cached copy of a post (`posts:detail:*`, `posts:list`,
  `user:posts`, `users:*` lists) without resetting freshness
  (`queryCache.set(..., { keepFreshness: true })`). `usePostReaction(post,
  "like" | "repost")` flips flag + count at once, reconciles with the
  server's count, and on error applies the inverse updater. `useComments(post)`
  does optimistic add (temp comment) and delete (re-inserted at its index on
  error) and keeps `commentsCount` in sync the same way. Login/logout
  invalidate viewer-state lists (`posts:list`, `users:*`).
- **UI**: `PostCard` shows `AuthorBadge` (avatar + name → `/u/:id`) and
  compact `PostActions` (like toggle + counts); `PostPage` shows full
  `PostActions` and `Comments`. `UserRepostsList({ userId })` is a
  self-contained reposts grid with load more.

### Pages

- **Create/Edit** (`PostForm.jsx`): RHF form; submit runs a `useMutation`
  around `createPost`/`updatePost` (one multipart request; the server uploads
  the image). On success the saved post seeds `posts:detail:<slug>` (old slug
  removed on rename), both lists are invalidated, and it navigates to
  `/post/<slug>`. Errors show `error.message` (slug taken, image too big...).
- **EditPostPage** reads the detail query and redirects non-authors to the
  post page (the server also returns 403).
- **HomePage** → `postQueries.list()`, **AllPostsPage** → `postQueries.mine()`,
  both via the shared `PostGrid` with a "Load more" button (`useLoadMore`
  appends the next page into the same cache entry).
- **ProfilePage** → `userQueries.profile(id)` + `userQueries.posts(id)` (PostGrid + load more).
- **AccountPage** → current user from Redux; profile/avatar edits run through
  `useUpdateAccount()` (seeds `user:me` → Redux/header follow; invalidates
  `users:*` and post lists). Has the Logout button and the developer card.
- **PostPage** → `postQueries.detail(slug)`; 404 → home. Delete is a
  mutation that removes the detail entry and invalidates the lists.
- **Auth**: `LoginForm`/`SignupForm` run a mutation and call
  `useSession().signIn(user)` with the returned user (no extra `/auth/me`).
  `Logout` calls `signOut()`, which clears user-scoped cache entries
  (`user:*`, `posts:detail:*`) and sets `user:me` to `null`. `App.jsx`
  mirrors `user:me` into Redux and signs out on `onUnauthorized`.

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

No slice/state exists for posts — post data is never put in Redux; it lives
in the query cache and is read with `useQuery` (section 4). The auth slice is
kept in sync from the `user:me` cache entry by `App.jsx` and `useSession()`.

## 6. Styling

Tailwind CSS 3, `theme.extend.fontFamily.sans` set to Inter (loaded via
Google Fonts in `index.html`) with a system-font fallback stack. Palette is
neutral slate + a single indigo accent (buttons, links, focus rings) — no
custom color tokens beyond that. `src/index.css` also defines a small
`.post-content` block that styles headings/lists/links/code/tables/images
inside parsed TinyMCE HTML, since the project doesn't depend on
`@tailwindcss/typography`. Icons remain Remix Icon via CDN stylesheet
(`<i className="ri-...">`), not an npm dependency.
