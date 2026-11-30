// PROTOTYPE: picks the chrome variant from `?variant=`.
import type { ReactNode } from "react";

import { PrototypeSwitcher, useVariant } from "./prototype-switcher.tsx";
import { VariantA } from "./variant-a-sidebar.tsx";
import { VariantB } from "./variant-b-top-bar.tsx";
import { VariantC } from "./variant-c-bottom-tabs.tsx";

const byKey = { A: VariantA, B: VariantB, C: VariantC };

export const PrototypeAppLayout = ({ name, children }: { name: string; children: ReactNode }) => {
  const Variant = byKey[useVariant()];
  return (
    <>
      <Variant name={name}>{children}</Variant>
      <PrototypeSwitcher />
    </>
  );
};
