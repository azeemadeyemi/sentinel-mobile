import { Platform } from "react-native";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { getItem, setItem } from "@/src/lib/storage";

/**
 * Handset identity sent with every sign-in.
 *
 * RenWatch binds an account to the devices an administrator has approved, so
 * the app has to say which handset it is. The id is generated once, on first
 * run, and kept in secure storage: it survives sign-out and app restarts, and
 * is cleared only by reinstalling, which correctly reads as a new device.
 *
 * This identifies a handset; it does not attest to one. A rooted device could
 * forge it. The security sits in the server-side record and the human approval
 * step, with hardware attestation available to layer on later.
 */

const DEVICE_ID_KEY = "renwatch_device_id";

let cached: string | null = null;

function newDeviceId(): string {
  // 24 hex characters from two random draws plus a timestamp. Enough entropy
  // for a per-install identifier without adding a uuid dependency.
  const rand = () => Math.random().toString(16).slice(2, 10).padStart(8, "0");
  return `${Date.now().toString(16)}${rand()}${rand()}`.slice(0, 32);
}

export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  const existing = await getItem(DEVICE_ID_KEY);
  if (existing && existing.length >= 8) {
    cached = existing;
    return existing;
  }
  const id = newDeviceId();
  await setItem(DEVICE_ID_KEY, id);
  cached = id;
  return id;
}

export type DeviceFingerprint = {
  deviceId: string;
  platform: string;
  model: string;
  osVersion: string;
  appVersion: string;
};

export async function getFingerprint(): Promise<DeviceFingerprint> {
  return {
    deviceId: await getDeviceId(),
    platform: Platform.OS,
    // modelName is null on simulators and on web; the approver screen shows
    // "Unknown" rather than a blank, so an empty string is not useful here.
    model: Device.modelName ?? Device.deviceName ?? "Unknown",
    osVersion: Device.osVersion ?? String(Platform.Version ?? ""),
    appVersion:
      Constants.expoConfig?.version ??
      (Constants.expoConfig?.extra?.APP_VERSION as string) ??
      "unknown",
  };
}
