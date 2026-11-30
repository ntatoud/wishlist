import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";

/** A load that failed: what failed, and a button to try again. */
export const RetryAlert = ({
  isRetrying,
  message,
  onRetry,
}: {
  readonly isRetrying: boolean;
  readonly message: string;
  readonly onRetry: () => Promise<void>;
}) => (
  <p className="text-destructive flex items-center gap-2 text-sm" role="alert">
    <span>{message}</span>
    <Button disabled={isRetrying} onClick={onRetry} size="sm" variant="link">
      {m.common_try_again()}
    </Button>
  </p>
);
