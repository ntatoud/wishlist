"use client";

import { createContext, use } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@wishlist/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  useDrawerController,
} from "@wishlist/ui/drawer";
import type { DrawerController } from "@wishlist/ui/drawer";

import { useIsMobile } from "#/hooks/use-mobile.ts";

const AsDrawer = createContext(false);

/** A `Dialog` on a laptop, a `Drawer` on a phone. Its controller opens either. */
function ResponsiveDialog({
  controller,
  onOpenChange,
  children,
}: {
  controller: ResponsiveDialogController;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}): ReactElement {
  const asDrawer = useIsMobile();

  const handleOpenChange = (open: boolean): void => {
    onOpenChange?.(open);
  };

  return (
    <AsDrawer value={asDrawer}>
      {asDrawer ? (
        <Drawer controller={controller} onOpenChange={handleOpenChange}>
          {children}
        </Drawer>
      ) : (
        <Dialog controller={controller} onOpenChange={handleOpenChange}>
          {children}
        </Dialog>
      )}
    </AsDrawer>
  );
}

interface PartProps {
  className?: string | undefined;
  children?: ReactNode;
}

/** `size` reaches the drawer only: a dialog on a laptop has room. */
function ResponsiveDialogContent({
  size,
  ...props
}: PartProps & { size?: "default" | "tall" | undefined }): ReactElement {
  return use(AsDrawer) ? (
    <DrawerContent size={size} {...props} />
  ) : (
    <DialogContent {...props} />
  );
}

function ResponsiveDialogHeader(props: ComponentProps<"div">): ReactElement {
  return use(AsDrawer) ? (
    <DrawerHeader {...props} />
  ) : (
    <DialogHeader {...props} />
  );
}

function ResponsiveDialogFooter(props: ComponentProps<"div">): ReactElement {
  return use(AsDrawer) ? (
    <DrawerFooter {...props} />
  ) : (
    <DialogFooter {...props} />
  );
}

function ResponsiveDialogTitle(props: PartProps): ReactElement {
  return use(AsDrawer) ? (
    <DrawerTitle {...props} />
  ) : (
    <DialogTitle {...props} />
  );
}

function ResponsiveDialogDescription(props: PartProps): ReactElement {
  return use(AsDrawer) ? (
    <DrawerDescription {...props} />
  ) : (
    <DialogDescription {...props} />
  );
}

/** A drawer's controller, which a dialog takes too: the one the dialog is created with keeps working across sizes. */
const useResponsiveDialogController = useDrawerController;

type ResponsiveDialogController = DrawerController;

export {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useResponsiveDialogController,
};

export type { ResponsiveDialogController };
