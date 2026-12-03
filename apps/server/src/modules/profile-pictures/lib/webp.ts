import { Option } from "effect";

interface Size {
  readonly width: number;
  readonly height: number;
}

// The layout of a WebP's first bytes (RFC 9649): `RIFF`, its size, `WEBP`,
// then the first chunk's FourCC, its size and its data.
const FOURCC_BYTES = 4;
const RIFF_AT = 0;
const WEBP_AT = 8;
const CHUNK_AT = 12;
const DATA_AT = 20;
const HEADER_BYTES = 30;

// `VP8 `, lossy: a key frame's start code, then two 14-bit dimensions.
const VP8_START_CODE = "9d012a";
const VP8_START_CODE_AT = 23;
const VP8_START_CODE_END = 26;
const VP8_WIDTH_AT = 26;
const VP8_HEIGHT_AT = 28;
const FOURTEEN_BITS = 16_384;

// `VP8L`, lossless: a signature byte, then 14 bits of width - 1 and 14 of
// height - 1, in one little-endian word.
const VP8L_SIGNATURE = 0x2f;
const VP8L_SIZE_AT = 21;

// `VP8X`, extended: 4 bytes of flags, then two 24-bit dimensions minus one.
const VP8X_WIDTH_AT = 24;
const VP8X_HEIGHT_AT = 27;
const SIXTEEN_BITS = 65_536;

const uint24 = (view: DataView, offset: number) =>
  view.getUint16(offset, true) +
  view.getUint8(offset + Uint16Array.BYTES_PER_ELEMENT) * SIXTEEN_BITS;

const fourcc = (bytes: Uint8Array, offset: number) =>
  new TextDecoder("latin1").decode(
    bytes.subarray(offset, offset + FOURCC_BYTES)
  );

const vp8Size = (bytes: Uint8Array, view: DataView): Option.Option<Size> =>
  Buffer.from(bytes.subarray(VP8_START_CODE_AT, VP8_START_CODE_END)).toString(
    "hex"
  ) === VP8_START_CODE
    ? Option.some({
        height: view.getUint16(VP8_HEIGHT_AT, true) % FOURTEEN_BITS,
        width: view.getUint16(VP8_WIDTH_AT, true) % FOURTEEN_BITS,
      })
    : Option.none();

const vp8lSize = (bytes: Uint8Array, view: DataView): Option.Option<Size> => {
  if (bytes[DATA_AT] !== VP8L_SIGNATURE) {
    return Option.none();
  }

  const bits = view.getUint32(VP8L_SIZE_AT, true);

  return Option.some({
    height: (Math.floor(bits / FOURTEEN_BITS) % FOURTEEN_BITS) + 1,
    width: (bits % FOURTEEN_BITS) + 1,
  });
};

const vp8xSize = (_bytes: Uint8Array, view: DataView): Option.Option<Size> =>
  Option.some({
    height: uint24(view, VP8X_HEIGHT_AT) + 1,
    width: uint24(view, VP8X_WIDTH_AT) + 1,
  });

/** How each kind of first chunk holds the canvas size. */
const sizeOfChunk = new Map([
  ["VP8 ", vp8Size],
  ["VP8L", vp8lSize],
  ["VP8X", vp8xSize],
]);

/**
 * The canvas size of a WebP, read from its header, or none when `bytes` is
 * not a WebP by its first bytes.
 */
export const webpSize = (bytes: Uint8Array): Option.Option<Size> => {
  if (
    bytes.length < HEADER_BYTES ||
    fourcc(bytes, RIFF_AT) !== "RIFF" ||
    fourcc(bytes, WEBP_AT) !== "WEBP"
  ) {
    return Option.none();
  }

  const sizeOf = sizeOfChunk.get(fourcc(bytes, CHUNK_AT));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return sizeOf === undefined ? Option.none() : sizeOf(bytes, view);
};
