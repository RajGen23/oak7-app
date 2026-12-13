import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View, useWindowDimensions } from "react-native";
import { Slot, useRouter, usePathname } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { Oak7Mark } from "@/src/components/Oak7Text";

const NAV = [
  { key: "dashboard", label: "Dashboard", icon: "grid" as const, path: "/admin" },
  { key: "programs", label: "Programs", icon: "video" as const, path: "/admin/programs" },
  { key: "courses", label: "Courses", icon: "layers" as const, path: "/admin/courses" },
  { key: "private-classes", label: "1-to-1 Classes", icon: "user" as const, path: "/admin/private-classes" },
  { key: "products", label: "Products", icon: "shopping-bag" as const, path: "/admin/products" },
  { key: "meals", label: "Nutrition", icon: "coffee" as const, path: "/admin/meals" },
  { key: "users", label: "Users", icon: "users" as const, path: "/admin/users" },
  { key: "orders", label: "Orders", icon: "package" as const, path: "/admin/orders" },
  { key: "discount-codes", label: "Discount codes", icon: "tag" as const, path: "/admin/discount-codes" },
  { key: "app-photos", label: "App photos", icon: "camera" as const, path: "/admin/app-photos" },
  { key: "character-art", label: "Character art", icon: "image" as const, path: "/admin/character-art" },
  { key: "settings", label: "Settings", icon: "settings" as const, path: "/admin/settings" },
];

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const { width } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const compact = width < 900;

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "admin") {
      router.replace("/admin-login");
      return;
    }
    setReady(true);
  }, [user, loading, router]);

  const activeKey = useMemo(() => {
    if (!pathname) return "dashboard";
    if (pathname === "/admin") return "dashboard";
    const match = NAV.find((n) => n.path !== "/admin" && pathname.startsWith(n.path));
    return match?.key || "dashboard";
  }, [pathname]);

  if (loading || !ready) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const doLogout = async () => {
    await logout();
    router.replace("/admin-login");
  };

  return (
    <View style={styles.root}>
      {/* Sidebar */}
      <View style={[styles.sidebar, compact && styles.sidebarCompact]}>
        <View style={styles.brand}>
          <Oak7Mark size={19} style={styles.brandName} />
          {!compact && <Text style={styles.brandTag}>Admin</Text>}
        </View>
        {NAV.map((n) => {
          const isActive = activeKey === n.key;
          return (
            <Pressable
              key={n.key}
              onPress={() => router.push(n.path as never)}
              style={[styles.navItem, isActive && styles.navItemActive]}
              testID={`admin-nav-${n.key}`}
            >
              <Feather name={n.icon} size={16} color={isActive ? colors.text : colors.sub} />
              {!compact && (
                <Text style={[styles.navLabel, isActive && { color: colors.text, fontWeight: "700" }]}>{n.label}</Text>
              )}
            </Pressable>
          );
        })}
        <View style={{ flex: 1 }} />
        <View style={styles.userBox}>
          {!compact && (
            <>
              <Text style={styles.userName} numberOfLines={1}>{user?.name}</Text>
              <Text style={styles.userEmail} numberOfLines={1}>{user?.email}</Text>
            </>
          )}
          <Pressable style={styles.logoutBtn} onPress={doLogout} testID="admin-logout-btn">
            <Feather name="log-out" size={14} color={colors.error} />
            {!compact && <Text style={styles.logoutText}>Log Out</Text>}
          </Pressable>
        </View>
      </View>

      {/* Main content */}
      <View style={styles.main}>
        <Slot />
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  root: { flex: 1, flexDirection: "row", backgroundColor: colors.surface, ...(Platform.OS === "web" ? { minHeight: "100vh" as unknown as number } : {}) },
  loader: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  sidebar: {
    width: 220, backgroundColor: colors.card, borderRightWidth: 1, borderRightColor: colors.border,
    paddingVertical: 20, paddingHorizontal: 12,
  },
  sidebarCompact: { width: 68 },
  brand: { paddingHorizontal: 8, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 12 },
  brandName: { fontFamily: font.family, fontSize: 19, fontWeight: "800", color: colors.text, letterSpacing: 1 },
  brandTag: { fontFamily: font.family, fontSize: 11, color: colors.accent, letterSpacing: 3, marginTop: 2 },
  navItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md, marginBottom: 4 },
  navItemActive: { backgroundColor: colors.rose },
  navLabel: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginLeft: 10 },
  userBox: { paddingHorizontal: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  userName: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.text },
  userEmail: { fontFamily: font.family, fontSize: 11, color: colors.sub, marginTop: 2, marginBottom: 8 },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  logoutText: { fontFamily: font.family, fontSize: 12, color: colors.error, fontWeight: "600", marginLeft: 6 },
  main: { flex: 1 },
}));
