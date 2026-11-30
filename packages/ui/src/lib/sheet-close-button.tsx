import { DrawerClose } from "@ui-sdk/react/drawer";
import { Button } from "@wishlist/ui/button";
import { XIcon } from "lucide-react";
import type { ReactElement } from "react";

const closeLabel = "Close";

export function SheetCloseButton(): ReactElement {
  return (
    <DrawerClose
      render={
        <Button
          variant="ghost"
          className="bg-secondary absolute top-4 right-4"
          size="icon-sm"
        />
      }
    >
      <XIcon />
      <span className="sr-only">{closeLabel}</span>
    </DrawerClose>
  );
}
