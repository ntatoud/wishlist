import { buildGreeting } from "./lib/impl.ts";

// Entry point: the only file other code imports. Implementation stays in lib/.
export const greet = (name: string): string => buildGreeting(name);
