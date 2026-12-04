import { useQueryClient } from "@tanstack/react-query";
import { Effect } from "effect";
import { PlusIcon } from "lucide-react";

import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";
import { useResponsiveDialogController } from "@zenvie/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { CircleNameDialog } from "#/modules/circles/circle-name-dialog.tsx";
import { refetchCircles } from "#/modules/circles/refetch-circles.ts";

/** A New Circle button that asks for the Circle's name, then creates it. */
export const NewCircleButton = ({
  variant = "outline",
}: {
  readonly variant?: "default" | "outline";
}) => {
  const dialog = useResponsiveDialogController();

  const client = useQueryClient();

  return (
    <>
      <Button
        onClick={async () => await dialog.open()}
        size="sm"
        variant={variant}
      >
        <PlusIcon aria-hidden />
        {m.circles_new()}
      </Button>
      <CircleNameDialog
        controller={dialog}
        failed={m.circles_create_failed()}
        initialName=""
        save={(payload) =>
          api.circles.create.effect({ payload }).pipe(
            Effect.tap(() =>
              Effect.promise(async () => {
                await refetchCircles({ client });
              })
            )
          )
        }
        submitLabel={m.circles_create_submit()}
        title={m.circles_create_title()}
      />
    </>
  );
};
