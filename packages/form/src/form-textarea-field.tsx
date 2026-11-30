import type { ComponentProps, ReactElement } from "react";

import { Textarea } from "@wishlist/ui/textarea";

import { FieldControlError } from "#/field-control-error.tsx";
import { useFieldControl } from "#/use-field-control.ts";

export function FormTextareaField({
  disabled,
  placeholder,
  "aria-label": ariaLabel,
}: Pick<
  ComponentProps<typeof Textarea>,
  "disabled" | "placeholder" | "aria-label"
>): ReactElement {
  const control = useFieldControl();
  const { field, id, invalid, describedBy } = control;

  return (
    <>
      <Textarea
        disabled={disabled}
        placeholder={placeholder}
        aria-label={ariaLabel}
        id={id}
        name={field.name}
        value={field.state.value}
        onValueChange={control.change}
        onBlur={field.handleBlur}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
      <FieldControlError control={control} />
    </>
  );
}
