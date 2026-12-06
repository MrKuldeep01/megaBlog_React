import { useCallback, useRef } from "react";
import { interactionsService } from "../api/backend";
import { queryCache } from "../api/cache";
import { interactionKeys, interactionQueries, updateCachedPost } from "../api/queries";
import { useAuthStatus } from "./useAuthStatus";
import { useQuery } from "./useQuery";
import { useLoadMore } from "./useLoadMore";
import { useMutation } from "./useMutation";

const bumpComments = (delta) => (post) => ({
  ...post,
  commentsCount: Math.max(0, (post.commentsCount ?? 0) + delta),
});
const setComments = (commentsCount) => (post) => ({ ...post, commentsCount });

let tempId = 0;

/**
 * A post's comments: paginated list (load more) plus optimistic add/remove.
 * The list lives in "posts:comments:<slug>"; the post's commentsCount is kept
 * in sync everywhere via updateCachedPost and reconciled with the server.
 */
export function useComments(post) {
  const { slug, id: postId } = post;
  const { user } = useAuthStatus();
  const query = useQuery(interactionQueries.comments(slug));
  const fetchPage = useCallback(
    (cursor, options) => interactionsService.listComments(slug, { cursor, ...options }),
    [slug]
  );
  const more = useLoadMore({ data: query.data, mutate: query.mutate, fetchPage, itemsKey: "comments" });

  // Local patch of the loaded list (no-op until the first page arrived).
  const key = interactionKeys.commentsFor(slug);
  const patchList = useCallback(
    (fn) => queryCache.set(key, (prev) => (prev ? { ...prev, comments: fn(prev.comments) } : prev), { keepFreshness: true }),
    [key]
  );

  const pendingDelete = useRef(new Map()); // id -> { comment, index } for rollback

  const add = useMutation(({ text }) => interactionsService.addComment(slug, text), {
    onSuccess: ({ comment, commentsCount }, { temp }) => {
      patchList((list) => list.map((item) => (item.id === temp.id ? comment : item)));
      updateCachedPost(postId, setComments(commentsCount));
    },
    onError: (_error, { temp }) => {
      patchList((list) => list.filter((item) => item.id !== temp.id));
      updateCachedPost(postId, bumpComments(-1));
    },
  });

  const remove = useMutation(({ comment }) => interactionsService.deleteComment(slug, comment.id), {
    onSuccess: ({ commentsCount }, { comment }) => {
      pendingDelete.current.delete(comment.id);
      updateCachedPost(postId, setComments(commentsCount));
    },
    onError: (_error, { comment }) => {
      const { index } = pendingDelete.current.get(comment.id) || {};
      pendingDelete.current.delete(comment.id);
      patchList((list) => {
        if (list.some((item) => item.id === comment.id)) return list;
        const next = [...list];
        next.splice(Math.min(index ?? 0, next.length), 0, comment);
        return next;
      });
      updateCachedPost(postId, bumpComments(1));
    },
  });

  // Resolves true on success; on failure the comment is rolled back and
  // `addError` is set (the form keeps the text).
  const addComment = useCallback(
    async (rawText) => {
      const text = rawText.trim();
      if (!text || !user) return false;
      tempId += 1;
      const temp = {
        id: `temp-${tempId}`,
        text,
        author: { id: user.id, name: user.name, avatar: user.avatar ?? null },
        createdAt: new Date().toISOString(),
        canDelete: false,
        pending: true,
      };
      patchList((list) => [temp, ...list]);
      updateCachedPost(postId, bumpComments(1));
      return Boolean(await add.mutate({ text, temp }));
    },
    [user, postId, patchList, add]
  );

  const deleteComment = useCallback(
    (comment) => {
      const list = queryCache.getData(key)?.comments || [];
      pendingDelete.current.set(comment.id, { comment, index: list.findIndex((item) => item.id === comment.id) });
      patchList((items) => items.filter((item) => item.id !== comment.id));
      updateCachedPost(postId, bumpComments(-1));
      remove.mutate({ comment });
    },
    [key, postId, patchList, remove]
  );

  return {
    comments: query.data?.comments,
    isLoading: query.isLoading,
    error: query.error || more.error,
    hasMore: more.hasMore,
    loadMore: more.loadMore,
    isLoadingMore: more.isLoadingMore,
    addComment,
    isAdding: add.isPending,
    addError: add.error,
    deleteComment,
    deleteError: remove.error,
  };
}

export default useComments;
