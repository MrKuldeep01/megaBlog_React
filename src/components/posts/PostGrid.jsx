import { Button, Spinner } from "../common";
import PostCard from "./PostCard";

// Responsive card grid shared by list pages: loading, empty and "load more" states.
const PostGrid = ({ posts, isLoading, emptyTitle, emptyHint, hasMore, onLoadMore, isLoadingMore }) => {
  if (isLoading) {
    return (
      <div className="w-full py-20 flex items-center justify-center">
        <Spinner label="Loading posts..." />
      </div>
    );
  }

  if (!posts?.length) {
    return (
      <div className="w-full py-20 text-center text-slate-500">
        <p className="text-lg font-medium text-slate-700">{emptyTitle}</p>
        {emptyHint && <p className="mt-1 text-sm">{emptyHint}</p>}
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-4">
        {posts.map((post) => (
          <div className="w-full sm:w-[calc(50%-0.5rem)] md:w-[calc(33.333%-0.7rem)] lg:w-[calc(25%-0.75rem)]" key={post.id}>
            <PostCard {...post} />
          </div>
        ))}
      </div>
      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" onClick={onLoadMore} disabled={isLoadingMore}>
            {isLoadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </>
  );
};

export default PostGrid;
