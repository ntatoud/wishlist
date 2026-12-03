import type { ReactElement } from "react";

import { m } from "@wishlist/i18n/messages";
import { DatePicker } from "@wishlist/ui/date-picker";

import { FieldControlError } from "#/field-control-error.tsx";
import { useFieldControl } from "#/use-field-control.ts";

/** A calendar day, held as `YYYY-MM-DD`, or `""` for none: the shape a text field of a date had. */
export function FormDateField({
  "aria-label": ariaLabel,
}: Readonly<{ "aria-label"?: string }>): ReactElement {
  const control = useFieldControl();
  const { field, id, size, invalid, describedBy } = control;

  return (
    <>
      <DatePicker
        id={id}
        size={size}
        name={field.name}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        value={field.state.value === "" ? null : field.state.value}
        onValueChange={(value) => {
          control.change(value ?? "");
        }}
        // Text that is not a date keeps the value as it was: refuse the field until an edit, as the server would.
        onInvalidChange={(notADate) => {
          field.setErrorMap({
            onServer: notADate ? m.form_date_invalid() : undefined,
          });
        }}
        onBlur={field.handleBlur}
        // The calendar takes the focus from the input: the field is touched when it closes.
        onOpenChange={(open) => {
          if (!open) {
            field.handleBlur();
          }
        }}
      />
      <FieldControlError control={control} />
    </>
  );
}
