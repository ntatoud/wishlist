import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Effect } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { ListQueryStates, QueryStates } from "#/modules/app/query-states.tsx";

const messages = {
  loadFailed: "Could not load the fruits.",
  loading: "Loading the fruits",
  refreshFailed: "Could not refresh the fruits.",
};

const skeleton = <div aria-hidden="true">skeleton</div>;

/** Answers each read with the next of `answers`, an Error for a failed read; the last repeats. */
const answering = (
  answers: readonly [
    Error | readonly string[],
    ...(Error | readonly string[])[],
  ]
) => {
  let read = 0;

  return async (): Promise<readonly string[]> => {
    const answer = answers[Math.min(read, answers.length - 1)] ?? answers[0];
    read += 1;

    return await Effect.runPromise(
      answer instanceof Error ? Effect.fail(answer) : Effect.succeed(answer)
    );
  };
};

const Fruits = ({ fruits }: { readonly fruits: readonly string[] }) => (
  <ul aria-label="Fruits">
    {fruits.map((fruit) => (
      <li key={fruit}>{fruit}</li>
    ))}
  </ul>
);

const useFruits = (read: () => Promise<readonly string[]>) =>
  useQuery({ queryFn: read, queryKey: ["fruits"], retry: false });

const OneQuery = ({
  read,
  refreshFailed,
}: {
  readonly read: () => Promise<readonly string[]>;
  readonly refreshFailed?: string;
}) => (
  <QueryStates
    messages={{ ...messages, refreshFailed }}
    query={useFruits(read)}
    skeleton={skeleton}
  >
    {(fruits) => <Fruits fruits={fruits} />}
  </QueryStates>
);

const ListQuery = ({
  read,
}: {
  readonly read: () => Promise<readonly string[]>;
}) => (
  <ListQueryStates
    empty={<p>No fruit yet</p>}
    messages={messages}
    query={useFruits(read)}
    skeleton={skeleton}
  >
    {(fruits) => <Fruits fruits={fruits} />}
  </ListQueryStates>
);

const client = () => new QueryClient();

const renderWith = async (queryClient: QueryClient, node: React.ReactNode) =>
  await render(
    <QueryClientProvider client={queryClient}>{node}</QueryClientProvider>
  );

const pending = async (): Promise<readonly string[]> =>
  await Effect.runPromise(Effect.never);

describe(QueryStates, () => {
  it("tells a screen reader it loads, and hides the skeleton from it", async () => {
    await renderWith(client(), <OneQuery read={pending} />);

    await expect
      .element(page.getByRole("status"))
      .toHaveTextContent(messages.loading);
    await expect
      .element(page.getByText("skeleton"))
      .toHaveAttribute("aria-hidden", "true");
  });

  it("shows the data once loaded", async () => {
    await renderWith(client(), <OneQuery read={answering([["Apple"]])} />);

    await expect.element(page.getByText("Apple")).toBeVisible();
    await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  });

  it("says the load failed, and tries again", async () => {
    await renderWith(
      client(),
      <OneQuery read={answering([new Error("down"), ["Apple"]])} />
    );

    await expect
      .element(page.getByRole("alert").getByText(messages.loadFailed))
      .toBeVisible();

    await page.getByRole("button", { name: "Try again" }).click();

    await expect.element(page.getByText("Apple")).toBeVisible();
  });

  it("keeps the data on screen under a failed refresh", async () => {
    const queryClient = client();
    await renderWith(
      queryClient,
      <OneQuery
        read={answering([["Apple"], new Error("down")])}
        refreshFailed={messages.refreshFailed}
      />
    );
    await expect.element(page.getByText("Apple")).toBeVisible();

    await queryClient.refetchQueries({ queryKey: ["fruits"] });

    await expect
      .element(page.getByRole("alert"))
      .toHaveTextContent(messages.refreshFailed);
    await expect.element(page.getByText("Apple")).toBeVisible();
  });

  it("says nothing of a failed refresh without its message", async () => {
    const queryClient = client();
    await renderWith(
      queryClient,
      <OneQuery read={answering([["Apple"], new Error("down")])} />
    );
    await expect.element(page.getByText("Apple")).toBeVisible();

    await queryClient.refetchQueries({ queryKey: ["fruits"] });

    await expect.element(page.getByText("Apple")).toBeVisible();
    await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  });
});

describe(ListQueryStates, () => {
  it("shows the items once loaded", async () => {
    await renderWith(
      client(),
      <ListQuery read={answering([["Apple", "Pear"]])} />
    );

    await expect
      .element(page.getByRole("list", { name: "Fruits" }))
      .toHaveTextContent("ApplePear");
  });

  it("shows the empty state without an item", async () => {
    await renderWith(client(), <ListQuery read={answering([[]])} />);

    await expect.element(page.getByText("No fruit yet")).toBeVisible();
  });

  it("keeps the empty state on screen under a failed refresh", async () => {
    const queryClient = client();
    await renderWith(
      queryClient,
      <ListQuery read={answering([[], new Error("down")])} />
    );
    await expect.element(page.getByText("No fruit yet")).toBeVisible();

    await queryClient.refetchQueries({ queryKey: ["fruits"] });

    await expect
      .element(page.getByRole("alert"))
      .toHaveTextContent(messages.refreshFailed);
    await expect.element(page.getByText("No fruit yet")).toBeVisible();
  });

  it("says the load failed, and tries again", async () => {
    await renderWith(
      client(),
      <ListQuery read={answering([new Error("down"), ["Apple"]])} />
    );

    await expect
      .element(page.getByRole("alert").getByText(messages.loadFailed))
      .toBeVisible();

    await page.getByRole("button", { name: "Try again" }).click();

    await expect.element(page.getByText("Apple")).toBeVisible();
  });
});
