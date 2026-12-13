import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { post, put } from "@/src/api";

/**
 * Asks for notification permission (contextually, right after sign-in) and
 * registers the device's native push token with the backend. Never blocks the
 * app: denial just means no reminders.
 */
export async function registerForPush(userId: string) {
  if (Platform.OS === "web") return;
  try {
    // keep the member's timezone fresh so morning/evening pushes land locally
    await put("/auth/profile", { tz_offset_min: -new Date().getTimezoneOffset() });
  } catch {}
  try {
    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== "granted" && current.canAskAgain) {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== "granted") return;
    // Expo push token (sent through Expo's push service by the backend).
    // Needs the EAS project id, which `eas init` writes into app.json.
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    await post("/register-push", { user_id: userId, platform: Platform.OS, device_token: token.data });
  } catch {
    // token/registration failures are non-fatal
  }
}
