import { useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { interactionsService } from "../api/backend";
import { interactionKeys, updateCachedPost } from "../api/queries";
import { useAuthStatus } from "./useAuthStatus";
import { useMutation } from "./useMutation";

// Per reaction: the post fields it drives and the server calls / reply key.
const REACTIONS = {
  like: {
    flag: "likedByMe",
    count: "likesCount",
    replyFlag: "liked",
    add: (slug) => interactionsService.like(slug),
    remove: (slug) => interactionsService.unlike(slug),
  },
  repost: {
    flag: "repostedByMe",
    count: "repostsCount",
    replyFlag: "reposted",
    add: (slug) => interactionsService.repost(slug),
    remove: (slug) => interactionsService.unrepost(slug),
  },
};

// Optimistic flag + count change, as a relative updater so it composes with
// other updates and is undone by applying it with the opposite `on`.
const shift = ({ flag, count }, on) => (post) => ({
  ...post,
  [flag]: on,
  [count]: Math.max(0, (post[count] ?? 0) + (on ? 1 : -1)),
});

/**
 * Like/repost toggle with optimistic updates across every cached copy of the
 * post (updateCachedPost): flip now, reconcile with the server's count on
 * success, roll back on error. Guests are sent to /login.
 * -> { active, count, toggle, isPending, error, disabled }
 */
export function usePostReaction(post, kind) {
  const config = REACTIONS[kind];
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStatus();
  const inFlight = useRef(false);

  const { mutate, isPending, error } = useMutation(
    ({ on }) => (on ? config.add : config.remove)(post.slug),
    {
      // A repost changes the viewer's own reposts list.
      invalidate: kind === "repost" && user ? [interactionKeys.repostsBy(user.id)] : [],
      onSuccess: (reply) =>
        updateCachedPost(post.id, (cached) => ({
          ...cached,
          [config.flag]: reply[config.replyFlag],
          [config.count]: reply[config.count],
        })),
      onError: (_error, { on }) => updateCachedPost(post.id, shift(config, !on)),
    }
  );

  const disabled = post.status !== "active";

  const toggle = useCallback(async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (disabled || inFlight.current) return;
    inFlight.current = true;
    const on = !post[config.flag];
    updateCachedPost(post.id, shift(config, on));
    await mutate({ on });
    inFlight.current = false;
  }, [isAuthenticated, disabled, post, config, mutate, navigate]);

  return {
    active: Boolean(post[config.flag]),
    count: post[config.count] ?? 0,
    toggle,
    isPending,
    error,
    disabled,
  };
}

export default usePostReaction;
