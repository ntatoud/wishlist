/**
 * Handles that would pass for the app itself. Sign-up refuses them as it
 * refuses a taken Handle, so nothing tells a reserved one from a used one.
 * The server alone knows this list: the shared Handle schema and the Sign-up
 * form do not, and the dev seed inserts `admin` directly.
 */
const RESERVED_HANDLES: ReadonlySet<string> = new Set([
  "admin",
  "administrator",
  "zenvie",
  "support",
  "help",
  "official",
  "team",
  "system",
  "root",
  "moderator",
]);

// The Handle schema already trimmed and lowercased it.
export const isReservedHandle = (handle: string): boolean =>
  RESERVED_HANDLES.has(handle);
