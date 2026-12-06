import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Container, PostForm } from "../components";
import { postQueries } from "../api/queries";
import { useAuthStatus } from "../hooks/useAuthStatus";
import { useQuery } from "../hooks/useQuery";

const EditPostPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStatus();
  // Shares the cache entry with PostPage, so opening the editor is instant.
  const { data: post, error } = useQuery({ ...postQueries.detail(slug), enabled: Boolean(slug) });
  const isAuthor = Boolean(post && user && post.author?.id === user.id);

  useEffect(() => {
    if (!slug || error) navigate("/");
    // Only the author may edit (the server enforces this too).
    else if (post && !isAuthor) navigate(`/post/${post.slug}`);
  }, [slug, error, post, isAuthor, navigate]);

  if (!post || !isAuthor) return null;

  return (
    <Container className="max-w-5xl">
      <Link to={`/post/${post.slug}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-3">
        <i className="ri-arrow-left-line"></i> Back
      </Link>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Edit post</h1>
      <PostForm post={post} />
    </Container>
  );
};

export default EditPostPage;
