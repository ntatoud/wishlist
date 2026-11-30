import { createServerFn } from "@tanstack/react-start";
import { Effect, Option } from "effect";

import type { Inviter } from "@wishlist/contracts/friends/friend";

import { callApiInProcess } from "#/lib/in-process-api.ts";

export interface InviteView {
  readonly inviter: typeof Inviter.Type;
  /** Whether the signed-in User is already the inviter's Friend; `false` signed out. */
  readonly alreadyFriends: boolean;
}

/**
 * The invite of `token`, or `null` when no Invite link has it. Runs on the
 * server, so the page's status and link preview are set before it is sent.
 */
export const getInvite = createServerFn({ method: "GET" })
  .validator((token: string) => token)
  .handler(
    async ({ data: token }): Promise<InviteView | null> =>
      await callApiInProcess((api) =>
        Effect.gen(function* readInvite() {
          const invite = yield* api.friends.invite({ params: { token } }).pipe(
            Effect.map(Option.some),
            Effect.catchTag("InviteNotFound", () =>
              Effect.succeed(Option.none())
            )
          );

          if (Option.isNone(invite)) {
            return null;
          }

          const { inviter } = invite.value;

          const friends = yield* api.friends
            .list()
            .pipe(
              Effect.catchTag(["SignedOut", "Forbidden"], () =>
                Effect.succeed([])
              )
            );

          return {
            alreadyFriends: friends.some(({ id }) => id === inviter.id),
            inviter,
          };
        })
      )
  );
