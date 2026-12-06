import { useState } from "react";
import { useParams } from "react-router-dom";
import { Avatar, Container, PostGrid, SavedPostsList, Spinner, UserRepostsList } from "../components";
import { usersService } from "../api/backend";
import { userQueries } from "../api/queries";
import { useQuery } from "../hooks/useQuery";
import { useLoadMore } from "../hooks/useLoadMore";
import { useAuthStatus } from "../hooks/useAuthStatus";

// ownOnly tabs are private and shown only on the viewer's own profile.
const TABS = [
  { id: "posts", label: "Posts" },
  { id: "reposts", label: "Reposts" },
  { id: "saved", label: "Saved", icon: "ri-lock-line", ownOnly: true },
];

const formatMonth = (date) => new Date(date).toLocaleDateString(undefined, { year: "numeric", month: "long" });

// Public profile at /u/:id: header + tabs for the user's public posts and
// reposts, plus their private Saved posts on their own profile.
const ProfilePage = () => {
  const { id } = useParams();
  const { user: viewer } = useAuthStatus();
  const [tab, setTab] = useState("posts");
  const profile = useQuery(userQueries.profile(id));
  const posts = useQuery(userQueries.posts(id));
  const { hasMore, loadMore, isLoadingMore } = useLoadMore({
    data: posts.data,
    mutate: posts.mutate,
    fetchPage: (cursor, options) => usersService.listUserPosts(id, { cursor, ...options }),
    itemsKey: "posts",
  });

  if (profile.isLoading) {
    return (
      <div className="w-full py-20 flex items-center justify-center">
        <Spinner label="Loading profile..." />
      </div>
    );
  }

  if (!profile.data) {
    const notFound = profile.error?.status === 404;
    return (
      <Container className="py-20 text-center">
        <p className="text-lg font-medium text-slate-700">{notFound ? "User not found" : "Couldn't load this profile"}</p>
        {!notFound && profile.error && <p className="mt-1 text-sm text-slate-500">{profile.error.message}</p>}
      </Container>
    );
  }

  const { user, postCount } = profile.data;
  const isOwn = viewer?.id === user.id;
  const tabs = TABS.filter((item) => !item.ownOnly || isOwn);
  const activeTab = tabs.some((item) => item.id === tab) ? tab : "posts";

  return (
    <Container className="flex flex-col gap-8">
      <section className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
        <Avatar src={user.avatar} name={user.name} size="lg" />
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-semibold text-slate-900">{user.name}</h1>
          {user.bio && <p className="mt-1 text-slate-600 max-w-xl">{user.bio}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-slate-500">
            <span>
              <i className="ri-calendar-line"></i> Member since {formatMonth(user.createdAt)}
            </span>
            <span>
              <i className="ri-file-list-3-line"></i> {postCount} post{postCount === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-1 border-b border-slate-200">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              title={item.ownOnly ? "Only you can see this" : undefined}
              className={`-mb-px inline-flex items-center gap-1 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {item.label}
              {item.icon && <i className={`${item.icon} text-xs text-slate-400`} aria-hidden="true"></i>}
            </button>
          ))}
        </div>
        {activeTab === "posts" && (
          <>
            {posts.error && !posts.data && <p className="mb-4 text-sm text-red-600">{posts.error.message}</p>}
            <PostGrid
              posts={posts.data?.posts}
              isLoading={posts.isLoading}
              emptyTitle="No posts yet"
              emptyHint={isOwn ? "Your public posts will show up here." : undefined}
              hasMore={hasMore}
              onLoadMore={loadMore}
              isLoadingMore={isLoadingMore}
            />
          </>
        )}
        {activeTab === "reposts" && (
          <UserRepostsList userId={user.id} emptyHint={isOwn ? "Posts you repost will show up here." : undefined} />
        )}
        {activeTab === "saved" && <SavedPostsList />}
      </section>
    </Container>
  );
};

export default ProfilePage;
