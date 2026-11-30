# API errors are tagged structs, not error classes

An error an endpoint declares in `packages/contracts` (such as `EmailAlreadyUsed`) is a `Schema.TaggedStruct`: plain data on the wire, with its HTTP status set where the endpoint declares it (`error: EmailAlreadyUsed.pipe(HttpApiSchema.status(409))`). We chose it over a `Schema.TaggedError` class because an error class is the server's concern, not the wire's, and because the class factory `Schema.TaggedError<Self>()(...)` trips `unicorn/throw-new-error`, so each one needed an `oxlint-disable` that a human must approve. mattpocock/cookout keeps its wire errors as plain structs too.

## Consequences

- The server fails with `EmailAlreadyUsed.make({})`, and the web app recognises it with `Schema.is(EmailAlreadyUsed)`: both still match on `_tag`.
- Export no type of the same name beside the schema (`no-redeclare`); write `typeof EmailAlreadyUsed.Type`.
- An error that never leaves the server (`DatabaseUnreachable`) may stay a `Schema.TaggedError` class.
