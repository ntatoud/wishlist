import { Option } from "effect";

/** Above data still on screen: reading it again failed, when `error` holds one. */
export const RefreshFailedAlert = ({
  error,
  message,
}: {
  readonly error: Option.Option<unknown>;
  readonly message: string;
}) =>
  Option.isSome(error) ? (
    <p className="text-destructive text-sm" role="alert">
      {message}
    </p>
  ) : null;
