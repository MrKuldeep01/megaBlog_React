import { useMutation } from "./useMutation";
import { authQueries, invalidatePostLists, invalidateUserProfile, setQueryData } from "../api/queries";

/**
 * Mutation for calls that resolve to the updated current user (profile, avatar).
 * On success it writes "user:me" (App.jsx mirrors it into Redux, so the header
 * updates) and marks the public profile + post lists (author name/avatar) stale.
 */
export function useUpdateAccount(mutationFn) {
  return useMutation(mutationFn, {
    onSuccess: (user) => {
      setQueryData(authQueries.me(), user);
      invalidateUserProfile(user.id);
      invalidatePostLists();
    },
  });
}

export default useUpdateAccount;
