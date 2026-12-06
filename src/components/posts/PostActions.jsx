import { Link } from "react-router-dom";
import { usePostReaction } from "../../hooks/usePostReaction";

const SIZES = {
  compact: "gap-1 px-1.5 py-1 text-xs",
  full: "gap-1.5 px-3 py-1.5 text-sm",
};

// One icon + count action. Renders a button when clickable, else a link/span.
const Action = ({ icon, activeIcon, active, count, label, onClick, to, disabled, size }) => {
  const classes = `inline-flex items-center rounded-full font-medium transition-colors ${SIZES[size]} ${
    active ? "text-indigo-600 bg-indigo-50" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
  } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent`;
  const body = (
    <>
      <i className={`${active ? activeIcon || icon : icon} text-base leading-none`} aria-hidden="true"></i>
      <span className="tabular-nums">{count}</span>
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
 * Like / comment / repost bar for a post (optimistic, see usePostReaction).
 * compact (cards): like toggle + comment and repost counts.
 * full (post page): all three interactive; `onCommentClick` jumps to comments.
 */
const PostActions = ({ post, compact = false, onCommentClick, className = "" }) => {
  const like = usePostReaction(post, "like");
  const repost = usePostReaction(post, "repost");
  const size = compact ? "compact" : "full";
  const privateHint = like.disabled ? " (public posts only)" : "";
  const error = like.error || repost.error;

  return (
    <div className={`flex flex-wrap items-center ${compact ? "gap-0.5" : "gap-2"} ${className}`}>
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
        label={compact ? "Reposts" : `${repost.active ? "Undo repost" : "Repost"}${privateHint}`}
        onClick={compact ? undefined : repost.toggle}
        disabled={repost.disabled}
      />
      {!compact && error && <span className="text-xs text-red-600">{error.message}</span>}
    </div>
  );
};

export default PostActions;
