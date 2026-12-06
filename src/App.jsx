import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useDispatch } from "react-redux";
import "./App.css";
import { onUnauthorized } from "./api/backend";
import { authQueries } from "./api/queries";
import { login } from "./store/slices/authSlice";
import { Header, Footer, Spinner } from "./components";
import { useQuery } from "./hooks/useQuery";
import { useSession } from "./hooks/useSession";
import { useAuthStatus } from "./hooks/useAuthStatus";

function App() {
  const dispatch = useDispatch();
  const { signOut } = useSession();
  const { isAuthenticated, user } = useAuthStatus();

  // Session bootstrap: a cached profile renders instantly, /auth/me always
  // revalidates in the background. A failed check counts as logged out
  // unless we already have a cached user.
  const me = useQuery(authQueries.me());
  const sessionUser = me.data !== undefined ? me.data : me.error ? null : undefined;

  // Mirror the "user:me" cache entry into the Redux auth slice.
  useEffect(() => {
    if (sessionUser === undefined) return;
    if (sessionUser && sessionUser !== user) dispatch(login({ userData: sessionUser }));
    // Session ended without an explicit logout (e.g. expired cookie): also
    // drop the previous user's cached data, not just the Redux state.
    else if (!sessionUser && isAuthenticated) signOut();
  }, [sessionUser, user, isAuthenticated, dispatch, signOut]);

  // Any 401 from an authed call means the session expired.
  useEffect(() => onUnauthorized(signOut), [signOut]);

  // Wait until Redux matches the session so route guards don't misfire.
  const ready = sessionUser !== undefined && isAuthenticated === Boolean(sessionUser);
  if (!ready) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white">
        <Spinner className="h-8 w-8" label="Loading..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-slate-900">
      <Header />
      <main className="flex-1 w-full px-4 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default App;
