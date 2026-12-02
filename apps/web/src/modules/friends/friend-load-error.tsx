import { Schema } from "effect";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";

import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { NotAFriend } from "#/modules/friends/not-a-friend.tsx";

const isFriendNotFound = Schema.is(FriendNotFound);

/**
 * A Friend's page that failed to load: not found is the same answer for a
 * stranger, the User and an unknown Wishlist; anything else can be tried again.
 */
export const FriendLoadError = ({
  error,
  isRetrying,
  message,
  onRetry,
}: {
  readonly error: unknown;
  readonly isRetrying: boolean;
  readonly message: string;
  readonly onRetry: () => Promise<void>;
}) => {
  if (isFriendNotFound(error)) {
    return <NotAFriend />;
  }

  return (
    <RetryAlert isRetrying={isRetrying} message={message} onRetry={onRetry} />
  );
};
