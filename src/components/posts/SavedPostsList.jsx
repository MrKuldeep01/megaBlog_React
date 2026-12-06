import { interactionsService } from "../../api/backend";
import { interactionQueries } from "../../api/queries";
import { useQuery } from "../../hooks/useQuery";
import { useLoadMore } from "../../hooks/useLoadMore";
import PostGrid from "./PostGrid";

const fetchPage = (cursor, options) => interactionsService.listBookmarks({ cursor, ...options });

// The signed-in user's bookmarked posts, newest first, with "Load more".
// Private: only render it for the viewer's own profile.
const SavedPostsList = () => {
  const { data, error, isLoading, mutate } = useQuery(interactionQueries.bookmarks());
  const { hasMore, loadMore, isLoadingMore, error: loadMoreError } = useLoadMore({ data, mutate, fetchPage, itemsKey: "posts" });
  const failure = (!data && error) || loadMoreError;

  return (
    <div>
      {failure && <p className="mb-4 text-sm text-red-600">{failure.message}</p>}
      <PostGrid
        posts={data?.posts}
        isLoading={isLoading}
        emptyTitle="Nothing saved yet"
        emptyHint="Tap the bookmark on any post to save it here. Only you can see this tab."
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoadingMore={isLoadingMore}
      />
    </div>
  );
};

export default SavedPostsList;
