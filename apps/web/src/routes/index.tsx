import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { Placeholder } from "@wishlist/contracts/placeholders/placeholder";
import { matchQuery } from "@wishlist/ui-state";
import { DateTime, Option } from "effect";
import { useState } from "react";
import type { SubmitEvent } from "react";

import { api } from "#/lib/api.ts";

const LABEL_MAX_LENGTH = 200;

const AddPlaceholder = () => {
  const [label, setLabel] = useState("");

  const create = useMutation(
    api.placeholders.create.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, { client }) => {
        setLabel("");
        await client.invalidateQueries({
          queryKey: api.placeholders.list.key(),
        });
      },
    })
  );

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate({ payload: { label } });
  };

  return (
    <form className="mt-6" onSubmit={onSubmit}>
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="placeholder-label">
          Label
        </label>
        <input
          className="flex-1 rounded border px-3 py-2"
          id="placeholder-label"
          maxLength={LABEL_MAX_LENGTH}
          onChange={(event) => {
            setLabel(event.target.value);
          }}
          placeholder="New placeholder"
          required
          value={label}
        />
        <button
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
          disabled={create.isPending || label.trim() === ""}
          type="submit"
        >
          Add
        </button>
      </div>
      {create.isError && (
        <p className="mt-2 text-sm" role="alert">
          Could not add the placeholder.
        </p>
      )}
    </form>
  );
};

const PlaceholderList = ({
  placeholders,
}: {
  placeholders: readonly Placeholder[];
}) => {
  if (placeholders.length === 0) {
    return <p className="mt-6 opacity-60">No placeholder yet.</p>;
  }

  return (
    <ul className="mt-6 divide-y">
      {placeholders.map((placeholder) => (
        <li className="flex justify-between py-2" key={placeholder.id}>
          <span>{placeholder.label}</span>
          <time
            className="text-sm opacity-60"
            dateTime={DateTime.formatIso(placeholder.createdAt)}
          >
            {DateTime.toDate(placeholder.createdAt).toLocaleString()}
          </time>
        </li>
      ))}
    </ul>
  );
};

const Placeholders = () => {
  const placeholders = useQuery(api.placeholders.list.queryOptions());

  return matchQuery(placeholders, {
    Error: () => (
      <p className="mt-6" role="alert">
        Could not load the placeholders.
      </p>
    ),
    Pending: () => <p className="mt-6 opacity-60">Loading…</p>,
    Success: ({ data, refreshError }) => (
      <>
        {Option.isSome(refreshError) && (
          <p className="mt-6 text-sm" role="alert">
            Could not refresh the placeholders.
          </p>
        )}
        <PlaceholderList placeholders={data} />
      </>
    ),
  });
};

const Home = () => (
  <main className="mx-auto max-w-xl p-8">
    <h1 className="text-4xl font-bold">Wishlist</h1>
    <p className="mt-2 opacity-70">
      Placeholders, read from and written to Postgres through{" "}
      <code>/api/placeholders</code>.
    </p>
    <AddPlaceholder />
    <Placeholders />
  </main>
);

export const Route = createFileRoute("/")({
  component: Home,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
});
