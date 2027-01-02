import type {
  CameraMetadata,
  PersonMetadata,
  StreamMetadata,
  StreamMetadataUuid,
} from '../../common/stream-metadata.js';

export const METADATA_UUID: StreamMetadataUuid =
  'bda38ffc-5769-40bf-b523-ff792f342b65';

const METADATA_VERSION = 1;

/** Times of frames are counted in this, as in RTP: 90 000 in a second. */
export const CLOCK_RATE = 90_000;

// Parts of a H.264 stream (“NAL units”) by the last 5 bits of their first byte:
// up to 5 they are parts of the picture, number 6 has messages (“SEI”).
const LAST_PICTURE_UNIT = 5;
const MESSAGE_UNIT = 6;

// the type of message anyone may use, a UUID tells for what
const USER_DATA = 5;
const UUID_SIZE = 16;

const getHex = (data: Uint8Array) =>
  [...data].map((byte) => byte.toString(16).padStart(2, '0')).join('');

/** Where the next unit begins: each one is after the bytes 0, 0, 1. */
const findUnit = (data: Uint8Array, from: number) => {
  let at = data.indexOf(1, from + 2);
  while (at !== -1 && (data[at - 1] !== 0 || data[at - 2] !== 0)) {
    at = data.indexOf(1, at + 1);
  }

  return at === -1 ? data.length : at + 1;
};

/** The text in the messages of a unit that is from the tracker. */
const readMessages = (unit: Uint8Array) => {
  // 0, 0, 3 stands for 0, 0: so nothing in it looks like the start of a unit
  const data = unit.filter(
    (byte, at) => byte !== 3 || unit[at - 1] !== 0 || unit[at - 2] !== 0,
  );

  // after the first byte, which has the type of the unit
  let at = 1;

  // the sum of all bytes up to the first one that isn't 255
  const readNumber = () => {
    const end = data.findIndex((byte, index) => index >= at && byte !== 255);
    const number = (end - at) * 255 + (data[end] ?? 0);
    at = end + 1;

    return number;
  };

  // the last byte only marks the end
  while (at < data.length - 1) {
    const type = readNumber();
    const size = readNumber();
    const message = data.subarray(at, at + size);
    at += size;

    if (
      type === USER_DATA &&
      getHex(message.subarray(0, UUID_SIZE)) ===
        METADATA_UUID.replaceAll('-', '')
    ) {
      return new TextDecoder().decode(message.subarray(UUID_SIZE));
    }
  }

  return undefined;
};

/** The text the tracker has put in front of the picture of a H.264 frame. */
export const readMetadata = (frame: ArrayBuffer): string | undefined => {
  const data = new Uint8Array(frame);

  let start = findUnit(data, 0);
  while (start < data.length) {
    // eslint-disable-next-line no-bitwise
    const type = (data[start] ?? 0) & 0b1_1111;
    if (type > 0 && type <= LAST_PICTURE_UNIT) return undefined;

    const next = findUnit(data, start);
    if (type === MESSAGE_UNIT) {
      const text = readMessages(data.subarray(start, next - 3));
      if (text) return text;
    }

    start = next;
  }

  return undefined;
};

/** What the app knows to read. There is no use for the one of the plan. */
export type KnownMetadata = CameraMetadata | PersonMetadata;

/** Older trackers don't tell all of it, their version is the same. */
const withDefaults = (metadata: KnownMetadata): KnownMetadata =>
  metadata.kind === 'camera'
    ? {
        ...metadata,
        rooms: metadata.rooms ?? [],
        scene: metadata.scene && {
          ...metadata.scene,
          outlines: metadata.scene.outlines ?? [],
          tiles: metadata.scene.tiles ?? [],
          trails: metadata.scene.trails ?? [],
        },
      }
    : metadata;

/** `undefined` if it's nothing the app knows to read. */
export const parseMetadata = (text: string): KnownMetadata | undefined => {
  try {
    const metadata = JSON.parse(text) as StreamMetadata;
    if (metadata.v !== METADATA_VERSION || metadata.kind === 'plan') {
      return undefined;
    }

    return withDefaults(metadata);
  } catch {
    return undefined;
  }
};
