import { ToastClose } from "@ui-sdk/react/toast";
import { XIcon } from "lucide-react";
import type { ReactElement } from "react";

import { m } from "@wishlist/i18n/messages";

export function ToastCloseButton(): ReactElement {
  return (
    <ToastClose
      aria-label={m.ui_close()}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 hit-area relative -m-1 rounded-md p-1 transition-colors focus-visible:ring-3 focus-visible:outline-none"
    >
      <XIcon className="size-4" aria-hidden="true" />
    </ToastClose>
  );
}
