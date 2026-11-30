import { SheetDescription, SheetHeader, SheetTitle } from "@wishlist/ui/sheet";
import type { ReactElement } from "react";

const title = "Sidebar";
const description = "Displays the mobile sidebar.";

export function SidebarMobileHeader(): ReactElement {
  return (
    <SheetHeader className="sr-only">
      <SheetTitle>{title}</SheetTitle>
      <SheetDescription>{description}</SheetDescription>
    </SheetHeader>
  );
}
