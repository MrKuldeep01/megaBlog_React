import { Link } from "react-router-dom";
import { Avatar } from "../common";
import { formatDate } from "../../utils/date";

// One comment: avatar, name, time, plain text (React escapes it), delete if allowed.
const CommentItem = ({ comment, onDelete }) => {
  const { author } = comment;
  const name = author?.name || "Unknown";
  const profile = author?.id ? `/u/${author.id}` : null;

  return (
    <li className={`flex gap-3 py-4 ${comment.pending ? "opacity-60" : ""}`}>
      {profile ? (
        <Link to={profile} className="shrink-0">
          <Avatar src={author.avatar} name={name} size="sm" />
        </Link>
      ) : (
        <Avatar src={author?.avatar} name={name} size="sm" />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 text-sm">
          {profile ? (
            <Link to={profile} className="font-medium text-slate-800 hover:text-indigo-600 truncate">
              {name}
            </Link>
          ) : (
            <span className="font-medium text-slate-800 truncate">{name}</span>
          )}
          <span className="text-xs text-slate-400">
            {comment.pending ? "Sending…" : formatDate(comment.createdAt, { withTime: true })}
          </span>
          {comment.canDelete && (
            <button
              type="button"
              onClick={() => onDelete(comment)}
              className="ml-auto inline-flex items-center rounded-md p-1 text-slate-400 hover:text-red-600 hover:bg-red-50"
              aria-label="Delete comment"
              title="Delete comment"
            >
              <i className="ri-delete-bin-6-line" aria-hidden="true"></i>
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap break-words">{comment.text}</p>
      </div>
    </li>
  );
};

export default CommentItem;
