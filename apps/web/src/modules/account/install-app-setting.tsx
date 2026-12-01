import { m } from "@wishlist/i18n/messages";

import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { InstallAppButton } from "#/modules/pwa/install-app-button.tsx";
import { useInstallMethod } from "#/modules/pwa/install-prompt.ts";

/** The row of Install the app, gone with its button: in the installed app, and on the server. */
export const InstallAppSetting = () => {
  const method = useInstallMethod();

  if (method === "installed" || method === "unknown") {
    return null;
  }

  return (
    <AccountSetting
      description={m.account_install_description()}
      label={m.pwa_install()}
    >
      <InstallAppButton />
    </AccountSetting>
  );
};
