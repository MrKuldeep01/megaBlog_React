import { Link } from "react-router-dom";
import { usePostReaction } from "../../hooks/usePostReaction";

const SIZES = {
  compact: "gap-1 px-1.5 py-1 text-xs",
  full: "gap-1.5 px-3 py-1.5 text-sm",
};

// One icon (+ optional count) action. Renders a button when clickable, else a link/span.
const Action = ({ icon, activeIcon, active, count, label, onClick, to, disabled, size }) => {
  const classes = `inline-flex items-center rounded-full font-medium transition-colors ${SIZES[size]} ${
    active ? "text-indigo-600 bg-indigo-50" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
  } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent`;
  const body = (
    <>
      <i className={`${active ? activeIcon || icon : icon} text-base leading-none`} aria-hidden="true"></i>
      {count != null && <span className="tabular-nums">{count}</span>}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={classes} aria-label={label} title={label}>
        {body}
      </Link>
    );
  }
  if (!onClick) {
    return (
      <span className={classes} aria-label={label} title={label}>
        {body}
      </span>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={classes} aria-pressed={active} aria-label={label} title={label}>
      {body}
    </button>
  );
};

/**
 * Action bar for a post (optimistic, see usePostReaction): like, comment and
 * repost on the left, bookmark on the right. compact = card size; full = post
 * page, where `onCommentClick` jumps to the comments.
 */
const PostActions = ({ post, compact = false, onCommentClick, className = "" }) => {
  const like = usePostReaction(post, "like");
  const repost = usePostReaction(post, "repost");
  const bookmark = usePostReaction(post, "bookmark");
  const size = compact ? "compact" : "full";
  const privateHint = like.disabled ? " (public posts only)" : "";
  const error = like.error || repost.error || bookmark.error;

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <div className={`flex items-center ${compact ? "gap-0.5" : "gap-2"}`}>
          <Action
            size={size}
            icon="ri-heart-line"
            activeIcon="ri-heart-fill"
            active={like.active}
            count={like.count}
            label={`${like.active ? "Unlike" : "Like"}${privateHint}`}
            onClick={like.toggle}
            disabled={like.disabled}
          />
          <Action
            size={size}
            icon="ri-chat-3-line"
            count={post.commentsCount ?? 0}
            label="Comments"
            to={compact ? `/post/${post.slug}#comments` : undefined}
            onClick={compact ? undefined : onCommentClick}
          />
          <Action
            size={size}
            icon="ri-repeat-line"
            active={repost.active}
            count={repost.count}
            label={`${repost.active ? "Undo repost" : "Repost"}${privateHint}`}
            onClick={repost.toggle}
            disabled={repost.disabled}
          />
        </div>
        <Action
          size={size}
          icon="ri-bookmark-line"
          activeIcon="ri-bookmark-fill"
          active={bookmark.active}
          label={`${bookmark.active ? "Remove from saved" : "Save"}${privateHint}`}
          onClick={bookmark.toggle}
          disabled={bookmark.disabled}
        />
      </div>
      {!compact && error && <p className="mt-1 text-xs text-red-600">{error.message}</p>}
    </div>
  );
};

export default PostActions;
