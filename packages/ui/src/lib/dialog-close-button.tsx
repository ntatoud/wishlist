import { DialogClose } from "@ui-sdk/react/dialog";
import { Button } from "@wishlist/ui/button";
import { XIcon } from "lucide-react";
import type { ReactElement } from "react";

const closeLabel = "Close";

export function DialogCloseButton(): ReactElement {
  return (
    <DialogClose
      render={
        <Button
          variant="ghost"
          className="absolute top-2 right-2"
          size="icon-sm"
        />
      }
    >
      <XIcon />
      <span className="sr-only">{closeLabel}</span>
    </DialogClose>
  );
}
