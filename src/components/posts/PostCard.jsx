import { Link } from "react-router-dom";
import { ImageFallback } from "../common";
import AuthorBadge from "./AuthorBadge";
import PostActions from "./PostActions";

// Card for list pages, from a post summary: author on top, then the post
// (image, title, excerpt) as one link, then the action bar. The author link and
// action buttons sit outside the post link so they aren't nested in an <a>.
const PostCard = (post) => {
  const { slug, title, excerpt, image, status, author, createdAt } = post;
  return (
    <div className="h-full flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200">
      <div className="px-4 py-3">
        <AuthorBadge author={author} date={createdAt} />
      </div>
      <Link to={`/post/${slug}`} className="block group flex-1">
        <div className="w-full aspect-video bg-slate-100 overflow-hidden flex items-center justify-center">
          {image ? (
            <img
              src={image}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <ImageFallback />
          )}
        </div>
        <div className="px-4 pt-3 pb-2">
          <h2 className="text-base font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-700 transition-colors">
            {title}
          </h2>
          {excerpt && <p className="mt-1 text-sm text-slate-500 line-clamp-2">{excerpt}</p>}
          {status === "inactive" && (
            <span className="inline-block mt-2 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
              Private
            </span>
          )}
        </div>
      </Link>
      <PostActions post={post} compact className="px-2.5 pb-2.5 pt-1" />
    </div>
  );
};

export default PostCard;
