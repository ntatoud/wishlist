import type { User } from "@wishlist/contracts/auth/current-user";
import type { ReactNode } from "react";

/** The pages of a signed-in User, under a header that names them. */
export const AuthenticatedLayout = ({
  user,
  children,
}: {
  readonly user: typeof User.Type;
  readonly children: ReactNode;
}) => (
  <div className="flex min-h-dvh flex-col">
    <header className="border-b">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4 px-8 py-4">
        <span className="font-heading font-semibold tracking-tight">
          Wishlist
        </span>
        <span className="text-muted-foreground text-sm">
          {user.displayName}
        </span>
      </div>
    </header>
    {children}
  </div>
);
