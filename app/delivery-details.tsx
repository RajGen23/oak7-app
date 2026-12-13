import React, { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { get, post, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { COUNTRIES } from "@/src/utils/money";
import { INSTAGRAM_URL } from "@/src/constants/links";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Address = {
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  postal_code: string;
  city: string;
  country: string;
  note: string;
};

const EMPTY: Address = {
  full_name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  postal_code: "",
  city: "",
  country: "",
  note: "",
};

const SHIPPING_COUNTRIES = ["CH", "LI", "DE", "AT", "FR", "IT"];

export default function DeliveryDetails() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { showToast } = useToast();
  const [form, setForm] = useState<Address>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      get("/shipping-address")
        .then((a: Partial<Address>) => setForm({ ...EMPTY, ...a }))
        .catch(() => {})
        .finally(() => setLoaded(true));
    }, [])
  );

  const set = (k: keyof Address, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const valid =
    form.full_name.trim().length > 1 &&
    form.phone.trim().length > 4 &&
    form.address_line1.trim().length > 2 &&
    form.postal_code.trim().length > 1 &&
    form.city.trim().length > 1 &&
    SHIPPING_COUNTRIES.includes(form.country);

  const continueToPayment = async () => {
    if (!valid) {
      showToast(t("deliveryIncomplete"), "error");
      return;
    }
    setBusy(true);
    try {
      await put("/shipping-address", {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        address_line1: form.address_line1.trim(),
        address_line2: form.address_line2.trim(),
        postal_code: form.postal_code.trim(),
        city: form.city.trim(),
        country: form.country,
        note: form.note.trim(),
      });
      const origin =
        Platform.OS === "web" && typeof window !== "undefined"
          ? window.location.origin
          : process.env.EXPO_PUBLIC_BACKEND_URL || "";
      const res = await post("/checkout", { origin_url: origin });
      if (!res?.url) throw new Error("no url");
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = res.url;
        return;
      }
      await WebBrowser.openBrowserAsync(res.url);
      router.replace({ pathname: "/payment-success", params: { session_id: res.session_id } });
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  const field = (
    label: string,
    k: keyof Address,
    extra?: { placeholder?: string; keyboardType?: "default" | "phone-pad"; optional?: boolean; multiline?: boolean }
  ) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>
        {label}
        {extra?.optional ? <Text style={styles.optional}> ({t("optional")})</Text> : null}
      </Text>
      <TextInput
        testID={`delivery-${k}-input`}
        style={[styles.input, extra?.multiline && styles.inputMultiline]}
        value={form[k]}
        onChangeText={(v) => set(k, v)}
        placeholder={extra?.placeholder || label}
        placeholderTextColor={colors.muted}
        keyboardType={extra?.keyboardType || "default"}
        multiline={extra?.multiline}
      />
    </View>
  );

  return (
    <View style={styles.container} testID="delivery-details-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable testID="delivery-back-btn" style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("deliveryTitle")}</Text>
        <View style={styles.back} />
      </View>

      {!loaded ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <KeyboardAwareScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          bottomOffset={24}
        >
          <View style={styles.steps}>
            <View style={styles.stepDone}>
              <Feather name="check" size={11} color={colors.onPrimary} />
            </View>
            <Text style={styles.stepLabelDone}>{t("yourCart")}</Text>
            <View style={styles.stepLine} />
            <View style={styles.stepActive}>
              <Text style={styles.stepNum}>2</Text>
            </View>
            <Text style={styles.stepLabelActive}>{t("deliveryStep")}</Text>
            <View style={styles.stepLine} />
            <View style={styles.stepIdle}>
              <Text style={styles.stepNumIdle}>3</Text>
            </View>
            <Text style={styles.stepLabel}>{t("paymentStep")}</Text>
          </View>

          <Text style={styles.sectionHint}>{t("deliverySubtitle")}</Text>

          {field(t("recipientName"), "full_name", { placeholder: "Donika Berisha" })}
          {field(t("phoneNumber"), "phone", { placeholder: "+41 79 000 00 00", keyboardType: "phone-pad" })}
          {field(t("addressLine1"), "address_line1", { placeholder: "Street and number" })}
          {field(t("addressLine2"), "address_line2", { placeholder: "Apartment, floor", optional: true })}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>{field(t("postalCode"), "postal_code", { placeholder: "1200" })}</View>
            <View style={{ flex: 2 }}>{field(t("city"), "city", { placeholder: "Geneva" })}</View>
          </View>

          <Text style={styles.label}>{t("country")}</Text>
          <Text style={styles.countryHint}>{t("deliveryCountriesNote")}</Text>
          <View style={styles.countryWrap}>
            {COUNTRIES.filter((c) => SHIPPING_COUNTRIES.includes(c.code)).map((c) => {
              const selected = form.country === c.code;
              return (
                <Pressable
                  key={c.code}
                  testID={`delivery-country-${c.code}`}
                  style={[styles.countryChip, selected && styles.countryChipOn]}
                  onPress={() => set("country", c.code)}
                >
                  <Text style={[styles.countryText, selected && styles.countryTextOn]}>
                    {c.flag} {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.kosovoBox} testID="delivery-kosovo-note">
            <Feather name="info" size={15} color={colors.taupe} />
            <View style={{ flex: 1, gap: 10 }}>
              <Text style={styles.kosovoText}>{t("kosovoNote")}</Text>
              <Pressable
                testID="delivery-instagram-button"
                style={({ pressed }) => [styles.igBtn, pressed && { opacity: 0.85 }]}
                onPress={() => Linking.openURL(INSTAGRAM_URL)}
              >
                <Feather name="instagram" size={15} color={colors.onPrimary} />
                <Text style={styles.igBtnText}>{t("kosovoDmCta")}</Text>
              </Pressable>
            </View>
          </View>

          {field(t("deliveryNote"), "note", { placeholder: "Leave at reception…", optional: true, multiline: true })}

          <Pressable
            testID="delivery-continue-button"
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }, !valid && { opacity: 0.45 }]}
            onPress={continueToPayment}
            disabled={busy || !valid}
          >
            {busy ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.primaryBtnText}>{t("continueToPayment")}</Text>
            )}
          </Pressable>
          <Text style={styles.secure}>
            {t("secureCheckout")} <Text style={{ fontWeight: "700", color: colors.text }}>stripe</Text>
          </Text>
        </KeyboardAwareScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 10 },
  back: { width: 40 },
  title: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  steps: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 18, flexWrap: "wrap" },
  stepDone: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  stepActive: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  stepIdle: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.chip, alignItems: "center", justifyContent: "center" },
  stepNum: { fontFamily: font.family, fontSize: 10, fontWeight: "700", color: colors.onPrimary },
  stepNumIdle: { fontFamily: font.family, fontSize: 10, fontWeight: "700", color: colors.muted },
  stepLine: { width: 14, height: 1, backgroundColor: colors.border },
  stepLabel: { fontFamily: font.family, fontSize: 11, color: colors.muted },
  stepLabelDone: { fontFamily: font.family, fontSize: 11, color: colors.sub },
  stepLabelActive: { fontFamily: font.family, fontSize: 11, color: colors.text, fontWeight: "700" },
  sectionHint: { fontFamily: font.family, fontSize: 13, color: colors.sub, lineHeight: 19, marginBottom: 18 },
  fieldWrap: { marginBottom: 14 },
  label: { fontFamily: font.family, fontSize: 12.5, fontWeight: "600", color: colors.text, marginBottom: 6 },
  optional: { fontWeight: "400", color: colors.muted },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 15 : 12,
    fontFamily: font.family,
    fontSize: 14.5,
    color: colors.text,
  },
  inputMultiline: { minHeight: 74, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 12 },
  countryWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 },
  countryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  countryChipOn: { borderColor: colors.primary, backgroundColor: colors.chip },
  countryHint: { fontFamily: font.family, fontSize: 12, color: colors.sub, lineHeight: 18, marginBottom: 10 },
  kosovoBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: colors.chip,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 18,
  },
  kosovoText: { fontFamily: font.family, fontSize: 12.5, color: colors.taupe, lineHeight: 18 },
  igBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  igBtnText: { fontFamily: font.family, fontSize: 13, color: colors.onPrimary, fontWeight: "700" },
  countryText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
  countryTextOn: { color: colors.text, fontWeight: "700" },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center", marginTop: 8 },
  primaryBtnText: { fontFamily: font.family, color: "#FFF", fontSize: 16, fontWeight: "600" },
  secure: { fontFamily: font.family, fontSize: 12, color: colors.sub, textAlign: "center", marginTop: 10 },
}));
