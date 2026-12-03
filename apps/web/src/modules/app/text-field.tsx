import type { ComponentProps } from "react";

import type { FieldComponents } from "@wishlist/form";

/**
 * A text field under its `label`, in the children of its `form.AppField`:
 * `{(field) => <TextField field={field} label={…} />}`.
 */
export const TextField = ({
  field,
  label,
  ...props
}: ComponentProps<FieldComponents["Text"]> & {
  readonly field: FieldComponents;
  readonly label: string;
}) => (
  <field.Root>
    <field.Label>{label}</field.Label>
    <field.Text {...props} />
  </field.Root>
);
