import { MessageSquareIcon } from "lucide-react";

import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";
import { useResponsiveDialogController } from "@zenvie/ui/responsive-dialog";

import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { FeedbackDialog } from "#/modules/feedback/feedback-dialog.tsx";

/** The row of Send feedback: a phone has no avatar menu, so it opens the dialog from here too. */
export const SendFeedbackSetting = () => {
  const send = useResponsiveDialogController();

  return (
    <AccountSetting
      description={m.feedback_setting_description()}
      label={m.feedback_title()}
    >
      <Button onClick={async () => await send.open()} variant="outline">
        <MessageSquareIcon aria-hidden />
        {m.feedback_open()}
      </Button>
      <FeedbackDialog controller={send} />
    </AccountSetting>
  );
};
