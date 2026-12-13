import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, spacing, themedStyles } from "@/src/theme";

type Status = "polling" | "paid" | "failed" | "cancelled" | "expired";

const MAX_POLLS = 10; // ~20 seconds

export default function PaymentSuccess() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const params = useLocalSearchParams<{ session_id?: string }>();
  const sessionId = typeof params.session_id === "string" ? params.session_id : undefined;
  const [status, setStatus] = useState<Status>("polling");
  const [type, setType] = useState<string>("");
  const attempts = useRef(0);
  const stopped = useRef(false);

  useEffect(() => {
    if (!sessionId) {
      setStatus("failed");
      return;
    }

    const poll = async () => {
      if (stopped.current) return;
      attempts.current += 1;
      try {
        const res = await get(`/checkout/status/${sessionId}`);
        if (res?.type) setType(res.type);
        if (res?.payment_status === "paid") {
          stopped.current = true;
          setStatus("paid");
          return;
        }
        if (res?.status === "expired") {
          stopped.current = true;
          setStatus("expired");
          return;
        }
      } catch {
        // ignore transient errors
      }
      if (attempts.current >= MAX_POLLS) {
        stopped.current = true;
        setStatus("failed");
        return;
      }
      setTimeout(poll, 2000);
    };
    poll();
    return () => {
      stopped.current = true;
    };
  }, [sessionId]);

  const goHome = () => router.replace("/(tabs)/home");
  const backToCart = () => router.replace(type === "private_class" ? "/private-classes" : "/cart");

  const renderIcon = () => {
    if (status === "polling") return <ActivityIndicator size="large" color={colors.accent} />;
    if (status === "paid") return <Feather name="check-circle" size={80} color={colors.success} />;
    return <Feather name="alert-circle" size={80} color={colors.error} />;
  };

  const titleText =
    status === "polling"
      ? t("paymentPending")
      : status === "paid"
      ? t("paymentSuccess")
      : t("paymentFailed");

  const subText =
    status === "paid"
      ? type === "subscription"
        ? t("subscriptionActivated")
        : type === "private_class"
        ? "Your 1-to-1 session is confirmed. The date, time and your session link are in the app and on their way to your inbox."
        : t("orderConfirmed")
      : status === "polling"
      ? ""
      : t("errorGeneric");

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24 }]} testID="payment-success-screen">
      <View style={styles.centerCard}>
        <View style={styles.icon}>{renderIcon()}</View>
        <Text style={styles.title}>{titleText}</Text>
        {!!subText && <Text style={styles.sub}>{subText}</Text>}
      </View>
      {status !== "polling" && (
        <View style={styles.actions}>
          {status === "paid" ? (
            <Pressable
              style={styles.primaryBtn}
              onPress={type === "private_class" ? () => router.replace("/private-classes") : goHome}
              testID="continue-btn"
            >
              <Text style={styles.primaryText}>
                {type === "private_class" ? "View my session" : t("continueBrowsing")}
              </Text>
            </Pressable>
          ) : (
            <>
              <Pressable style={styles.primaryBtn} onPress={backToCart} testID="try-again-btn">
                <Text style={styles.primaryText}>{t("tryAgain")}</Text>
              </Pressable>
              <Pressable style={styles.secondaryBtn} onPress={goHome}>
                <Text style={styles.secondaryText}>{t("continueBrowsing")}</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center", padding: spacing.xl },
  centerCard: { alignItems: "center", padding: spacing.xl },
  icon: { marginBottom: spacing.lg, height: 96, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: font.family, fontSize: 24, color: colors.text, fontWeight: "700", textAlign: "center", marginBottom: 8 },
  sub: { fontFamily: font.family, fontSize: 15, color: colors.sub, textAlign: "center" },
  actions: { width: "100%", marginTop: spacing.lg, alignItems: "center" },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, paddingHorizontal: 24, alignItems: "center", minWidth: 240 },
  primaryText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
  secondaryBtn: { marginTop: spacing.md, paddingVertical: 14 },
  secondaryText: { fontFamily: font.family, color: colors.sub, fontSize: 14 },
}));
