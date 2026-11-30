// PROTOTYPE: floating variant switcher, dev builds only.
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect } from "react";

const KEYS = ["A", "B", "C"] as const;
export type VariantKey = (typeof KEYS)[number];

export const useVariant = (): VariantKey => {
  const search = useSearch({ strict: false }) as { variant?: string };
  return KEYS.find((k) => k === search.variant) ?? "A";
};

export const Switcher = ({ names }: { names: Record<VariantKey, string> }) => {
  const navigate = useNavigate();
  const current = useVariant();
  const index = KEYS.indexOf(current);
  const go = (step: number) =>
    void navigate({
      replace: true,
      search: ((prev: Record<string, unknown>) => ({ ...prev, variant: KEYS[(index + step + KEYS.length) % KEYS.length] })) as never,
      to: ".",
    });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;
  return (
    <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-2 py-1 text-background text-sm shadow-lg md:bottom-6">
      <button aria-label="Previous variant" className="rounded-full p-1" onClick={() => go(-1)} type="button"><ChevronLeftIcon className="size-4" /></button>
      <span className="min-w-36 text-center font-mono">{current} ({names[current]})</span>
      <button aria-label="Next variant" className="rounded-full p-1" onClick={() => go(1)} type="button"><ChevronRightIcon className="size-4" /></button>
    </div>
  );
};
