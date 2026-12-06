import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import parse from "html-react-parser";
import { AuthorBadge, Button, Comments, Container, PostActions, Spinner } from "../components";
import { postsService } from "../api/backend";
import { queryCache } from "../api/cache";
import { interactionKeys, postKeys, postQueries, invalidatePostLists } from "../api/queries";
import { useAuthStatus } from "../hooks/useAuthStatus";
import { useQuery } from "../hooks/useQuery";
import { useMutation } from "../hooks/useMutation";

function scrollToComments({ focus = false } = {}) {
  const section = document.getElementById("comments");
  section?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (focus) section?.querySelector("textarea")?.focus({ preventScroll: true });
}
const focusComments = () => scrollToComments({ focus: true });

const PostPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { user } = useAuthStatus();
  const { data: post, error, isLoading } = useQuery({ ...postQueries.detail(slug), enabled: Boolean(slug) });
  const isAuthor = post && user ? post.author?.id === user.id : false;

  // Missing or private post: back to the home page.
  useEffect(() => {
    if (!slug || error?.status === 404) navigate("/");
  }, [slug, error, navigate]);

  // The server also removes the post's image.
  const { mutate: deletePost, isPending: isDeleting, error: deleteError } = useMutation(
    () => postsService.deletePost(post.slug),
    {
      onSuccess: () => {
        navigate("/");
        queryCache.remove(postKeys.detail(post.slug));
        queryCache.remove(interactionKeys.commentsFor(post.slug));
        invalidatePostLists();
      },
    }
  );

  // Arriving via /post/:slug#comments (card comment count): jump to comments.
  const hasPost = Boolean(post);
  useEffect(() => {
    if (hasPost && hash === "#comments") scrollToComments();
  }, [hasPost, hash]);

  if (isLoading) {
    return (
      <div className="w-full py-24 flex items-center justify-center">
        <Spinner label="Loading post..." />
      </div>
    );
  }
  if (!post) {
    return error ? <p className="py-24 text-center text-sm text-red-600">{error.message}</p> : null;
  }

  return (
    <Container className="max-w-4xl">
      <article className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <header className="px-5 sm:px-8 pt-6 pb-5">
          {post.status === "inactive" && (
            <span className="inline-block mb-3 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
              Private
            </span>
          )}
          <h1 className="text-2xl sm:text-4xl font-bold leading-tight text-slate-900">{post.title}</h1>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <AuthorBadge author={post.author} date={post.createdAt} withTime size="md" />
            {isAuthor && (
              <div className="flex gap-2">
                <Button variant="outline" className="px-3 py-1.5" onClick={() => navigate(`/edit-post/${post.slug}`)}>
                  <i className="ri-edit-line"></i> Edit
                </Button>
                <Button variant="danger" className="px-3 py-1.5" onClick={() => deletePost()} disabled={isDeleting}>
                  <i className="ri-delete-bin-7-line"></i> {isDeleting ? "Deleting..." : "Delete"}
                </Button>
              </div>
            )}
          </div>
          {deleteError && <p className="mt-3 text-sm text-red-600">{deleteError.message}</p>}
        </header>

        {/* Image only when there is one: no tall empty placeholder. */}
        {post.image && (
          <a href={post.image} target="_blank" rel="noreferrer" title="Open full image" className="block bg-slate-100">
            <img src={post.image} alt={post.title} className="w-full max-h-[28rem] object-cover" />
          </a>
        )}

        <div className="px-5 sm:px-8 py-6">
          <div className="post-content">{parse(post.content)}</div>
        </div>

        <PostActions
          post={post}
          onCommentClick={focusComments}
          className="px-3 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/60"
        />
      </article>

      <Comments post={post} className="mt-6 bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-8" />
    </Container>
  );
};

export default PostPage;
