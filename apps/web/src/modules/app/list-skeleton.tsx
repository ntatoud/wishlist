import type { ReactNode } from "react";

/**
 * A list's card while it loads: one row of `children` per item of `rows`.
 * Hidden from a screen reader, which hears the loading status instead.
 */
export const ListSkeleton = ({
  children,
  rowClassName,
  rows,
}: {
  readonly children: ReactNode;
  readonly rowClassName: string;
  readonly rows: readonly number[];
}) => (
  <ul
    aria-hidden="true"
    className="bg-card divide-y overflow-hidden rounded-2xl border"
  >
    {rows.map((row) => (
      <li className={rowClassName} key={row}>
        {children}
      </li>
    ))}
  </ul>
);
