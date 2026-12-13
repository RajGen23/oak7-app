import React, { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Share, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { del, get } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

type Access = { access: boolean; reason: string; until: string | null; trial_days_left?: number };

export default function AccountSettings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const { showToast } = useToast();
  const [access, setAccess] = useState<Access | null>(null);

  useEffect(() => {
    get("/access-status")
      .then(setAccess)
      .catch(() => {});
  }, []);

  const statusLine = () => {
    if (!access) return "Checking…";
    if (access.reason === "complimentary") return "Complimentary access granted by OAK7";
    if (access.reason === "subscription") return `Subscription active until ${access.until?.slice(0, 10)}`;
    if (access.reason === "trial") return `Free trial — ${access.trial_days_left} day(s) left`;
    if (access.reason === "trial_expired") return "Free trial ended — subscribe to continue";
    return "No active subscription";
  };

  const downloadData = useCallback(async () => {
    try {
      const data = await get("/auth/my-data");
      const text = JSON.stringify(data, null, 2);
      if (Platform.OS === "web") {
        showToast("Your data has been prepared — check the console log");
        console.log(text);
      } else {
        await Share.share({ title: "My OAK7 data", message: text.slice(0, 60000) });
      }
    } catch {
      showToast("Could not prepare your data", "error");
    }
  }, [showToast]);

  const confirmDelete = () => {
    const run = async () => {
      try {
        await del("/auth/account");
        await logout();
        router.replace("/");
      } catch {
        showToast("Could not delete your account", "error");
      }
    };
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Delete your account and all data permanently?")) run();
      return;
    }
    Alert.alert(
      "Delete account",
      "This permanently removes your profile, progress and personal data. Cancel any Apple or Google subscription separately.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: run },
      ]
    );
  };

  const rows = [
    {
      icon: "credit-card" as const,
      label: "Manage Subscription",
      sub: statusLine(),
      onPress: () => router.push("/subscription"),
      testID: "acct-manage-subscription",
    },
    {
      icon: "refresh-cw" as const,
      label: "Restore Purchases",
      sub: "Recover a subscription bought with this Apple or Google account",
      onPress: () =>
        showToast(
          Platform.OS === "web"
            ? "Restore Purchases works in the App Store / Google Play build"
            : "No previous purchase found for this store account"
        ),
      testID: "acct-restore",
    },
    {
      icon: "download" as const,
      label: "Request or Download My Data",
      sub: "Export your profile, onboarding answers and progress",
      onPress: downloadData,
      testID: "acct-download-data",
    },
    {
      icon: "file-text" as const,
      label: "Help & Legal Information",
      sub: "Terms, Privacy, Subscription, Health disclaimer, Cookies",
      onPress: () => router.push("/legal"),
      testID: "acct-legal",
    },
  ];

  return (
    <View style={styles.container} testID="account-settings-screen">
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10} testID="acct-back-btn">
          <Feather name="arrow-left" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Account Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 50 }}>
        <View style={styles.card}>
          {rows.map((r, i) => (
            <Pressable
              key={r.label}
              style={[styles.row, i < rows.length - 1 && styles.rowBorder]}
              onPress={r.onPress}
              testID={r.testID}
            >
              <View style={styles.iconWrap}>
                <Feather name={r.icon} size={15} color={colors.taupe} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{r.label}</Text>
                <Oak7Text style={styles.rowSub}>{r.sub}</Oak7Text>
              </View>
              <Feather name="chevron-right" size={17} color={colors.muted} />
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.deleteBtn} onPress={confirmDelete} testID="acct-delete-account">
          <Feather name="trash-2" size={15} color={colors.error} />
          <Text style={styles.deleteText}>Delete Account</Text>
        </Pressable>
        <Oak7Text style={styles.note}>
          Deleting your OAK7 account does not automatically cancel an Apple or Google subscription — cancel it in the
          relevant store to stop future renewals.
        </Oak7Text>
      </ScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontFamily: font.serif, fontSize: 20, color: colors.heading },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  rowSub: { fontFamily: font.family, fontSize: 11.5, lineHeight: 16, color: colors.sub, marginTop: 2 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    paddingVertical: 15,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  deleteText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.error },
  note: { fontFamily: font.family, fontSize: 11, lineHeight: 16, color: colors.muted, marginTop: 14 },
}));
