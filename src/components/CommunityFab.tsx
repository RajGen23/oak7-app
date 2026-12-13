import React from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useI18n } from "@/src/i18n";
import { colors, font, themedStyles } from "@/src/theme";

/** Floating shortcut to the in-app community feed, pinned above the tab bar. */
export default function CommunityFab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useI18n();

  const tabBarHeight = 58 + Math.max(insets.bottom, Platform.OS === "android" ? 8 : 4);

  return (
    <View style={[styles.wrap, { bottom: tabBarHeight + 14 }]} pointerEvents="box-none">
      <Pressable
        style={styles.fab}
        onPress={() => router.push("/community")}
        testID="community-fab"
        accessibilityRole="button"
      >
        <Feather name="users" size={22} color={colors.onPrimary} />
        <Text style={styles.label} numberOfLines={1}>
          {t("community")}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  wrap: { position: "absolute", right: 16 },
  fab: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    gap: 3,
    boxShadow: "0px 6px 16px rgba(58,55,55,0.22)",
  },
  label: {
    fontFamily: font.family,
    fontSize: 8.5,
    fontWeight: "700",
    letterSpacing: 0.4,
    color: colors.onPrimary,
    textAlign: "center",
    textTransform: "uppercase",
    lineHeight: 10,
  },
}));
