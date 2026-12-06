import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "../App";
import { AuthGuard } from "../components/auth";
import HomePage from "../pages/HomePage";
import PostPage from "../pages/PostPage";
import LoginPage from "../pages/LoginPage";
import SignupPage from "../pages/SignupPage";
import AllPostsPage from "../pages/AllPostsPage";
import SavedPage from "../pages/SavedPage";
import AddPostPage from "../pages/AddPostPage";
import EditPostPage from "../pages/EditPostPage";
import AccountPage from "../pages/AccountPage";
import ProfilePage from "../pages/ProfilePage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { path: "/", element: <HomePage /> },
      {
        path: "/login",
        element: (
          <AuthGuard authentication={false}>
            <LoginPage />
          </AuthGuard>
        ),
      },
      {
        path: "/signup",
        element: (
          <AuthGuard authentication={false}>
            <SignupPage />
          </AuthGuard>
        ),
      },
      {
        path: "/all-posts",
        element: (
          <AuthGuard>
            <AllPostsPage />
          </AuthGuard>
        ),
      },
      {
        path: "/saved",
        element: (
          <AuthGuard>
            <SavedPage />
          </AuthGuard>
        ),
      },
      {
        path: "/add-post",
        element: (
          <AuthGuard>
            <AddPostPage />
          </AuthGuard>
        ),
      },
      {
        path: "/edit-post/:slug",
        element: (
          <AuthGuard>
            <EditPostPage />
          </AuthGuard>
        ),
      },
      { path: "/post/:slug", element: <PostPage /> },
      { path: "/u/:id", element: <ProfilePage /> },
      {
        path: "/account",
        element: (
          <AuthGuard>
            <AccountPage />
          </AuthGuard>
        ),
      },
      { path: "/admin", element: <Navigate to="/account" replace /> },
    ],
  },
]);

export default router;
