import { useQuery } from "@tanstack/react-query";

import type { UserListItem } from "@wishlist/contracts/users/user-list-item";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Skeleton } from "@wishlist/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@wishlist/ui/table";

import { api } from "#/lib/api.ts";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { UserMark } from "#/modules/app/user-mark.tsx";

const SKELETON_ROWS = [0, 1, 2] as const;

const Rows = ({
  users,
}: {
  readonly users: readonly (typeof UserListItem.Type)[];
}) => (
  <TableContainer className="bg-card rounded-2xl border">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{m.admin_users_name()}</TableHead>
          <TableHead>{m.auth_handle_label()}</TableHead>
          <TableHead>{m.auth_email_label()}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <span className="flex items-center gap-3">
                <UserMark pictureHash={null} size="sm" userId={user.id} />
                {user.displayName}
              </span>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {m.common_handle({ handle: user.handle })}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {user.email}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

export const UsersTable = () => {
  const users = useQuery(api.users.list.queryOptions());

  const retry = async () => {
    await users.refetch();
  };

  return matchQuery(users, {
    Error: () => (
      <RetryAlert
        isRetrying={users.isFetching}
        message={m.admin_users_load_failed()}
        onRetry={retry}
      />
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.admin_users_loading()}</output>
        <ul
          aria-hidden="true"
          className="bg-card divide-y overflow-hidden rounded-2xl border"
        >
          <li className="h-12" />
          {SKELETON_ROWS.map((row) => (
            <li className="flex h-12 items-center px-4" key={row}>
              <Skeleton className="h-4 w-1/2" />
            </li>
          ))}
        </ul>
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-4">
        <RefreshFailedAlert
          error={refreshError}
          message={m.admin_users_refresh_failed()}
        />
        <Rows users={data} />
      </div>
    ),
  });
};
