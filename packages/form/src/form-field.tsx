import { useSelector } from "@tanstack/react-form";
import { cn } from "cn";
import { createContext, use, useId, useState } from "react";
import type { ComponentProps, ReactElement } from "react";

import { Field } from "@wishlist/ui/field";

import { useFieldContext } from "#/context.ts";
import type { Size } from "#/size.ts";

interface FieldLayout {
  id: string;
  invalid: boolean;
  size: Size;
  descriptionId: string;
  hasDescription: boolean;
  setHasDescription: (has: boolean) => void;
}

const FieldLayoutContext = createContext<FieldLayout | null>(null);

export function useFormFieldLayout(): FieldLayout | null {
  return use(FieldLayoutContext);
}

/** The layout of the `field.Root` around a part that has no meaning outside it, such as its label. */
export function useRequiredFieldLayout(part: string): FieldLayout {
  const layout = use(FieldLayoutContext);

  if (layout === null) {
    throw new Error(`${part} must be rendered in a field.Root`);
  }

  return layout;
}

export function FormField({
  size = "md",
  className,
  children,
}: { size?: Size } & Pick<
  ComponentProps<typeof Field>,
  "className" | "children"
>): ReactElement {
  const field = useFieldContext();

  const invalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid
  );

  // Not the field name: two forms on one page may both have a `title`.
  const id = useId();
  // The control names its description only once it is rendered: a reference to no element describes nothing.
  const [hasDescription, setHasDescription] = useState(false);

  const layout = {
    descriptionId: `${id}-description`,
    hasDescription,
    id,
    invalid,
    setHasDescription,
    size,
  };

  return (
    <FieldLayoutContext value={layout}>
      {/* One labelled control is not a group. */}
      <Field
        role={undefined}
        name={field.name}
        invalid={invalid}
        // Closer than the fields of a form are to each other, so a label, its control and its error read as one.
        className={cn("gap-2", className)}
      >
        {children}
      </Field>
    </FieldLayoutContext>
  );
}

export type { FieldLayout };
