import { Link } from "react-router-dom";
import { Avatar } from "../common";
import { formatDate } from "../../utils/date";

// Author avatar + name linking to their profile (/u/:id), with an optional
// date (withTime adds the 12-hour time).
const AuthorBadge = ({ author, date, withTime = false, size = "sm", className = "" }) => {
  // Posts cached before authors were populated carry a bare id: render nothing.
  if (!author || typeof author !== "object") return null;
  const name = author.name || "Unknown author";
  const content = (
    <>
      <Avatar src={author.avatar} name={name} size={size} />
      <span className="min-w-0 flex flex-col leading-tight">
        <span className="truncate text-sm font-medium text-slate-800 group-hover/author:text-indigo-600">{name}</span>
        {date && <span className="text-xs text-slate-500 whitespace-nowrap">{formatDate(date, { withTime })}</span>}
      </span>
    </>
  );
  const classes = `group/author inline-flex min-w-0 items-center gap-2 ${className}`;

  return author.id ? (
    <Link to={`/u/${author.id}`} className={classes}>
      {content}
    </Link>
  ) : (
    <span className={classes}>{content}</span>
  );
};

export default AuthorBadge;
