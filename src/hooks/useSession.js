import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { login, logout } from "../store/slices/authSlice";
import { authQueries, clearUserCache, setQueryData } from "../api/queries";

// The one place that starts/ends a session on the client: keeps the Redux auth
// slice and the user-scoped cache in sync. Never touches tokens (httpOnly cookie).
export function useSession() {
  const dispatch = useDispatch();

  const signIn = useCallback(
    (user) => {
      clearUserCache(); // drop anything cached for a previous user
      setQueryData(authQueries.me(), user);
      dispatch(login({ userData: user }));
    },
    [dispatch]
  );

  const signOut = useCallback(() => {
    clearUserCache();
    setQueryData(authQueries.me(), null);
    dispatch(logout());
  }, [dispatch]);

  return { signIn, signOut };
}

export default useSession;
