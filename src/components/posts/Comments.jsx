import { Link } from "react-router-dom";
import { Button, Spinner } from "../common";
import { useAuthStatus } from "../../hooks/useAuthStatus";
import { useComments } from "../../hooks/useComments";
import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";

// Comments section for the post page: add box (signed-in, public posts),
// newest-first list with "Load more", optimistic add/delete (useComments).
const Comments = ({ post, id = "comments", className = "" }) => {
  const { isAuthenticated, user } = useAuthStatus();
  const {
    comments,
    isLoading,
    error,
    hasMore,
    loadMore,
    isLoadingMore,
    addComment,
    isAdding,
    addError,
    deleteComment,
    deleteError,
  } = useComments(post);
  const isPublic = post.status === "active";

  return (
    <section id={id} className={`scroll-mt-24 ${className}`}>
      <h2 className="text-lg font-semibold text-slate-900">
        Comments <span className="text-slate-400 font-normal">({post.commentsCount ?? 0})</span>
      </h2>

      <div className="mt-4">
        {!isPublic ? (
          <p className="text-sm text-slate-500">Comments are closed while this post is private.</p>
        ) : isAuthenticated && user ? (
          <CommentForm user={user} onSubmit={addComment} isSending={isAdding} error={addError} />
        ) : (
          <p className="text-sm text-slate-500">
            <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
              Log in
            </Link>{" "}
            to join the conversation.
          </p>
        )}
      </div>

      {deleteError && <p className="mt-3 text-sm text-red-600">{deleteError.message}</p>}
      {error && !comments && <p className="mt-4 text-sm text-red-600">{error.message}</p>}

      {isLoading ? (
        <div className="py-8 flex justify-center">
          <Spinner label="Loading comments..." />
        </div>
      ) : comments?.length ? (
        <ul className="mt-2 divide-y divide-slate-100">
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} onDelete={deleteComment} />
          ))}
        </ul>
      ) : (
        comments && <p className="mt-6 text-sm text-slate-500">No comments yet. Be the first to share a thought.</p>
      )}

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={isLoadingMore}>
            {isLoadingMore ? "Loading..." : "Load more comments"}
          </Button>
        </div>
      )}
      {error && comments && <p className="mt-3 text-center text-sm text-red-600">{error.message}</p>}
    </section>
  );
};

export default Comments;
