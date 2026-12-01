import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { HandleDialog } from "#/modules/account/handle-dialog.tsx";

/** The User's Handle, with Edit, which opens the form to change it. */
export const HandleSetting = ({
  user,
  valueClassName,
}: {
  readonly user: typeof User.Type;
  readonly valueClassName: string;
}) => {
  const edit = useResponsiveDialogController();

  return (
    <AccountSetting label={m.auth_handle_label()}>
      <div className="flex w-full items-center justify-between gap-3 @xl:justify-end">
        <span className={valueClassName}>
          {m.common_handle({ handle: user.handle })}
        </span>
        <Button
          aria-label={m.account_handle_edit_label()}
          className="-mr-3"
          onClick={async () => await edit.open()}
          size="sm"
          variant="ghost"
        >
          {m.account_handle_edit()}
        </Button>
      </div>
      <HandleDialog controller={edit} user={user} />
    </AccountSetting>
  );
};
