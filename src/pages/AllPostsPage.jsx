import { Container, PostGrid } from "../components";
import { postsService } from "../api/backend";
import { postQueries } from "../api/queries";
import { useQuery } from "../hooks/useQuery";
import { useLoadMore } from "../hooks/useLoadMore";

const fetchPage = (cursor, options) => postsService.listMyPosts({ cursor, ...options });

const AllPostsPage = () => {
  // Server returns only this user's posts, public and private.
  const { data, error, isLoading, mutate } = useQuery(postQueries.mine());
  const { hasMore, loadMore, isLoadingMore } = useLoadMore({ data, mutate, fetchPage, itemsKey: "posts" });

  return (
    <Container>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Your posts</h1>
      {error && !data && <p className="mb-4 text-sm text-red-600">{error.message}</p>}
      <PostGrid
        posts={data?.posts}
        isLoading={isLoading}
        emptyTitle="No posts yet"
        emptyHint="Create your first post to see it here."
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoadingMore={isLoadingMore}
      />
    </Container>
  );
};

export default AllPostsPage;
