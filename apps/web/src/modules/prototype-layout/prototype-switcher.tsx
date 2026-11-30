// PROTOTYPE: floating variant switcher, dev builds only.
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect } from "react";

export const VARIANTS = [
  { key: "A", name: "Sidebar" },
  { key: "B", name: "Top bar" },
  { key: "C", name: "Bottom tabs" },
] as const;

export type VariantKey = (typeof VARIANTS)[number]["key"];

export const useVariant = (): VariantKey => {
  const search = useSearch({ strict: false }) as { variant?: string };
  return VARIANTS.find((v) => v.key === search.variant)?.key ?? "A";
};

export const PrototypeSwitcher = () => {
  const navigate = useNavigate();
  const current = useVariant();
  const index = VARIANTS.findIndex((v) => v.key === current);

  const go = (step: number) => {
    const next = VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length];
    void navigate({
      replace: true,
      search: ((prev: Record<string, unknown>) => ({ ...prev, variant: next?.key })) as never,
      to: ".",
    });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-2 py-1 text-background text-sm shadow-lg">
      <button aria-label="Previous variant" className="rounded-full p-1 hover:bg-background/20" onClick={() => go(-1)} type="button">
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="min-w-32 text-center font-mono">
        {current} ({VARIANTS[index]?.name})
      </span>
      <button aria-label="Next variant" className="rounded-full p-1 hover:bg-background/20" onClick={() => go(1)} type="button">
        <ChevronRightIcon className="size-4" />
      </button>
    </div>
  );
};
