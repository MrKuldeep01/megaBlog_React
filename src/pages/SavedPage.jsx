import { Container, PostGrid } from "../components";
import { interactionsService } from "../api/backend";
import { interactionQueries } from "../api/queries";
import { useQuery } from "../hooks/useQuery";
import { useLoadMore } from "../hooks/useLoadMore";

const fetchPage = (cursor, options) => interactionsService.listBookmarks({ cursor, ...options });

// The signed-in user's bookmarked posts, newest first.
const SavedPage = () => {
  const { data, error, isLoading, mutate } = useQuery(interactionQueries.bookmarks());
  const { hasMore, loadMore, isLoadingMore } = useLoadMore({ data, mutate, fetchPage, itemsKey: "posts" });

  return (
    <Container>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Saved posts</h1>
      {error && !data && <p className="mb-4 text-sm text-red-600">{error.message}</p>}
      <PostGrid
        posts={data?.posts}
        isLoading={isLoading}
        emptyTitle="Nothing saved yet"
        emptyHint="Tap the bookmark on any post to save it here."
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoadingMore={isLoadingMore}
      />
    </Container>
  );
};

export default SavedPage;
