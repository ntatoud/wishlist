import type { ReactNode } from "react";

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
  <ul
    aria-hidden="true"
    className="bg-card divide-y overflow-hidden rounded-2xl border"
  >
    {leading}
    {rows.map((row) => (
      <li className={rowClassName} key={row}>
        {children}
      </li>
    ))}
  </ul>
);
