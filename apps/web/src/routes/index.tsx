import { createFileRoute, useRouter } from "@tanstack/react-router";
import { DateTime } from "effect";
import { useState } from "react";
import type { SubmitEvent } from "react";

import { callApi } from "#/lib/api.ts";

const LABEL_MAX_LENGTH = 200;

const listPlaceholders = async () =>
  await callApi((client) => client.placeholders.list());

const AddPlaceholder = () => {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const add = async () => {
    setPending(true);
    setFailed(false);

    try {
      await callApi((client) =>
        client.placeholders.create({ payload: { label } })
      );
      setLabel("");
      await router.invalidate();
    } catch {
      setFailed(true);
    }

    setPending(false);
  };

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void add();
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
          disabled={pending || label.trim() === ""}
          type="submit"
        >
          Add
        </button>
      </div>
      {failed && (
        <p className="mt-2 text-sm" role="alert">
          Could not add the placeholder.
        </p>
      )}
    </form>
  );
};

const Home = () => {
  const placeholders = Route.useLoaderData();

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-4xl font-bold">Wishlist</h1>
      <p className="mt-2 opacity-70">
        Placeholders, read from and written to Postgres through{" "}
        <code>/api/placeholders</code>.
      </p>
      <AddPlaceholder />
      {placeholders.length === 0 ? (
        <p className="mt-6 opacity-60">No placeholder yet.</p>
      ) : (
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
      )}
    </main>
  );
};

export const Route = createFileRoute("/")({
  // The loader calls the API with `fetch`, from the browser.
  ssr: false,
  // oxlint-disable-next-line sort-keys -- `ssr` must come before `loader` for type inference
  loader: listPlaceholders,
  component: Home,
});
