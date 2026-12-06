import { Link } from "react-router-dom";
import { ImageFallback } from "../common";
import AuthorBadge from "./AuthorBadge";
import PostActions from "./PostActions";

// Card for list pages. Receives a post summary as props. The body links to the
// post; the footer (author link + actions) sits outside that link so its
// buttons/links aren't nested inside an <a>.
const PostCard = (post) => {
  const { slug, title, excerpt, image, status, author, createdAt } = post;
  return (
    <div className="h-full flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200">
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
        <div className="p-4 pb-3">
          <h2 className="text-base font-semibold text-slate-900 line-clamp-2">{title}</h2>
          {excerpt && <p className="mt-1 text-sm text-slate-500 line-clamp-2">{excerpt}</p>}
          {status === "inactive" && (
            <span className="inline-block mt-2 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
              Private
            </span>
          )}
        </div>
      </Link>
      <div className="px-4 pt-3 pb-2 border-t border-slate-100">
        <AuthorBadge author={author} date={createdAt} />
        <PostActions post={post} compact className="mt-2 -ml-1.5" />
      </div>
    </div>
  );
};

export default PostCard;
