import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { setPalette, THEME_KEY, ThemeName } from "@/src/theme";

function themeFor(gender?: string | null): ThemeName {
  return gender === "male" ? "blue" : "rose";
}

let current: ThemeName | null = null;
/**
 * Stores and applies the palette for a member's gender.
 * Styles are built through `themedStyles`, so every screen rendered after this
 * call uses the new colours — no app reload needed.
 */
export function persistThemeForGender(gender?: string | null) {
  const theme = themeFor(gender);
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.setItem(THEME_KEY, theme);
    } else {
      SecureStore.setItem(THEME_KEY, theme);
    }
  } catch {}
  const changed = current !== null && current !== theme;
  current = theme;
  setPalette(theme);
  return changed;
}
