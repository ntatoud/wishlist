/**
 * The system endpoints of the `Api` (`/health`). Touches no database. Nothing
 * outside this module imports its `lib/`.
 */
export { SystemHandlers as SystemModule } from "#/modules/system/lib/handlers.ts";
