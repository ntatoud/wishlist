import { DialogClose } from "@ui-sdk/react/dialog";
import { XIcon } from "lucide-react";
import type { ReactElement } from "react";

import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";

export function DialogCloseButton(): ReactElement {
  return (
    <DialogClose
      render={
        <Button
          variant="ghost"
          className="bg-secondary absolute top-4 right-4"
          size="icon-sm"
        />
      }
    >
      <XIcon />
      <span className="sr-only">{m.ui_close()}</span>
    </DialogClose>
  );
}
