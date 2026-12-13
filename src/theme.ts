import { Platform, StyleSheet } from "react-native";
import * as SecureStore from "expo-secure-store";

export type ThemeName = "rose" | "blue";
export const THEME_KEY = "oak7_theme";

// OAK7 Pilates — Rose design tokens (default)
const rose = {
  surface: "#FDF3F2", // --bg-page — blush page background
  card: "#FEF8F8", // --card-raised — raised cards
  sheet: "#FFF6F7", // --bg-sheet — recipe sheet / highlighted surfaces
  chip: "#FCECEC", // --rose-100 — wishlist bar, chips
  halo: "#FCECEC", // soft circle behind onboarding art
  text: "#3A3737", // --text-body
  heading: "#121212", // --text-primary — headings / strong text
  sub: "#85807F", // --text-secondary
  muted: "#85807F", // subtle icons / disabled text
  primary: "#CD7B7C", // --rose-700 — PRIMARY: pills, buttons
  onPrimary: "#FFFFFF", // --text-on-rose
  accent: "#CD7B7C", // --rose-700 — icons / active navigation
  progress: "#CD7B7C", // --rose-700 — progress fill
  taupe: "#A85F61", // accent text darkened for WCAG AA on blush bg (small labels)
  rose: "#F0C9C9", // --rose-300 — numbered circles, badges, selected states
  roseTint: "#F7E1E0", // --rose-200 — tinted circular buttons
  beige: "#F6E9E9", // --rose-050 — progress track, recessed fills
  border: "#F6E9E9", // --rose-050 — hairline dividers
  borderStrong: "#F0C9C9", // --rose-300
  success: "#4A7766",
  error: "#A64D4D",
};

// Blue palette applied when a member identifies as male
const blue: typeof rose = {
  surface: "#ECF5FF",
  card: "#FFFFFF",
  sheet: "#FFFFFF",
  chip: "#ECF5FF",
  halo: "#D8E9FC", // pastel blue circle behind onboarding art (surface is #ECF5FF)
  text: "#475569",
  heading: "#1F2937",
  sub: "#475569",
  muted: "#94A3B8",
  primary: "#5B9FE8",
  onPrimary: "#FFFFFF",
  accent: "#5B9FE8",
  progress: "#B9D8FA",
  taupe: "#475569",
  rose: "#B9D8FA",
  roseTint: "#ECF5FF",
  beige: "#E2E8F0",
  border: "#E2E8F0",
  borderStrong: "#CBD8E8",
  success: "#3E7C63",
  error: "#B4534F",
};

export const palettes = { rose, blue };
function readStoredTheme(): ThemeName {
  try {
    const stored =
      Platform.OS === "web"
        ? typeof localStorage !== "undefined"
          ? localStorage.getItem(THEME_KEY)
          : null
        : SecureStore.getItem(THEME_KEY);
    return stored === "blue" ? "blue" : "rose";
  } catch {
    return "rose";
  }
}

export const activeTheme: ThemeName = readStoredTheme();

export const colors = { ...palettes[activeTheme] };

let paletteKey: ThemeName = activeTheme;

/** Swaps the live palette. Screens rendered after this pick up the new colours. */
export function setPalette(theme: ThemeName) {
  paletteKey = theme;
  Object.assign(colors, palettes[theme]);
}

/** True when the member identifies as male (blue palette + dumbbell streak motif). */
export function isMaleTheme() {
  return paletteKey === "blue";
}

/**
 * Theme-aware replacement for `StyleSheet.create`. Styles are built the first time
 * they are read and rebuilt whenever the palette changes, so colours are never
 * frozen at import time.
 */
export function themedStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<unknown>>(
  factory: (c: typeof colors) => T & (StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<unknown>)
): T {
  let cache: T | null = null;
  let key: ThemeName | null = null;
  const resolve = (): Record<string, unknown> => {
    if (!cache || key !== paletteKey) {
      cache = StyleSheet.create(factory(colors));
      key = paletteKey;
    }
    return cache as Record<string, unknown>;
  };
  return new Proxy({} as T, {
    get: (_t, prop) => resolve()[prop as string],
    has: (_t, prop) => (prop as string) in resolve(),
    ownKeys: () => Reflect.ownKeys(resolve()),
    getOwnPropertyDescriptor: (_t, prop) => ({
      ...Reflect.getOwnPropertyDescriptor(resolve(), prop as string),
      configurable: true,
    }),
  });
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
export const font = { family: "DMSans", serif: "PlayfairDisplay" };
