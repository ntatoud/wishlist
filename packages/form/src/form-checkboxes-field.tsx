import type { ReactElement } from "react";

import { Checkbox, CheckboxGroup } from "@wishlist/ui/checkbox";

import { FieldControlError } from "#/field-control-error.tsx";
import type { FieldOption } from "#/field-option.ts";
import { useFieldControl } from "#/use-field-control.ts";

/** A choice of none, one or several of `options`, of a field holding their values. */
export function FormCheckboxesField({
  options,
}: Readonly<{ options: readonly FieldOption[] }>): ReactElement {
  const control = useFieldControl<readonly string[]>();
  const { field, id, invalid, describedBy } = control;

  return (
    <>
      <CheckboxGroup
        id={id}
        name={field.name}
        value={[...field.state.value]}
        onValueChange={(value) => {
          control.change(value);
        }}
        onBlur={field.handleBlur}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      >
        {options.map((option) => (
          <label className="flex items-center gap-3 text-sm" key={option.value}>
            <Checkbox value={option.value} />
            {option.label}
          </label>
        ))}
      </CheckboxGroup>
      <FieldControlError control={control} />
    </>
  );
}
