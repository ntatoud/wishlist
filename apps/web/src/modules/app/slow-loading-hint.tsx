import { LoaderCircleIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { m } from "@wishlist/i18n/messages";

/** A warm read answers well before; past this, the database is likely waking up. */
export const SLOW_LOADING_AFTER_MS = 2500;

/**
 * Says the app is waking up once a load has run past `SLOW_LOADING_AFTER_MS`,
 * as on a cold start: until then the skeleton says enough.
 */
export const SlowLoadingHint = () => {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, SLOW_LOADING_AFTER_MS);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  if (!isSlow) {
    return null;
  }

  return (
    <p className="text-muted-foreground motion-safe:animate-rise flex items-center gap-2 text-sm">
      <LoaderCircleIcon aria-hidden="true" className="size-4 animate-spin" />
      {m.app_slow_loading()}
    </p>
  );
};
