# API errors are tagged structs, not error classes

An error an endpoint declares in `packages/contracts` (such as `EmailAlreadyUsed`) is a `Schema.TaggedStruct`: plain data on the wire, with its HTTP status set where the endpoint declares it (`error: EmailAlreadyUsed.pipe(HttpApiSchema.status(409))`). We chose it over a `Schema.TaggedError` class because an error class is the server's concern, not the wire's: what the client gets is data, matched on its `_tag`. mattpocock/cookout keeps its wire errors as plain structs too.

## Consequences

- The server fails with `EmailAlreadyUsed.make({})`, and the web app recognises it with `Schema.is(EmailAlreadyUsed)`: both still match on `_tag`.
- Export no type of the same name beside the schema (`no-redeclare`); write `typeof EmailAlreadyUsed.Type`.
- An error that never leaves the server (`DatabaseUnreachable`) may stay a `Schema.TaggedError` class. `unicorn/throw-new-error` is off for the whole repo (`oxlint.config.ts`): it took that class factory for a throw.
