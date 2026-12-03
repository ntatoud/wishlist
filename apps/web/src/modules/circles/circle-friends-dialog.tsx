import { useQuery } from "@tanstack/react-query";
import { Data, Effect, Schema } from "effect";

import type { Circle } from "@wishlist/contracts/circles/circle";
import { CircleNotFound } from "@wishlist/contracts/circles/circle";
import type { Friend } from "@wishlist/contracts/friends/friend";
import {
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { UiState } from "@wishlist/ui-state";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { Skeleton } from "@wishlist/ui/skeleton";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { useSaveMemberships } from "#/modules/circles/save-memberships.ts";
import { friendOption } from "#/modules/friends/friend-option.tsx";

const isCircleNotFound = Schema.is(CircleNotFound);

/** The Circle was deleted elsewhere: the save closes the dialog, not fails. */
class CircleGone extends Data.TaggedError("CircleGone") {}

const Members = Schema.Struct({ friends: Schema.Array(Schema.String) });

interface Loaded {
  readonly friends: readonly Friend[];
  /** The Handles of the Friends in the Circle. */
  readonly ticked: readonly string[];
}

/** The User's Friends, and which of them the Circle holds. */
const useMembers = (circle: Circle) => {
  const friends = useQuery(api.friends.list.queryOptions());

  const members = useQuery(
    api.circles.friends.queryOptions({ input: { params: { id: circle.id } } })
  );

  const retry = async () => {
    await Promise.all([friends.refetch(), members.refetch()]);
  };

  const state = (() => {
    if (friends.isLoadingError || members.isLoadingError) {
      return UiState.error<unknown, Loaded>(friends.error ?? members.error);
    }

    if (friends.data === undefined || members.data === undefined) {
      return UiState.pending<Loaded, unknown>();
    }

    if (friends.data.length === 0) {
      return UiState.empty<unknown, Loaded>();
    }

    return UiState.success<Loaded, unknown>({
      friends: friends.data,
      ticked: members.data.map(({ handle }) => handle),
    });
  })();

  return {
    isFetching: friends.isFetching || members.isFetching,
    retry,
    state,
  };
};

const MembersForm = ({
  circle,
  controller,
  loaded,
}: {
  readonly circle: Circle;
  readonly controller: ResponsiveDialogController;
  readonly loaded: Loaded;
}) => {
  const save = useSaveMemberships((handle) => ({ handle, id: circle.id }), {
    friendMayBeGone: true,
  });

  const { name } = circle;

  const form = useAppForm({
    ...schemaFormOptions(Members, { friends: loaded.ticked }),
    onSubmit: async ({ value }) => {
      // A Circle deleted elsewhere is no failure to retry: the dialog closes.
      const outcome = await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            isCircleNotFound(error)
              ? new CircleGone()
              : new SubmitFailedError(m.circles_members_failed({ name }), {
                  cause: error,
                }),
          try: async () => {
            await save(loaded.ticked, value.friends);

            return "saved" as const;
          },
        }).pipe(
          Effect.catchIf(
            (error) => error instanceof CircleGone,
            () => Effect.succeed("gone" as const)
          )
        )
      );

      controller.close();

      if (outcome === "gone") {
        toast.error(m.circles_gone());
      } else {
        toast.success(m.circles_members_saved({ name }));
      }
    },
  });

  const options = loaded.friends.map((friend) =>
    friendOption(friend, friend.handle)
  );

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-6">
        <form.AppField name="friends">
          {(field) => (
            <field.Root>
              <field.Label className="sr-only">{m.friends_title()}</field.Label>
              <field.Checkboxes options={options} />
            </field.Root>
          )}
        </form.AppField>
        <form.DialogFooter>
          <form.SubmitButton>{m.circles_members_save()}</form.SubmitButton>
        </form.DialogFooter>
      </form.Root>
    </form.AppForm>
  );
};

// Mounted only while the dialog is open: each opening reads who is in it.
const CircleFriendsBody = ({
  circle,
  controller,
}: {
  readonly circle: Circle;
  readonly controller: ResponsiveDialogController;
}) => {
  const { isFetching, retry, state } = useMembers(circle);
  const { name } = circle;

  return UiState.match(state, {
    Empty: () => (
      <p className="text-muted-foreground text-sm">
        {m.circles_members_empty()}
      </p>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={isFetching}
        message={m.circles_members_load_failed({ name })}
        onRetry={retry}
      />
    ),
    Pending: () => (
      <>
        <output className="sr-only">
          {m.circles_members_loading({ name })}
        </output>
        <Skeleton aria-hidden="true" className="h-20 rounded-2xl" />
      </>
    ),
    Success: ({ data }) => (
      <MembersForm circle={circle} controller={controller} loaded={data} />
    ),
  });
};

/** All the User's Friends, those in the Circle ticked, to change and save. */
export const CircleFriendsDialog = ({
  circle,
  controller,
}: {
  readonly circle: Circle;
  readonly controller: ResponsiveDialogController;
}) => (
  <ResponsiveDialog controller={controller}>
    <ResponsiveDialogContent>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{circle.name}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          {m.circles_members_description({ name: circle.name })}
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <CircleFriendsBody circle={circle} controller={controller} />
    </ResponsiveDialogContent>
  </ResponsiveDialog>
);
