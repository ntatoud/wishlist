import type { ReactNode } from "react";

import { ListCard } from "@zenvie/ui/list-card";

/**
 * A list's card while it loads: one row of `children` per item of `rows`.
 * Hidden from a screen reader, which hears the loading status instead.
 */
export const ListSkeleton = ({
  children,
  leading,
  rowClassName,
  rows,
}: {
  readonly children: ReactNode;
  /** A first row of its own, such as a table's header. */
  readonly leading?: ReactNode;
  readonly rowClassName: string;
  readonly rows: readonly number[];
}) => (
  <ListCard aria-hidden="true">
    {leading}
    {rows.map((row) => (
      <li className={rowClassName} key={row}>
        {children}
      </li>
    ))}
  </ListCard>
);
