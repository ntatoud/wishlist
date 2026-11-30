import { ComboboxClear, ComboboxTrigger } from "@ui-sdk/react/combobox";
import { ChevronDownIcon, XIcon } from "lucide-react";
import type { ReactElement } from "react";

import { m } from "@wishlist/i18n/messages";
import { InputGroupAddon, InputGroupButton } from "@wishlist/ui/input-group";

/** The button that empties the input, or else the one that shows the options. */
export function ComboboxInputButtons({
  disabled,
  showClear,
  showTrigger,
}: Readonly<{
  disabled: boolean;
  showClear: boolean;
  showTrigger: boolean;
}>): ReactElement {
  return (
    <InputGroupAddon align="inline-end">
      {showClear && (
        <ComboboxClear
          render={<InputGroupButton variant="ghost" size="icon-xs" />}
          aria-label={m.ui_clear()}
          disabled={disabled}
        >
          <XIcon aria-hidden="true" />
        </ComboboxClear>
      )}
      {showTrigger && !showClear && (
        <ComboboxTrigger
          render={<InputGroupButton variant="ghost" size="icon-xs" />}
          aria-label={m.ui_show_options()}
          disabled={disabled}
        >
          <ChevronDownIcon
            aria-hidden="true"
            className="text-muted-foreground"
          />
        </ComboboxTrigger>
      )}
    </InputGroupAddon>
  );
}
