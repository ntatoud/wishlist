import { useQuery } from "@tanstack/react-query";
import type { Placeholder } from "@wishlist/contracts/placeholders/placeholder";
import { matchQuery } from "@wishlist/ui-state";
import { DateTime, Option } from "effect";

import { api } from "#/lib/api.ts";

const Items = ({ placeholders }: { placeholders: readonly Placeholder[] }) => {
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

export const List = () => {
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
        <Items placeholders={data} />
      </>
    ),
  });
};
