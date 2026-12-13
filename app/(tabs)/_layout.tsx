import React from "react";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/src/i18n";
import CommunityFab from "@/src/components/CommunityFab";
import { colors, font } from "@/src/theme";

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom;
  // Content height for icons + label; extra bottom padding is added for the safe area.
  const contentHeight = 58;
  const androidMinBottom = 8;
  const paddingBottom = Math.max(bottomInset, Platform.OS === "android" ? androidMinBottom : 4);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: contentHeight + paddingBottom,
          paddingTop: 6,
          paddingBottom,
        },
        tabBarItemStyle: { paddingHorizontal: 2 },
        tabBarLabelStyle: {
          fontFamily: font.family,
          fontSize: 10,
          fontWeight: "500",
          marginTop: 2,
          letterSpacing: -0.1,
          includeFontPadding: false,
        },
        tabBarIconStyle: { marginTop: 2 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("home"),
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="programs"
        options={{
          title: t("programs"),
          tabBarIcon: ({ color, size }) => <Feather name="grid" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: t("shop"),
          tabBarIcon: ({ color, size }) => <Feather name="shopping-bag" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t("progress"),
          tabBarIcon: ({ color, size }) => <Feather name="bar-chart-2" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("profile"),
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size - 2} color={color} />,
        }}
      />
    </Tabs>
      <CommunityFab />
    </View>
  );
}
