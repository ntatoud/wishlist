import { useLayoutEffect } from "react";
import type { ComponentProps, ReactNode } from "react";

import { FieldDescription } from "@wishlist/ui/field";

import { useRequiredFieldLayout } from "#/form-field.tsx";

export function FormDescription({
  children,
  className,
}: Pick<
  ComponentProps<typeof FieldDescription>,
  "children" | "className"
>): ReactNode {
  const { descriptionId, invalid, setHasDescription } =
    useRequiredFieldLayout("field.Description");

  useLayoutEffect(() => {
    setHasDescription(true);

    return (): void => {
      setHasDescription(false);
    };
  }, [setHasDescription]);

  // The error takes its place: a hint next to the error would mostly say the same thing twice.
  if (invalid) {
    return null;
  }

  return (
    <FieldDescription id={descriptionId} className={className}>
      {children}
    </FieldDescription>
  );
}
