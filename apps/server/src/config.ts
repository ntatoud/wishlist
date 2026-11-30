import { Config, Schema } from "effect";

const PositiveInt = Schema.Int.check(Schema.isGreaterThan(0));

export const DatabaseConfig = Config.all({
  maxConnections: Config.schema(PositiveInt, "DATABASE_MAX_CONNECTIONS").pipe(
    Config.withDefault(10)
  ),
  url: Config.Redacted("DATABASE_URL"),
});

export type DatabaseSettings = Config.Success<typeof DatabaseConfig>;
