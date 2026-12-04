import type { FeedbackContext } from "@wishlist/contracts/feedback/feedback";

type Context = typeof FeedbackContext.Type;

const UNKNOWN = "Unknown";

/**
 * Each browser by the token that names it, most specific first: Edge, Opera
 * and Samsung Internet also say `Chrome/`, and every browser on iOS says
 * `Safari/`. Safari gives its version after `Version/`.
 */
const browsers: readonly (readonly [string, RegExp])[] = [
  ["Edge", /Edg(?:e|A|iOS)?\/(?<version>\d+)/u],
  ["Opera", /OPR\/(?<version>\d+)/u],
  ["Samsung Internet", /SamsungBrowser\/(?<version>\d+)/u],
  ["Firefox", /(?:Firefox|FxiOS)\/(?<version>\d+)/u],
  ["Chrome", /(?:Chrome|CriOS)\/(?<version>\d+)/u],
  ["Safari", /Version\/(?<version>\d+).*Safari\//u],
];

const readBrowser = (userAgent: string): string => {
  for (const [name, pattern] of browsers) {
    const version = pattern.exec(userAgent)?.groups?.version;

    if (version !== undefined) {
      return `${name} ${version}`;
    }
  }

  return UNKNOWN;
};

// An iPad says it is a Mac, but a Mac has no touch screen.
const isIpadAsMac = (userAgent: string, touchPoints: number): boolean =>
  userAgent.includes("Macintosh") && touchPoints > 1;

const iosVersion = /(?:iPhone|CPU) OS (?<version>\d+(?:_\d+)*)/u;

const androidVersion = /Android (?<version>[\d.]+)/u;

/** The name of the OS when `pattern` matches, without a version. */
const named =
  (pattern: string, name: string) =>
  (userAgent: string): string | undefined =>
    userAgent.includes(pattern) ? name : undefined;

/**
 * Each OS's reader, most specific first: its name and version when the user
 * agent names it. Windows and macOS froze the version they send (Windows 11
 * says `Windows NT 10.0`), so none is given for them.
 */
const systems: readonly ((userAgent: string) => string | undefined)[] = [
  (userAgent) => {
    const version = iosVersion.exec(userAgent)?.groups?.version;

    return version === undefined
      ? undefined
      : `iOS ${version.replaceAll("_", ".")}`;
  },
  (userAgent) => {
    const version = androidVersion.exec(userAgent)?.groups?.version;

    return version === undefined ? undefined : `Android ${version}`;
  },
  named("Windows", "Windows"),
  named("CrOS", "ChromeOS"),
  named("Macintosh", "macOS"),
  named("Linux", "Linux"),
];

const readOs = (userAgent: string, touchPoints: number): string => {
  if (isIpadAsMac(userAgent, touchPoints)) {
    return "iPadOS";
  }

  for (const read of systems) {
    const os = read(userAgent);

    if (os !== undefined) {
      return os;
    }
  }

  return UNKNOWN;
};

// A phone's browser says `Mobile`; an Android tablet's does not.
const readDevice = (
  userAgent: string,
  touchPoints: number
): Context["device"] => {
  if (userAgent.includes("iPad") || isIpadAsMac(userAgent, touchPoints)) {
    return "tablet";
  }

  if (userAgent.includes("Mobile")) {
    return "phone";
  }

  return userAgent.includes("Android") ? "tablet" : "desktop";
};

/**
 * The browser, the OS and the device type a user agent names, for a
 * Feedback's context. `touchPoints` is `navigator.maxTouchPoints`.
 */
export const parseUserAgent = (
  userAgent: string,
  touchPoints: number
): Pick<Context, "browser" | "device" | "os"> => ({
  browser: readBrowser(userAgent),
  device: readDevice(userAgent, touchPoints),
  os: readOs(userAgent, touchPoints),
});
