# Lafz Diary — flow diagrams

Mermaid diagrams (GitHub renders them). Detailed reference: `ARCHITECTURE.md`.

## 1. System overview

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| V[Vercel]
  V -->|static files| SPA[React SPA<br/>dist/]
  V -->|/api/*| FN[Serverless function<br/>api/index.js -> server/app.js]
  FN --> DB[(MongoDB Atlas<br/>megaBlogDB)]
  FN --> CL[(Cloudinary<br/>images)]
  SPA <-->|cache| LS[(localStorage<br/>lafz:*)]
```

## 2. Request lifecycle (read)

```mermaid
flowchart TD
  P[Page / component] -->|useQuery key| QC{queryCache<br/>memory or localStorage}
  QC -->|fresh| R[Render cached data]
  QC -->|missing or stale| D{Same GET in flight?}
  D -->|yes| SH[Share the in-flight promise]
  D -->|no| REQ[request]
  REQ --> RI[Request interceptors<br/>serialize body, devTiming]
  RI --> F[fetch with cookie + AbortSignal]
  F --> API
  subgraph API [Express server]
    MW[cookieParser -> connectDb -> attachUser] --> RT[routes] --> CT[controller] --> SV[service] --> M[(Mongoose models)]
    SV -.errors.-> EH[errorHandler -> message JSON]
  end
  API --> RS[Response interceptors<br/>parseJson, normalizeErrors, notifyUnauthorized]
  RS -->|data| QC2[Update cache, persist if allowed]
  QC2 --> R
  RS -->|401| UA[onUnauthorized -> signOut]
  P -.unmount or key change.-> AB[Abort request]
```

Leaving a page aborts its request. Coming back shows cached data right away and refetches in the background only if it's stale.

## 3. Auth / session

```mermaid
sequenceDiagram
  participant UI as LoginForm / SignupForm
  participant S as useSession
  participant API as /api/auth
  participant C as queryCache + Redux
  UI->>API: POST /login or /signup (auth:false)
  API-->>UI: { user } + httpOnly JWT cookie
  UI->>S: signIn(user)
  S->>C: clear user-scoped keys, set user:me, dispatch login
  Note over C: App.jsx mirrors user:me into Redux
  participant APP as App.jsx
  APP->>API: GET /auth/me (on every load, cached profile renders first)
  API-->>APP: { user } or { user: null }
  APP->>S: null while logged in -> signOut()
  Note over UI,C: Logout button lives on /account. signOut clears user:*, single posts and comments.
```

## 4. Create / edit a post

```mermaid
flowchart LR
  F[PostForm] -->|useMutation| PS[postsService.createPost / updatePost<br/>multipart FormData]
  PS --> R[POST or PUT /api/posts] --> U[uploadImage<br/>multer, 4 MB, images only]
  U --> SV[posts.service<br/>slug unique, author check, excerpt]
  SV --> CL[(Cloudinary upload<br/>old image deleted)]
  SV --> DB[(Post)]
  R -->|post| INV[Invalidate post lists<br/>set posts:detail:slug] --> NAV[navigate to /post/slug]
```

## 5. Like / repost / bookmark (optimistic)

```mermaid
sequenceDiagram
  participant B as PostActions
  participant H as usePostReaction
  participant PC as updateCachedPost
  participant API as PUT|DELETE /api/posts/:slug/like
  B->>H: toggle()
  H->>PC: flip likedByMe, count +-1 in every cached copy
  Note over PC: posts:detail, posts:list, user:posts, user:bookmarks, users:* lists
  H->>API: request
  alt success
    API-->>H: { liked, likesCount }
    H->>PC: set the server's count
  else error
    H->>PC: apply the inverse (rollback)
  end
  Note over API: Like {post,user} is unique, so a toggle is idempotent. The counter is only changed with $inc when a doc was actually created or deleted.
```

Comments work the same way (`useComments`). An added comment shows immediately as a temporary item, and adds or deletes are rolled back if they fail. They're paginated with "Load more".

## 6. Pages and navigation

```mermaid
flowchart TD
  H[Header: Home, All Posts, Add Post, Saved, Avatar / Login, Signup] --> HOME[/ HomePage<br/>public posts + load more/]
  H --> ALL[/all-posts<br/>your posts/]
  H --> ADD[/add-post/]
  H --> SAVED[/saved<br/>bookmarked posts/]
  H --> ACC[/account<br/>profile form, avatar, logout, developer card/]
  HOME --> POST[/post/:slug<br/>content, actions, comments/]
  POST --> EDIT[/edit-post/:slug<br/>author only/]
  POST --> PROF[/u/:id<br/>Posts / Reposts tabs/]
  ACC --> PROF
  ADM[/admin/] -->|redirect| ACC
```
