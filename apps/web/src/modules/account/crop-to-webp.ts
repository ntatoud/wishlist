import {
  PROFILE_PICTURE_SIZE,
  PROFILE_PICTURE_TYPE,
} from "@wishlist/contracts/profile-pictures/profile-picture";
import type { ImageCropArea } from "@wishlist/ui/image-cropper";

// A photo cropped to 256×256 weighs about 15 KB at this quality (ADR 0012).
const QUALITY = 0.85;
const WASM_QUALITY = 85;

/**
 * The canvas's pixels as WebP, through libwebp compiled to WebAssembly: for a
 * browser whose canvas encodes no WebP (Safari answers a PNG instead). Loaded
 * only there.
 */
const encodeInWasm = async (context: OffscreenCanvasRenderingContext2D) => {
  const { default: encode } = await import("@jsquash/webp/encode");

  return await encode(
    context.getImageData(0, 0, PROFILE_PICTURE_SIZE, PROFILE_PICTURE_SIZE),
    { quality: WASM_QUALITY }
  );
};

/**
 * The `area` of the image at `src`, resized to a Profile picture's square and
 * encoded as WebP: the bytes the server takes.
 */
export const cropToWebp = async (
  src: string,
  area: ImageCropArea
): Promise<Uint8Array<ArrayBuffer>> => {
  const image = new Image();

  image.src = src;
  await image.decode();

  const canvas = new OffscreenCanvas(
    PROFILE_PICTURE_SIZE,
    PROFILE_PICTURE_SIZE
  );

  const context = canvas.getContext("2d");

  if (context === null) {
    throw new Error("The browser gave no 2D canvas.");
  }

  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    PROFILE_PICTURE_SIZE,
    PROFILE_PICTURE_SIZE
  );

  const blob = await canvas.convertToBlob({
    quality: QUALITY,
    type: PROFILE_PICTURE_TYPE,
  });

  return new Uint8Array(
    blob.type === PROFILE_PICTURE_TYPE
      ? await blob.arrayBuffer()
      : await encodeInWasm(context)
  );
};
