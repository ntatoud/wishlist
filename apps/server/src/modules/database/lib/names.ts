import { String } from "effect";

// Columns are snake_case in Postgres and camelCase in TypeScript: every client
// of the database, test clients included, translates both ways.
export const nameTransforms = {
  transformQueryNames: String.camelToSnake,
  transformResultNames: String.snakeToCamel,
};
