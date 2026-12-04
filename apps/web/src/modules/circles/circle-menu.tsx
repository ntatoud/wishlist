import { useQueryClient } from "@tanstack/react-query";
import { Effect } from "effect";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";

import type { Circle } from "@zenvie/contracts/circles/circle";
import { m } from "@zenvie/i18n/messages";
import { useAlertDialogController } from "@zenvie/ui/alert-dialog";
import { buttonVariants } from "@zenvie/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@zenvie/ui/menu";
import { useResponsiveDialogController } from "@zenvie/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { CircleNameDialog } from "#/modules/circles/circle-name-dialog.tsx";
import { DeleteCircleDialog } from "#/modules/circles/delete-circle-dialog.tsx";
import { refetchCircles } from "#/modules/circles/refetch-circles.ts";

/** Rename and delete the Circle. */
export const CircleMenu = ({ circle }: { readonly circle: Circle }) => {
  // Each item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const rename = useResponsiveDialogController();
  const remove = useAlertDialogController();

  const client = useQueryClient();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-label={m.circles_menu({ name: circle.name })}
              className={buttonVariants({ size: "icon", variant: "ghost" })}
              type="button"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem onSelect={async () => await rename.open()}>
            <PencilIcon aria-hidden />
            {m.circles_rename()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <Trash2Icon aria-hidden />
            {m.circles_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <CircleNameDialog
        controller={rename}
        failed={m.circles_rename_failed()}
        initialName={circle.name}
        save={(payload) =>
          api.circles.rename
            .effect({ params: { id: circle.id }, payload })
            .pipe(
              // Renamed, or found gone: either way the list is read again.
              Effect.ensuring(
                Effect.promise(async () => {
                  await refetchCircles({ client });
                })
              )
            )
        }
        submitLabel={m.circles_rename()}
        title={m.circles_rename_title({ name: circle.name })}
      />
      <DeleteCircleDialog circle={circle} controller={remove} />
    </>
  );
};
