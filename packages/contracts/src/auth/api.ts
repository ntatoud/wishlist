import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { ChangeDisplayName } from "#/auth/change-display-name.ts";
import { User } from "#/auth/current-user.ts";
import { DataExport, DataExportInput } from "#/auth/data-export.ts";
import { DeleteMeInput } from "#/auth/delete-me.ts";
import { DevSignInInput, DevSignInUnavailable } from "#/auth/dev-sign-in.ts";
import { EmailAlreadyUsed } from "#/auth/email-already-used.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import { SignInInput, SignInRefused } from "#/auth/sign-in.ts";
import { SignedUpUser, SignUpInput } from "#/auth/sign-up.ts";
import { WrongPassword } from "#/auth/wrong-password.ts";
import {
  HTTP_CONFLICT,
  HTTP_CREATED,
  HTTP_FORBIDDEN,
  HTTP_NOT_FOUND,
  HTTP_UNAUTHORIZED,
} from "#/http-status.ts";
import { ChangeHandle } from "#/users/change-handle.ts";
import { HandleAlreadyUsed } from "#/users/handle.ts";

export class AppAuthApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.post("signUp", "/auth/sign-up", {
      error: [
        EmailAlreadyUsed.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
        HandleAlreadyUsed.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
      ],
      payload: SignUpInput,
      success: SignedUpUser.pipe(HttpApiSchema.status(HTTP_CREATED)),
    }).annotateMerge(
      OpenApi.annotations({
        description:
          "Creates a User and signs them in: the answer sets the Session cookie. 409 when the email or the Handle is already used.",
      })
    )
  )
  .add(
    HttpApiEndpoint.post("signIn", "/auth/sign-in", {
      error: SignInRefused.pipe(HttpApiSchema.status(HTTP_UNAUTHORIZED)),
      payload: SignInInput,
    }).annotateMerge(
      OpenApi.annotations({
        description:
          "Signs a User in by their email or their Handle, and sets the Session cookie. 401 SignInRefused when no User has it or the password is wrong.",
      })
    )
  )
  .add(
    HttpApiEndpoint.get("me", "/auth/me", { success: User })
      .annotate(RequiredPermission, "me:read")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The signed-in User, with their Role. 401 without a Session.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("changeDisplayName", "/auth/me/display-name", {
      payload: ChangeDisplayName,
      success: User,
    })
      .annotate(RequiredPermission, "me:update")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Changes the signed-in User's display name, under Sign-up's rules, and answers the User. 400 when the name breaks them; 401 without a Session.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("deleteMe", "/auth/me/delete", {
      error: WrongPassword.pipe(HttpApiSchema.status(HTTP_FORBIDDEN)),
      payload: DeleteMeInput,
    })
      .annotate(RequiredPermission, "me:delete")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Deletes the signed-in User and everything of theirs, in one transaction: their Friendships (with every Reservation across them, both ways), their Wishlists with their Wishes and the Reservations on them, their Invite link and every Session. Their Handle and email become free. Clears the Session cookie. 403 WrongPassword, changing nothing, when the password is not theirs; 401 without a Session.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("exportMyData", "/auth/me/export", {
      error: WrongPassword.pipe(HttpApiSchema.status(HTTP_FORBIDDEN)),
      payload: DataExportInput,
      success: DataExport,
    })
      .annotate(RequiredPermission, "me:read")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The signed-in User's Data export, as a JSON attachment named `zenvie-export-<handle>-<YYYY-MM-DD>.json`: their details and their Sessions, never a password hash or a token. Takes their password again; the User's Sessions are the same after as before. 403 WrongPassword when the password is not theirs; 401 without a Session.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("devSignIn", "/auth/dev-sign-in", {
      error: DevSignInUnavailable.pipe(HttpApiSchema.status(HTTP_NOT_FOUND)),
      payload: DevSignInInput,
    }).annotateMerge(
      OpenApi.annotations({
        description:
          "Signs in as a User of `pnpm db:seed`, by email, and sets the Session cookie. Development only: 404 when the server is not in development or no seeded User has that email.",
      })
    )
  )
  .add(
    HttpApiEndpoint.put("changeHandle", "/auth/me/handle", {
      error: HandleAlreadyUsed.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
      payload: ChangeHandle,
      success: User,
    })
      .annotate(RequiredPermission, "me:update")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Changes the signed-in User's Handle, under Sign-up's rules, and answers the User. The old Handle is free for anyone at once. 400 when the Handle breaks the rules; 409 HandleAlreadyUsed when another User holds it, in any letter case, or it is reserved; 401 without a Session.",
        })
      )
  )
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Our own auth actions, beside yielded's `session` group: yielded has no browser action for Sign-up, and its Sign-in takes an email alone. Sign-in takes an email or a Handle. Sign-up creates the User and signs them in with the Session cookie; `me` answers the signed-in User, who changes their display name with `changeDisplayName`. Dev sign-in, answered only when the server runs in development, signs in as a User of `pnpm db:seed` by email.",
    })
  ) {}
