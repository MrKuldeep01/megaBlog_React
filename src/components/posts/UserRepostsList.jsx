import { useCallback } from "react";
import { interactionsService } from "../../api/backend";
import { interactionQueries } from "../../api/queries";
import { useQuery } from "../../hooks/useQuery";
import { useLoadMore } from "../../hooks/useLoadMore";
import PostGrid from "./PostGrid";

// Self-contained list of the (public) posts a user reposted, newest repost
// first, with "Load more". Drop in anywhere: <UserRepostsList userId={id} />.
const UserRepostsList = ({ userId, emptyTitle = "No reposts yet", emptyHint }) => {
  const { data, error, isLoading, mutate } = useQuery({ ...interactionQueries.userReposts(userId), enabled: Boolean(userId) });
  const fetchPage = useCallback(
    (cursor, options) => interactionsService.listUserReposts(userId, { cursor, ...options }),
    [userId]
  );
  const { hasMore, loadMore, isLoadingMore, error: loadMoreError } = useLoadMore({ data, mutate, fetchPage, itemsKey: "posts" });
  const failure = (!data && error) || loadMoreError;

  return (
    <div>
      {failure && <p className="mb-4 text-sm text-red-600">{failure.message}</p>}
      <PostGrid
        posts={data?.posts}
        isLoading={isLoading}
        emptyTitle={emptyTitle}
        emptyHint={emptyHint}
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoadingMore={isLoadingMore}
      />
    </div>
  );
};

export default UserRepostsList;
