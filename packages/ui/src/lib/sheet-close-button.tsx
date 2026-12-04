import { RiCloseLine } from "@remixicon/react";
import { DrawerClose } from "@ui-sdk/react/drawer";
import type { ReactElement } from "react";

import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";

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
      <RiCloseLine />
      <span className="sr-only">{m.ui_close()}</span>
    </DrawerClose>
  );
}
