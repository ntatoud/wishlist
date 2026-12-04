import { useMutation, useQueryClient } from "@tanstack/react-query";

import { m } from "@zenvie/i18n/messages";
import { toast } from "@zenvie/ui/toast";

import { api } from "#/lib/api.ts";

/** Marking read and deleting Notifications; each refreshes the list and the count. */
export const useNotificationActions = () => {
  const client = useQueryClient();

  const options = {
    onError: () => {
      toast.error(m.notifications_update_failed());
    },
    // Done or not, the list and the unread count may have changed.
    onSettled: async () => {
      await client.invalidateQueries({ queryKey: api.notifications.key() });
    },
  };

  return {
    markAllRead: useMutation(
      api.notifications.markAllRead.mutationOptions(options)
    ),
    markRead: useMutation(api.notifications.markRead.mutationOptions(options)),
    remove: useMutation(api.notifications.remove.mutationOptions(options)),
    removeRead: useMutation(
      api.notifications.removeRead.mutationOptions(options)
    ),
  };
};
