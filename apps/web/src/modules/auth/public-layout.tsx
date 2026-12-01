import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Logo } from "@wishlist/brand/logo";
import { m } from "@wishlist/i18n/messages";

import { Backdrop } from "#/modules/app/backdrop.tsx";
import { LanguageSwitcher } from "#/modules/preferences/language-switcher.tsx";

const FRAME =
  "sm:bg-card/80 sm:max-w-md sm:rounded-3xl sm:border sm:p-8 sm:shadow-xl sm:backdrop-blur-md";

/**
 * The pages with no app around them (Sign-in, Sign-up, an Invite link): the
 * logo and the Language switcher above a column, centred, over the
 * `Backdrop`.
 */
export const PublicLayout = ({
  children,
  framed = true,
}: {
  readonly children: ReactNode;
  /** In a card from `sm`; a dead end stands on the page without one. */
  readonly framed?: boolean;
}) => (
  <div className="relative isolate flex min-h-dvh flex-col">
    <Backdrop />
    {/* From `md`, as wide as the app's top bar (`AppLayout`), so the logo stays put on signing in. */}
    <header className="pt-safe-4 md:pt-safe">
      <div className="px-safe-6 mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 md:h-16">
        <Link className="rounded-md" to="/">
          <Logo className="text-2xl" label={m.common_app_name()} />
        </Link>
        <LanguageSwitcher />
      </div>
    </header>
    <main className="px-safe-4 pb-safe-8 flex flex-1 flex-col justify-center pt-8">
      <div
        className={`motion-safe:animate-rise mx-auto flex w-full max-w-sm flex-col gap-6 ${framed ? FRAME : ""}`}
      >
        {children}
      </div>
    </main>
  </div>
);
