import React, { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";

// "1-1 class" studio photo, used until the studio sets its own image in Admin.
import { useAppPhotos } from "@/src/hooks/useAppPhotos";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { del, get, post } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { formatMoney } from "@/src/utils/money";
import { INSTAGRAM_URL } from "@/src/constants/links";

// Kit a member can bring to a 1-to-1 session — keys match EQUIPMENT_ITEMS on the server.
const EQUIPMENT_ITEMS = [
  { key: "weights", labelKey: "eqWeights" },
  { key: "bands", labelKey: "eqBands" },
  { key: "ring", labelKey: "eqRing" },
  { key: "mat", labelKey: "eqMat" },
  { key: "ball", labelKey: "eqBall" },
  { key: "ankle_weights", labelKey: "eqAnkleWeights" },
  { key: "foam_roller", labelKey: "eqFoamRoller" },
  { key: "sliders", labelKey: "eqSliders" },
  { key: "chair", labelKey: "eqChair" },
];

type Slot = { id: string; starts_at: string; duration_min: number };
type Booking = {
  id: string;
  starts_at: string;
  duration_min: number;
  status: string;
  state: string;
  equipment?: string;
  equipment_items?: string[];
  join_url?: string | null;
  can_join: boolean;
  can_modify: boolean;
  payment_status?: string;
};
type Info = {
  title: Record<string, string>;
  description: Record<string, string>;
  duration_min: number;
  price: number;
  currency: string;
  benefits: string[];
  image: string;
  slots: Slot[];
  my_bookings: Booking[];
  past_bookings: Booking[];
  cancel_cutoff_hours: number;
};

/** Full, spelled-out date in the member's own time zone. */
const fmtSlot = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const STATE_LABEL: Record<string, string> = {
  pending_payment: "pcStatePending",
  confirmed: "pcStateConfirmed",
  starting_soon: "pcStateStartingSoon",
  completed: "pcStateCompleted",
  cancelled: "pcStateCancelled",
};

export default function PrivateClasses() {
  const router = useRouter();
  const { photo, photos } = useAppPhotos();
  const insets = useSafeAreaInsets();
  const { pick, t } = useI18n();
  const { showToast } = useToast();
  const [data, setData] = useState<Info | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showRequest, setShowRequest] = useState(false);
  const [equipment, setEquipment] = useState<"with" | "without">("without");
  const [items, setItems] = useState<string[]>([]);

  const toggleItem = (key: string) =>
    setItems((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  const [selected, setSelected] = useState<Slot | null>(null);
  const [moving, setMoving] = useState<Booking | null>(null);
  const [form, setForm] = useState({ preferred_date: "", preferred_time: "", goal: "", note: "" });

  const load = useCallback(async () => {
    try {
      setData(await get("/private-classes"));
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const payAndConfirm = async () => {
    if (!selected) return;
    if (equipment === "with" && items.length === 0) {
      showToast(t("equipmentPickOne"), "error");
      return;
    }
    setBusy("pay");
    try {
      const origin =
        Platform.OS === "web" && typeof window !== "undefined"
          ? window.location.origin
          : process.env.EXPO_PUBLIC_BACKEND_URL || "";
      const res = await post("/private-classes/checkout", {
        slot_id: selected.id,
        equipment,
        equipment_items: equipment === "with" ? items : [],
        origin_url: origin,
      });
      if (!res?.url) throw new Error("no url");
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = res.url;
        return;
      }
      await WebBrowser.openBrowserAsync(res.url);
      router.replace({ pathname: "/payment-success", params: { session_id: res.session_id } });
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("pcErrPayment"), "error");
      await load();
    }
    setBusy(null);
  };

  const confirmMove = async (slotId: string) => {
    if (!moving) return;
    setBusy(slotId);
    try {
      await post(`/private-classes/bookings/${moving.id}/reschedule`, { slot_id: slotId });
      showToast(t("pcOkMoved"));
      setMoving(null);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("pcErrMove"), "error");
    }
    setBusy(null);
  };

  const cancel = async (bookingId: string) => {
    setBusy(bookingId);
    try {
      const res = await del(`/private-classes/bookings/${bookingId}`);
      showToast(res?.refund_note || t("pcOkCancelled"));
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("pcErrCancel"), "error");
    }
    setBusy(null);
  };

  const sendRequest = async () => {
    if (!form.preferred_date.trim() || !form.goal.trim()) {
      showToast(t("pcErrDateGoal"), "error");
      return;
    }
    setBusy("request");
    try {
      await post("/private-classes/request", {
        ...form,
        equipment,
        equipment_items: equipment === "with" ? items : [],
      });
      setShowRequest(false);
      setForm({ preferred_date: "", preferred_time: "", goal: "", note: "" });
      showToast(t("pcOkRequest"));
    } catch {
      showToast(t("pcErrRequest"), "error");
    }
    setBusy(null);
  };

  if (!data) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const slotPicker = (onPick: (s: Slot) => void, activeId?: string) =>
    data.slots.length === 0 ? (
      <Text style={styles.body}>{t("pcNoSlots")}</Text>
    ) : (
      data.slots.map((s) => {
        const on = activeId === s.id;
        return (
          <Pressable
            key={s.id}
            style={[styles.slotRow, on && styles.slotRowOn]}
            onPress={() => onPick(s)}
            testID={`pc-slot-${s.id}`}
          >
            <Feather name={on ? "check-circle" : "clock"} size={15} color={on ? colors.primary : colors.taupe} />
            <View style={{ flex: 1 }}>
              <Text style={styles.slotText}>{fmtSlot(s.starts_at)}</Text>
              <Text style={styles.slotMeta}>{s.duration_min} min</Text>
            </View>
            {busy === s.id ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          </Pressable>
        );
      })
    );

  return (
    <View style={styles.container} testID="private-classes-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} testID="pc-back-btn">
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("pcTitle")}</Text>
        <View style={styles.back} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 16 }}>
        <Image source={!photos.privateHero && data.image ? { uri: data.image } : photo("privateHero")} style={styles.hero} contentFit="cover" contentPosition="top" />

        <View style={styles.card}>
          <Text style={styles.heading}>{pick(data.title)}</Text>
          <Text style={styles.body}>{pick(data.description)}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Feather name="clock" size={13} color={colors.taupe} />
              <Text style={styles.metaText}>{data.duration_min} min</Text>
            </View>
            <View style={styles.metaPill}>
              <Feather name="video" size={13} color={colors.taupe} />
              <Text style={styles.metaText}>{t("pcLiveOnZoom")}</Text>
            </View>
            <View style={[styles.metaPill, styles.pricePill]}>
              <Text style={styles.priceText} testID="pc-price">{formatMoney(data.price, data.currency)}</Text>
            </View>
          </View>
        </View>

        {data.benefits?.length ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t("pcWhatYouGet")}</Text>
            {data.benefits.map((b) => (
              <View key={b} style={styles.benefitRow}>
                <Feather name="check" size={14} color={colors.primary} />
                <Text style={styles.benefitText}>{b}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Your sessions */}
        {data.my_bookings?.length ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t("pcYourSessions")}</Text>
            {data.my_bookings.map((b) => (
              <View key={b.id} style={styles.bookingBlock} testID={`pc-booking-${b.id}`}>
                <View style={styles.bookingTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slotText}>{fmtSlot(b.starts_at)}</Text>
                    <Text style={styles.slotMeta}>
                      {b.duration_min} min ·{" "}
                      {b.equipment === "with"
                        ? (b.equipment_items || [])
                            .map((k) => t(EQUIPMENT_ITEMS.find((i) => i.key === k)?.labelKey || "equipmentWith"))
                            .join(", ") || t("equipmentWith")
                        : t("equipmentNone")}
                    </Text>
                  </View>
                  <View style={[styles.stateChip, b.state === "confirmed" && styles.stateChipOk]}>
                    <Text style={[styles.stateText, b.state === "confirmed" && { color: colors.onPrimary }]}>
                      {STATE_LABEL[b.state] ? t(STATE_LABEL[b.state]) : b.state}
                    </Text>
                  </View>
                </View>

                {b.state === "pending_payment" ? (
                  <Text style={styles.helper}>{t("pcAwaitingPayment")}</Text>
                ) : b.join_url ? (
                  <Pressable
                    style={[styles.joinBtn, !b.can_join && styles.joinBtnOff]}
                    onPress={() => (b.can_join ? Linking.openURL(b.join_url as string) : null)}
                    disabled={!b.can_join}
                    testID={`pc-join-${b.id}`}
                  >
                    <Feather name="video" size={14} color={b.can_join ? colors.onPrimary : colors.muted} />
                    <Text style={[styles.joinText, !b.can_join && { color: colors.muted }]}>
                      {b.can_join ? t("pcJoinSession") : t("pcJoinOpens")}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={styles.helper}>{t("pcLinkSoon")}</Text>
                )}

                {b.state !== "pending_payment" ? (
                  <View style={styles.actionRow}>
                    <Pressable
                      style={[styles.ghostBtn, !b.can_modify && styles.ghostBtnOff]}
                      disabled={!b.can_modify}
                      onPress={() => setMoving(b)}
                      testID={`pc-reschedule-${b.id}`}
                    >
                      <Text style={[styles.ghostText, !b.can_modify && { color: colors.muted }]}>{t("pcReschedule")}</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.ghostBtn, !b.can_modify && styles.ghostBtnOff]}
                      disabled={!b.can_modify}
                      onPress={() => cancel(b.id)}
                      testID={`pc-cancel-${b.id}`}
                    >
                      {busy === b.id ? (
                        <ActivityIndicator size="small" color={colors.error} />
                      ) : (
                        <Text style={[styles.ghostText, { color: b.can_modify ? colors.error : colors.muted }]}>{t("pcCancel")}</Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}

                {b.state !== "pending_payment" && !b.can_modify ? (
                  <Text style={styles.helper}>
                    {t("pcChangesClose").replace("{hours}", String(data.cancel_cutoff_hours))}
                  </Text>
                ) : null}

                {moving?.id === b.id ? (
                  <View style={styles.moveBox} testID={`pc-move-box-${b.id}`}>
                    <Text style={styles.sectionTitle}>{t("pcPickNewTime")}</Text>
                    {slotPicker((s) => confirmMove(s.id))}
                    <Pressable onPress={() => setMoving(null)} style={styles.linkBtn}>
                      <Text style={styles.linkText}>{t("pcKeepTime")}</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {/* Booking flow */}
        {!moving ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{t("equipmentQuestion")}</Text>
              <Text style={styles.body}>{t("equipmentSub")}</Text>
              <View style={styles.eqRow}>
                {([
                  { key: "without", label: t("equipmentNone"), icon: "user" as const },
                  { key: "with", label: t("equipmentWith"), icon: "circle" as const },
                ]).map((opt) => (
                  <Pressable
                    key={opt.key}
                    style={[styles.eqOption, equipment === opt.key && styles.eqOptionOn]}
                    onPress={() => setEquipment(opt.key as "with" | "without")}
                    testID={`pc-equipment-${opt.key}`}
                  >
                    <Feather name={opt.icon} size={15} color={equipment === opt.key ? colors.onPrimary : colors.taupe} />
                    <Text style={[styles.eqText, equipment === opt.key && { color: colors.onPrimary, fontWeight: "700" }]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {equipment === "with" ? (
                <View style={styles.eqItemsWrap} testID="pc-equipment-items">
                  <Text style={styles.eqItemsTitle}>{t("equipmentPick")}</Text>
                  <Text style={styles.body}>{t("equipmentPickHint")}</Text>
                  <View style={styles.eqItemsRow}>
                    {EQUIPMENT_ITEMS.map((item) => {
                      const on = items.includes(item.key);
                      return (
                        <Pressable
                          key={item.key}
                          testID={`pc-eq-item-${item.key}`}
                          style={[styles.eqChip, on && styles.eqChipOn]}
                          onPress={() => toggleItem(item.key)}
                        >
                          {on ? <Feather name="check" size={13} color={colors.onPrimary} /> : null}
                          <Text style={[styles.eqChipText, on && { color: colors.onPrimary, fontWeight: "700" }]}>
                            {t(item.labelKey)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{t("pcChooseTime")}</Text>
              {slotPicker((s) => setSelected(s), selected?.id)}
            </View>

            {selected ? (
              <View style={styles.card} testID="pc-summary-card">
                <Text style={styles.sectionTitle}>{t("pcYourSession")}</Text>
                <Text style={styles.summaryWhen}>{fmtSlot(selected.starts_at)}</Text>
                <Text style={styles.slotMeta}>
                  {selected.duration_min} min ·{" "}
                  {equipment === "with"
                    ? items.map((k) => t(EQUIPMENT_ITEMS.find((i) => i.key === k)!.labelKey)).join(", ") ||
                      t("equipmentWith")
                    : t("equipmentNone")}{" "}
                  · {t("pcLiveOnZoom")}
                </Text>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t("pcTotal")}</Text>
                  <Text style={styles.totalValue}>{formatMoney(data.price, data.currency)}</Text>
                </View>
                <Pressable style={styles.primaryBtn} onPress={payAndConfirm} testID="pc-pay-button">
                  {busy === "pay" ? (
                    <ActivityIndicator color={colors.onPrimary} />
                  ) : (
                    <Text style={styles.primaryText}>{t("pcPayConfirm")}</Text>
                  )}
                </Pressable>
                <Text style={styles.helper}>
                  {t("pcPayHelper").replace("{hours}", String(data.cancel_cutoff_hours))}
                </Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{t("pcPreferAnother")}</Text>
              {showRequest ? (
                <View style={{ gap: 10 }}>
                  <TextInput
                    style={styles.input}
                    value={form.preferred_date}
                    onChangeText={(v) => setForm((p) => ({ ...p, preferred_date: v }))}
                    placeholder={t("pcPhDate")}
                    placeholderTextColor={colors.muted}
                    testID="pc-req-date"
                  />
                  <TextInput
                    style={styles.input}
                    value={form.preferred_time}
                    onChangeText={(v) => setForm((p) => ({ ...p, preferred_time: v }))}
                    placeholder={t("pcPhTime")}
                    placeholderTextColor={colors.muted}
                    testID="pc-req-time"
                  />
                  <TextInput
                    style={styles.input}
                    value={form.goal}
                    onChangeText={(v) => setForm((p) => ({ ...p, goal: v }))}
                    placeholder={t("pcPhGoal")}
                    placeholderTextColor={colors.muted}
                    testID="pc-req-goal"
                  />
                  <TextInput
                    style={[styles.input, styles.textarea]}
                    value={form.note}
                    onChangeText={(v) => setForm((p) => ({ ...p, note: v }))}
                    placeholder={t("pcPhNote")}
                    placeholderTextColor={colors.muted}
                    multiline
                    testID="pc-req-note"
                  />
                  <Pressable style={styles.primaryBtn} onPress={sendRequest} testID="pc-req-submit">
                    {busy === "request" ? (
                      <ActivityIndicator color={colors.onPrimary} />
                    ) : (
                      <Text style={styles.primaryText}>{t("pcSendRequest")}</Text>
                    )}
                  </Pressable>
                  <Text style={styles.helper}>{t("pcRequestHelper")}</Text>
                </View>
              ) : (
                <Pressable style={styles.secondaryBtn} onPress={() => setShowRequest(true)} testID="pc-req-open">
                  <Feather name="send" size={14} color={colors.primary} />
                  <Text style={styles.secondaryText}>{t("pcRequestCustom")}</Text>
                </Pressable>
              )}
            </View>
          </>
        ) : null}

        {data.past_bookings?.length ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t("pcPastSessions")}</Text>
            {data.past_bookings.map((b) => (
              <View key={b.id} style={styles.pastRow} testID={`pc-past-${b.id}`}>
                <Feather name="check-circle" size={14} color={colors.success} />
                <Text style={styles.pastText}>{fmtSlot(b.starts_at)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Pressable style={styles.igRow} onPress={() => Linking.openURL(INSTAGRAM_URL)}>
          <Feather name="instagram" size={14} color={colors.taupe} />
          <Text style={styles.igText}>{t("pcAskInstagram")}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
  back: { width: 40 },
  title: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  hero: { width: "100%", aspectRatio: 1.35, borderRadius: radius.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 8 },
  heading: { fontFamily: font.serif, fontSize: 22, color: colors.heading },
  body: { fontFamily: font.family, fontSize: 13.5, lineHeight: 20, color: colors.sub },
  metaRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 6 },
  metaPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
  pricePill: { backgroundColor: colors.primary },
  metaText: { fontFamily: font.family, fontSize: 12, color: colors.taupe },
  priceText: { fontFamily: font.family, fontSize: 12.5, fontWeight: "800", color: colors.onPrimary },
  sectionTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text, marginBottom: 4 },
  benefitRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 4 },
  benefitText: { flex: 1, fontFamily: font.family, fontSize: 13, color: colors.sub, lineHeight: 19 },
  slotRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginTop: 8 },
  slotRowOn: { borderColor: colors.primary, backgroundColor: colors.chip },
  slotText: { fontFamily: font.family, fontSize: 13.5, fontWeight: "600", color: colors.text },
  slotMeta: { fontFamily: font.family, fontSize: 11.5, color: colors.sub, marginTop: 2 },
  summaryWhen: { fontFamily: font.serif, fontSize: 18, color: colors.heading, marginTop: 2 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 10 },
  totalLabel: { fontFamily: font.family, fontSize: 14, color: colors.sub },
  totalValue: { fontFamily: font.family, fontSize: 17, fontWeight: "800", color: colors.text },
  helper: { fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.muted, marginTop: 8 },
  bookingBlock: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 8 },
  bookingTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  stateChip: { backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  stateChipOk: { backgroundColor: colors.primary },
  stateText: { fontFamily: font.family, fontSize: 10.5, fontWeight: "700", color: colors.taupe },
  joinBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 13, marginTop: 12 },
  joinBtnOff: { backgroundColor: colors.beige },
  joinText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.onPrimary },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  ghostBtn: { flex: 1, alignItems: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong, paddingVertical: 11 },
  ghostBtnOff: { borderColor: colors.border },
  ghostText: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.primary },
  moveBox: { marginTop: 12, backgroundColor: colors.sheet, borderRadius: radius.md, padding: 12 },
  linkBtn: { alignItems: "center", paddingVertical: 10 },
  linkText: { fontFamily: font.family, fontSize: 12.5, color: colors.sub },
  pastRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 7 },
  pastText: { fontFamily: font.family, fontSize: 12.5, color: colors.sub },
  input: {
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 14, paddingVertical: 11, fontFamily: font.family, fontSize: 14, color: colors.text,
  },
  textarea: { minHeight: 74, textAlignVertical: "top" },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 14, alignItems: "center", marginTop: 12 },
  primaryText: { fontFamily: font.family, fontSize: 14.5, fontWeight: "700", color: colors.onPrimary },
  secondaryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong, paddingVertical: 13 },
  secondaryText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.primary },
  eqRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  eqOption: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingVertical: 13,
  },
  eqOptionOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  eqText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  eqItemsWrap: { marginTop: 16, gap: 4 },
  eqItemsTitle: { fontFamily: font.family, fontSize: 13.5, fontWeight: "700", color: colors.text },
  eqItemsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  eqChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  eqChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  eqChipText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  igRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 6 },
  igText: { fontFamily: font.family, fontSize: 12.5, color: colors.taupe },
}));
