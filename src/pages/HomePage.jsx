import { useEffect, useState } from "react";
import { Container, PostGrid } from "../components";
import { postsService } from "../api/backend";
import { postQueries } from "../api/queries";
import { useQuery } from "../hooks/useQuery";
import { useLoadMore } from "../hooks/useLoadMore";
import { useAuthStatus } from "../hooks/useAuthStatus";

const fetchPage = (cursor, options) => postsService.listPosts({ cursor, ...options });

const HomePage = () => {
  const { isAuthenticated } = useAuthStatus();
  const { data, error, isLoading, mutate } = useQuery(postQueries.list());
  const { hasMore, loadMore, isLoadingMore, error: loadMoreError } = useLoadMore({
    data,
    mutate,
    fetchPage,
    itemsKey: "posts",
  });
  const [toast, setToast] = useState("");

  const failure = error || loadMoreError;
  useEffect(() => {
    if (!failure) return;
    setToast(failure.message || "Failed to load posts");
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [failure]);

  return (
    <Container>
      <PostGrid
        posts={data?.posts}
        isLoading={isLoading}
        emptyTitle="Nothing here yet"
        emptyHint={isAuthenticated ? "Create the first post." : "Log in to start publishing."}
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoadingMore={isLoadingMore}
      />

      {toast && (
        <p className="fixed bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm shadow-sm">
          {toast}
        </p>
      )}
    </Container>
  );
};

export default HomePage;
