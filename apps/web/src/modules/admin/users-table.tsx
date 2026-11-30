import { useQuery } from "@tanstack/react-query";
import { Option } from "effect";

import type { UserListItem } from "@wishlist/contracts/users/user-list-item";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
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

const SKELETON_ROWS = [0, 1, 2] as const;

const Rows = ({
  users,
}: {
  readonly users: readonly (typeof UserListItem.Type)[];
}) => (
  <TableContainer className="rounded-xl border">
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
            <TableCell>{user.displayName}</TableCell>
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
      <p
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>{m.admin_users_load_failed()}</span>
        <Button
          disabled={users.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          {m.common_try_again()}
        </Button>
      </p>
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.admin_users_loading()}</output>
        <ul aria-hidden="true" className="divide-y rounded-xl border">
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
        {Option.isSome(refreshError) && (
          <p className="text-destructive text-sm" role="alert">
            {m.admin_users_refresh_failed()}
          </p>
        )}
        <Rows users={data} />
      </div>
    ),
  });
};
