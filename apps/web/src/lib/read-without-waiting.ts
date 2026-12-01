import type {
  QueryClient,
  QueryExecuteOptions,
  QueryKey,
} from "@tanstack/react-query";

/**
 * The data of `options` without waiting on a read: the cached data, read
 * again in the background once stale, and kept when that read fails. With
 * nothing cached, it waits for the read, and answers `fallback` if it fails;
 * the next call tries again.
 */
export const readWithoutWaiting = async <T, Key extends QueryKey>(
  queryClient: QueryClient,
  options: QueryExecuteOptions<T, Error, T, T, Key>,
  fallback: T
): Promise<T> => {
  queryClient.query(options).catch(() => null);

  try {
    return await queryClient.query({ ...options, staleTime: "static" });
  } catch {
    return fallback;
  }
};
