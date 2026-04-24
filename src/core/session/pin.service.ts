import { defaultPin } from "../constants";

const textEncoder = new TextEncoder();

const keys = {
  userId: "trifusion.user.id",
  pinHash: "trifusion.pin.hash",
  pinSalt: "trifusion.pin.salt",
  unlocked: "trifusion.session.unlocked"
};

let session = {
  userId: "",
  unlocked: false
};

const persist = (key: string, value: string) => window.localStorage.setItem(key, value);
const read = (key: string) => window.localStorage.getItem(key) || "";

const bytesToHex = (bytes: Uint8Array) => Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");

export const createSalt = () => crypto.randomUUID().replace(/-/g, "");

export const hashPin = async (pin: string, salt: string) => {
  const payload = textEncoder.encode(`${salt}:${pin}`);
  const hash = await crypto.subtle.digest("SHA-256", payload);
  return bytesToHex(new Uint8Array(hash));
};

export const initializePinSession = async () => {
  let userId = read(keys.userId);
  if (!userId) {
    userId = crypto.randomUUID();
    persist(keys.userId, userId);
  }

  if (!read(keys.pinSalt) || !read(keys.pinHash)) {
    const salt = createSalt();
    persist(keys.pinSalt, salt);
    persist(keys.pinHash, await hashPin(defaultPin, salt));
    persist(keys.unlocked, "false");
  }

  session = {
    userId,
    unlocked: read(keys.unlocked) === "true"
  };

  return session;
};

export const getSessionSnapshot = () => session;

export const unlockSession = async (pin: string) => {
  const isMatch = (await hashPin(pin, read(keys.pinSalt))) === read(keys.pinHash);
  if (isMatch) {
    persist(keys.unlocked, "true");
    session = { ...session, unlocked: true };
  }
  return isMatch;
};

export const lockSession = () => {
  persist(keys.unlocked, "false");
  session = { ...session, unlocked: false };
};

export const updatePin = async (currentPin: string, nextPin: string) => {
  if (!nextPin || nextPin.length < 4) {
    return false;
  }

  const unlocked = await unlockSession(currentPin);
  if (!unlocked) {
    return false;
  }

  const salt = createSalt();
  persist(keys.pinSalt, salt);
  persist(keys.pinHash, await hashPin(nextPin, salt));
  persist(keys.unlocked, "true");
  session = { ...session, unlocked: true };
  return true;
};
