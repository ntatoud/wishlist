import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { SubmitEvent } from "react";

import { api } from "#/lib/api.ts";

const LABEL_MAX_LENGTH = 200;

export const CreateForm = () => {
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
