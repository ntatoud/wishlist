import type { ComponentProps, ReactElement } from "react";

import { Input } from "@wishlist/ui/input";

import { FieldControlError } from "#/field-control-error.tsx";
import { useFieldControl } from "#/use-field-control.ts";

export function FormTextField({
  autoComplete,
  disabled,
  placeholder,
  type,
  inputMode,
  "aria-label": ariaLabel,
}: Pick<
  ComponentProps<typeof Input>,
  | "autoComplete"
  | "disabled"
  | "placeholder"
  | "type"
  | "inputMode"
  | "aria-label"
>): ReactElement {
  const control = useFieldControl();
  const { field, id, size, invalid, describedBy } = control;

  return (
    <>
      <Input
        autoComplete={autoComplete}
        disabled={disabled}
        placeholder={placeholder}
        type={type}
        inputMode={inputMode}
        aria-label={ariaLabel}
        id={id}
        name={field.name}
        size={size}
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
