import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import parse from "html-react-parser";
import { AuthorBadge, Button, Comments, Container, ImageFallback, PostActions, Spinner } from "../components";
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
    <Container className="max-w-3xl">
      <article className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="relative w-full aspect-video bg-slate-100">
          {post.image ? (
            <a href={post.image} target="_blank" rel="noreferrer" title="Open full image">
              <img src={post.image} alt={post.title} className="w-full h-full object-cover" />
            </a>
          ) : (
            <ImageFallback />
          )}

          {isAuthor && (
            <div className="absolute right-3 top-3 flex gap-2">
              <Button variant="secondary" onClick={() => navigate(`/edit-post/${post.slug}`)}>
                <i className="ri-tools-line"></i> Edit
              </Button>
              <Button variant="danger" onClick={() => deletePost()} disabled={isDeleting}>
                <i className="ri-delete-bin-7-line"></i> {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          )}
        </div>

        <div className="p-6">
          {deleteError && <p className="mb-4 text-sm text-red-600">{deleteError.message}</p>}
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4">{post.title}</h1>
          <AuthorBadge author={post.author} date={post.createdAt} size="md" className="mb-6" />
          <div className="post-content">{parse(post.content)}</div>
          <PostActions post={post} onCommentClick={focusComments} className="mt-8 pt-4 border-t border-slate-100" />
        </div>
      </article>

      <Comments post={post} className="mt-6 bg-white border border-slate-200 rounded-xl shadow-sm p-6" />
    </Container>
  );
};

export default PostPage;
