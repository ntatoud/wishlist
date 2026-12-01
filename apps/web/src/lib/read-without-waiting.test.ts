import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vite-plus/test";

import { readWithoutWaiting } from "#/lib/read-without-waiting.ts";

const query = (queryFn: () => Promise<string>) => ({
  queryFn,
  queryKey: ["flags"],
  staleTime: 60_000,
});

const newQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe("reading without waiting", () => {
  it("reads when nothing is cached", async () => {
    await expect(
      readWithoutWaiting(
        newQueryClient(),
        query(async () => await Promise.resolve("read")),
        "fallback"
      )
    ).resolves.toBe("read");
  });

  it("answers stale data at once, and reads it again in the background", async () => {
    const queryClient = newQueryClient();
    queryClient.setQueryData(["flags"], "cached", { updatedAt: 0 });

    await expect(
      readWithoutWaiting(
        queryClient,
        query(async () => await Promise.resolve("read")),
        "fallback"
      )
    ).resolves.toBe("cached");

    await vi.waitFor(() => {
      expect(queryClient.getQueryData(["flags"])).toBe("read");
    });
  });

  it("answers the fallback when the read fails, rather than failing", async () => {
    await expect(
      readWithoutWaiting(
        newQueryClient(),
        query(async () => await Promise.reject(new Error("down"))),
        "fallback"
      )
    ).resolves.toBe("fallback");
  });

  it("keeps the cached data when the read in the background fails", async () => {
    const queryClient = newQueryClient();
    queryClient.setQueryData(["flags"], "cached", { updatedAt: 0 });

    await expect(
      readWithoutWaiting(
        queryClient,
        query(async () => await Promise.reject(new Error("down"))),
        "fallback"
      )
    ).resolves.toBe("cached");
    await vi.waitFor(() => {
      expect(queryClient.getQueryState(["flags"])?.fetchStatus).toBe("idle");
    });
    expect(queryClient.getQueryData(["flags"])).toBe("cached");
  });
});
