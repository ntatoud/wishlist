import { PencilIcon } from "lucide-react";

import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { DisplayNameDialog } from "#/modules/account/display-name-dialog.tsx";

/** The User's display name, with Edit, which opens the form to change it. */
export const DisplayNameSetting = ({
  user,
  valueClassName,
}: {
  readonly user: typeof User.Type;
  readonly valueClassName: string;
}) => {
  const edit = useResponsiveDialogController();

  return (
    <AccountSetting label={m.auth_display_name_label()}>
      <div className="flex items-center gap-3">
        <span className={valueClassName}>{user.displayName}</span>
        <Button
          aria-label={m.account_display_name_edit_label()}
          onClick={async () => await edit.open()}
          size="sm"
          variant="outline"
        >
          <PencilIcon aria-hidden data-icon="inline-start" />
          {m.account_display_name_edit()}
        </Button>
      </div>
      <DisplayNameDialog controller={edit} user={user} />
    </AccountSetting>
  );
};
