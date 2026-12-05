import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Container, PostForm } from "../components";
import { postsService } from "../api/backend";
import { useAuthStatus } from "../hooks/useAuthStatus";

const EditPostPage = () => {
  const [post, setPost] = useState(null);
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStatus();

  useEffect(() => {
    if (!slug) {
      navigate("/");
      return;
    }
    postsService
      .getPost(slug)
      .then((result) => {
        if (!result) navigate("/");
        // Only the author may edit (the server enforces this too).
        else if (result.author !== user?.id) navigate(`/post/${result.slug}`);
        else setPost(result);
      })
      .catch((err) => console.log("EditPostPage: failed to load post", err));
  }, [slug, navigate, user?.id]);

  if (!post) return null;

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
