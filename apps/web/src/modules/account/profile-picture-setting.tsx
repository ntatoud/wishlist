import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { ProfilePictureDialog } from "#/modules/account/profile-picture-dialog.tsx";
import { UserMark } from "#/modules/app/user-mark.tsx";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

// iOS hands over a HEIC photo as a JPEG, so these three cover every device.
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// What a phone's photo weighs at most before its crop; the upload is ~15 KB.
const MAX_PICKED_BYTES = 5_242_880;

/** Why the picked file is refused, or `null` to crop it. */
const refusalOf = (file: File): string | null => {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return m.account_picture_unsupported();
  }

  return file.size > MAX_PICKED_BYTES ? m.account_picture_too_large() : null;
};

/** The file as a `data:` URL, which the cropper and the canvas read. */
const dataUrlOf = async (file: File) => {
  let binary = "";

  for (const byte of new Uint8Array(await file.arrayBuffer())) {
    binary += String.fromCodePoint(byte);
  }

  return `data:${file.type};base64,${btoa(binary)}`;
};

/**
 * The User's Profile picture, or their generated one, with Change: it picks an
 * image from the device, refuses one too heavy or of another type, and opens
 * the crop of the one it keeps. With a picture, Remove takes it away at once,
 * with no confirmation: adding it back is as quick.
 */
export const ProfilePictureSetting = ({
  user,
}: {
  readonly user: typeof User.Type;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const crop = useResponsiveDialogController();
  const [src, setSrc] = useState<string | null>(null);
  // Why the picked file was refused, or why the removal failed.
  const [refusal, setRefusal] = useState<string | null>(null);
  const updateCurrentUser = useUpdateCurrentUser();

  const remove = useMutation(
    api.profilePictures.remove.mutationOptions({
      onError: () => {
        setRefusal(m.account_picture_remove_failed());
      },
      onSuccess: async () => {
        setRefusal(null);
        await updateCurrentUser({ ...user, pictureHash: null });
      },
    })
  );

  const pick = async (file: File) => {
    const refused = refusalOf(file);
    setRefusal(refused);

    if (refused === null) {
      setSrc(await dataUrlOf(file));
      await crop.open();
    }
  };

  return (
    <AccountSetting label={m.account_picture_label()}>
      <div className="flex w-full items-center justify-between gap-3 @xl:justify-end">
        <UserMark
          data-testid="profile-picture"
          pictureHash={user.pictureHash}
          size="lg"
          userId={user.id}
        />
        {user.pictureHash === null ? null : (
          <Button
            aria-label={m.account_picture_remove_label()}
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate({});
            }}
            size="sm"
            variant="ghost"
          >
            {m.account_picture_remove()}
          </Button>
        )}
        <Button
          aria-label={m.account_picture_change_label()}
          className="-mr-3"
          onClick={() => input.current?.click()}
          size="sm"
          variant="ghost"
        >
          {m.account_picture_change()}
        </Button>
        <input
          accept={ACCEPTED_TYPES.join(",")}
          aria-label={m.account_picture_file_label()}
          // Change opens it: it is no control of its own.
          hidden
          onChange={(event) => {
            const [file] = event.currentTarget.files ?? [];
            // The same file, picked again, is a change too.
            event.currentTarget.value = "";

            if (file !== undefined) {
              void pick(file);
            }
          }}
          ref={input}
          type="file"
        />
      </div>
      {refusal === null ? null : (
        <p className="text-destructive text-sm" role="alert">
          {refusal}
        </p>
      )}
      <ProfilePictureDialog
        controller={crop}
        onClosed={() => {
          setSrc(null);
        }}
        src={src}
        user={user}
      />
    </AccountSetting>
  );
};
