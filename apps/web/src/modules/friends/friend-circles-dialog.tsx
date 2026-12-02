import { useMutation, useQueries, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Effect, Schema } from "effect";

import type { Circle } from "@wishlist/contracts/circles/circle";
import {
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { UiState } from "@wishlist/ui-state";
import { buttonVariants } from "@wishlist/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { Skeleton } from "@wishlist/ui/skeleton";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { refetchCircles } from "#/modules/circles/refetch-circles.ts";
import type { RemovedFriend } from "#/modules/friends/remove-friend-dialog.tsx";

const Memberships = Schema.Struct({ circles: Schema.Array(Schema.String) });

interface Loaded {
  readonly circles: readonly Circle[];
  /** The ids of the Circles the Friend is in. */
  readonly ticked: readonly string[];
}

/**
 * The User's Circles, and which of them hold the Friend: read from each
 * Circle's Friends, since no endpoint names a Friend's Circles.
 */
const useMemberships = (handle: string) => {
  const circles = useQuery(api.circles.list.queryOptions());

  const members = useQueries({
    queries: (circles.data ?? []).map((circle) =>
      api.circles.friends.queryOptions({ input: { params: { id: circle.id } } })
    ),
  });

  const retry = async () => {
    await Promise.all([
      circles.refetch(),
      ...members.map(async (query) => await query.refetch()),
    ]);
  };

  const isFetching =
    circles.isFetching || members.some((query) => query.isFetching);

  const state = (() => {
    if (circles.isLoadingError || members.some((q) => q.isLoadingError)) {
      return UiState.error<unknown, Loaded>(circles.error);
    }

    if (circles.data === undefined || members.some((q) => q.isPending)) {
      return UiState.pending<Loaded, unknown>();
    }

    if (circles.data.length === 0) {
      return UiState.empty<unknown, Loaded>();
    }

    const ticked = circles.data.flatMap((circle, index) =>
      members[index]?.data?.some((friend) => friend.handle === handle) === true
        ? [circle.id]
        : []
    );

    return UiState.success<Loaded, unknown>({ circles: circles.data, ticked });
  })();

  return { isFetching, retry, state };
};

/** Adds and removes, so the Friend is in the Circles of `wanted` alone. */
const useSaveMemberships = (handle: string) => {
  // Saved or not, some may have changed: the counts and members are read again.
  const add = useMutation(
    api.circles.addFriend.mutationOptions({
      onSettled: async (
        _data,
        _error,
        _variables,
        _onMutateResult,
        context
      ) => {
        await refetchCircles(context);
      },
    })
  );

  const remove = useMutation(
    api.circles.removeFriend.mutationOptions({
      onSettled: async (
        _data,
        _error,
        _variables,
        _onMutateResult,
        context
      ) => {
        await refetchCircles(context);
      },
    })
  );

  return async (before: readonly string[], wanted: readonly string[]) => {
    const was = new Set(before);
    const want = new Set(wanted);

    await Promise.all([
      ...wanted.flatMap((id) =>
        was.has(id) ? [] : [add.mutateAsync({ params: { handle, id } })]
      ),
      ...before.flatMap((id) =>
        want.has(id) ? [] : [remove.mutateAsync({ params: { handle, id } })]
      ),
    ]);
  };
};

const MembershipsForm = ({
  controller,
  friend,
  loaded,
}: {
  readonly controller: ResponsiveDialogController;
  readonly friend: RemovedFriend;
  readonly loaded: Loaded;
}) => {
  const save = useSaveMemberships(friend.handle);
  const name = friend.displayName;

  const form = useAppForm({
    ...schemaFormOptions(Memberships, { circles: loaded.ticked }),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            new SubmitFailedError(m.friends_circles_failed({ name }), {
              cause: error,
            }),
          try: async () => {
            await save(loaded.ticked, value.circles);
          },
        })
      );
      controller.close();
      toast.success(m.friends_circles_saved({ name }));
    },
  });

  const options = loaded.circles.map((circle) => ({
    label: circle.name,
    value: circle.id,
  }));

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-6">
        <form.AppField name="circles">
          {(field) => (
            <field.Root>
              <field.Label className="sr-only">{m.circles_title()}</field.Label>
              <field.Checkboxes options={options} />
            </field.Root>
          )}
        </form.AppField>
        <ResponsiveDialogFooter>
          <form.SubmitButton>{m.friends_circles_save()}</form.SubmitButton>
        </ResponsiveDialogFooter>
      </form.Root>
    </form.AppForm>
  );
};

const NoCircle = () => (
  <div className="flex flex-col items-start gap-3 text-sm">
    <p className="text-muted-foreground">{m.friends_circles_none()}</p>
    <Link
      className={buttonVariants({ variant: "outline" })}
      to="/friends/circles"
    >
      {m.friends_circles_create()}
    </Link>
  </div>
);

// Mounted only while the dialog is open: each opening reads who is where.
const FriendCirclesBody = ({
  controller,
  friend,
}: {
  readonly controller: ResponsiveDialogController;
  readonly friend: RemovedFriend;
}) => {
  const { isFetching, retry, state } = useMemberships(friend.handle);

  return UiState.match(state, {
    Empty: () => <NoCircle />,
    Error: () => (
      <RetryAlert
        isRetrying={isFetching}
        message={m.circles_load_failed()}
        onRetry={retry}
      />
    ),
    Pending: () => (
      <>
        <output className="sr-only">{m.circles_loading()}</output>
        <Skeleton aria-hidden="true" className="h-20 rounded-2xl" />
      </>
    ),
    Success: ({ data }) => (
      <MembershipsForm controller={controller} friend={friend} loaded={data} />
    ),
  });
};

/** Which of the User's Circles hold the Friend, ticked, to change and save. */
export const FriendCirclesDialog = ({
  controller,
  friend,
}: {
  readonly controller: ResponsiveDialogController;
  readonly friend: RemovedFriend;
}) => (
  <ResponsiveDialog controller={controller}>
    <ResponsiveDialogContent>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>
          {m.friends_circles_title({ name: friend.displayName })}
        </ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          {m.friends_circles_description({ name: friend.displayName })}
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <FriendCirclesBody controller={controller} friend={friend} />
    </ResponsiveDialogContent>
  </ResponsiveDialog>
);
