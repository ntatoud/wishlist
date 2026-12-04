import type {
  DataTag,
  QueryFunction,
  UseMutationOptions,
  UseQueryOptions,
} from "@tanstack/react-query";
import { Cause, Effect, Exit, Option } from "effect";

/** Rejects with the typed failure, so TanStack Query exposes it as `error`. */
const unwrap = <Success, Failure>(
  exit: Exit.Exit<Success, Failure>
): Success => {
  if (Exit.isSuccess(exit)) {
    return exit.value;
  }

  const error = Cause.findErrorOption(exit.cause);
  throw Option.getOrElse(error, () => Cause.squash(exit.cause));
};

const makeKey = (
  path: readonly string[],
  { type, input }: ProcedureKeyOptions = {}
): ProcedureKey => {
  if (type === undefined && input === undefined) {
    return [path];
  }

  return [
    path,
    { ...(type && { type }), ...(input !== undefined && { input }) },
  ];
};

type QueryOptionsOf<Success, Failure> = QueryOverrides<Success, Failure> & {
  readonly queryKey: QueryKeyOf<Success, Failure>;
  readonly queryFn: QueryFunction<Success, QueryKeyOf<Success, Failure>>;
};

type OperationType = "query" | "mutation";

/** TanStack Query matches keys partially: a shorter path, or no `type` or `input`, matches every entry below it. */
export type ProcedureKey = readonly [
  path: readonly string[],
  options?: ProcedureKeyOptions,
];

/** The shape of `ManagedRuntime.runPromiseExit`. */
type Run<Requirements, ER> = <Success, Failure>(
  effect: Effect.Effect<Success, Failure, Requirements>,
  options?: { readonly signal?: AbortSignal }
) => Promise<Exit.Exit<Success, Failure | ER>>;

type QueryKeyOf<Success, Failure> = DataTag<ProcedureKey, Success, Failure>;

type QueryOverrides<Success, Failure> = Omit<
  UseQueryOptions<Success, Failure, Success, QueryKeyOf<Success, Failure>>,
  "queryKey" | "queryFn"
>;

type QueryArgs<Input, Success, Failure> = QueryOverrides<Success, Failure> &
  (undefined extends Input
    ? { readonly input?: Input }
    : { readonly input: Input });

export interface Procedure<Input, Success, Failure> {
  /** The call itself, its runtime provided, failing with the endpoint's typed errors. */
  readonly effect: (
    ...args: undefined extends Input ? [input?: Input] : [input: Input]
  ) => Effect.Effect<Success, Failure>;

  readonly key: (options?: {
    readonly type?: OperationType;
    readonly input?: Input;
  }) => ProcedureKey;

  readonly queryOptions: (
    ...args: undefined extends Input
      ? [options?: QueryArgs<Input, Success, Failure>]
      : [options: QueryArgs<Input, Success, Failure>]
  ) => QueryOptionsOf<Success, Failure>;

  readonly mutationOptions: <TOnMutateResult = unknown>(
    overrides?: Omit<
      UseMutationOptions<Success, Failure, Input, TOnMutateResult>,
      "mutationKey" | "mutationFn"
    >
  ) => UseMutationOptions<Success, Failure, Input, TOnMutateResult>;
}

export const makeProcedure = <Input, Success, Failure, Requirements, ER>(
  path: readonly string[],
  effect: (input: Input) => Effect.Effect<Success, Failure, Requirements>,
  run: Run<Requirements, ER>
): Procedure<Input, Success, Failure | ER> => {
  // An interrupted call aborts the run, which interrupts the request.
  const provided = (input?: Input): Effect.Effect<Success, Failure | ER> =>
    Effect.flatten(
      Effect.promise(
        async (signal) =>
          // SAFETY: `Procedure` requires `input` unless `Input` admits undefined.
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY
          await run(effect(input as Input), { signal })
      )
    );

  // Written against the widest argument: the conditional tuple of `Procedure` does not resolve
  // while `Input` is generic.
  const queryOptions = (
    options?: QueryOverrides<Success, Failure | ER> & { readonly input?: Input }
  ): QueryOptionsOf<Success, Failure | ER> => {
    const { input, ...overrides } = options ?? {};

    return {
      ...overrides,
      // A cancelled query interrupts the Effect, which aborts the request.
      queryFn: async ({ signal }: { readonly signal: AbortSignal }) =>
        await Effect.runPromiseExit(provided(input), { signal }).then(unwrap),
      // SAFETY: the query function resolves with `Success` and rejects with
      // `Failure | ER`, which is what the tag claims.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY
      queryKey: makeKey(path, { input, type: "query" }) as QueryKeyOf<
        Success,
        Failure | ER
      >,
    };
  };

  return {
    effect: (...[input]) => provided(input),
    key: (options) => makeKey(path, options),
    mutationOptions: (overrides) => ({
      ...overrides,
      mutationFn: async (input) =>
        await Effect.runPromiseExit(provided(input)).then(unwrap),
      mutationKey: makeKey(path, { type: "mutation" }),
    }),
    queryOptions,
  };
};

interface ProcedureKeyOptions {
  readonly type?: OperationType;
  readonly input?: unknown;
}
