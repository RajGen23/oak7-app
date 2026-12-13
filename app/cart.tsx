import React, { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { del, get, post, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { formatMoney } from "@/src/utils/money";
import { INSTAGRAM_URL } from "@/src/constants/links";

type CartData = {
  items: {
    item_id: string;
    quantity: number;
    color?: string;
    line_total: number;
    product: { id: string; name: Record<string, string>; subtitle: Record<string, string>; price: number; prices?: Record<string, number>; image: string };
  }[];
  subtotal: number;
  shipping: number;
  discount: number;
  discount_code: string | null;
  discount_percent: number;
  total: number;
  currency: string;
  country: string;
  can_checkout: boolean;
  blocked_reason: "instagram_only" | "no_shipping" | null;
  free_shipping: boolean;
  free_shipping_threshold_eur: number;
};

export default function Cart() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartData | null>(null);
  const [promo, setPromo] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const cur = cart?.currency ?? "USD";

  const applyPromo = async () => {
    if (!promo.trim()) return;
    setPromoBusy(true);
    try {
      setCart(await post("/cart/discount", { code: promo.trim() }));
      setPromo("");
      showToast(t("promoApplied"));
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setPromoBusy(false);
    }
  };

  const removePromo = async () => {
    try {
      setCart(await del("/cart/discount"));
    } catch {}
  };

  useFocusEffect(
    useCallback(() => {
      get("/cart").then(setCart).catch(() => {});
    }, [])
  );

  const changeQty = async (itemId: string, q: number) => {
    try {
      setCart(await put(`/cart/${itemId}`, { quantity: q }));
    } catch {}
  };

  const remove = async (itemId: string) => {
    try {
      setCart(await del(`/cart/${itemId}`));
    } catch {}
  };

  const goToDelivery = () => router.push("/delivery-details");

  return (
    <View style={styles.container} testID="cart-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable testID="cart-back-btn" style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("yourCart")}</Text>
        <Text style={styles.edit}>{t("edit")}</Text>
      </View>

      {!cart ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : cart.items.length === 0 ? (
        <View style={styles.loading}>
          <Feather name="shopping-bag" size={40} color={colors.muted} />
          <Text style={styles.emptyText}>{t("cartEmpty")}</Text>
        </View>
      ) : (
        <>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 12 }}>
            {cart.items.map((it) => (
              <View key={it.item_id} style={styles.itemCard} testID={`cart-item-${it.item_id}`}>
                <Image source={{ uri: it.product.image }} style={styles.itemImg} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName} numberOfLines={1}>{pick(it.product.name)}</Text>
                  <Text style={styles.itemSub} numberOfLines={1}>{pick(it.product.subtitle)}</Text>
                  <Text style={styles.itemPrice}>{formatMoney(it.line_total / it.quantity, cur)}</Text>
                </View>
                <View style={styles.itemRight}>
                  <Pressable testID={`cart-remove-${it.item_id}`} onPress={() => remove(it.item_id)} hitSlop={8}>
                    <Feather name="x" size={16} color={colors.muted} />
                  </Pressable>
                  <View style={styles.qtyRow}>
                    <Pressable
                      testID={`cart-qty-minus-${it.item_id}`}
                      style={styles.qtyBtn}
                      onPress={() => changeQty(it.item_id, it.quantity - 1)}
                    >
                      <Feather name="minus" size={13} color={colors.text} />
                    </Pressable>
                    <Text style={styles.qtyText}>{it.quantity}</Text>
                    <Pressable
                      testID={`cart-qty-plus-${it.item_id}`}
                      style={styles.qtyBtn}
                      onPress={() => changeQty(it.item_id, it.quantity + 1)}
                    >
                      <Feather name="plus" size={13} color={colors.text} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.promoCard}>
              {cart.discount_code ? (
                <View style={styles.promoApplied} testID="cart-promo-applied">
                  <Feather name="check-circle" size={15} color={colors.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.promoCode}>{cart.discount_code}</Text>
                    <Text style={styles.promoMeta}>
                      -{cart.discount_percent}% • {formatMoney(cart.discount, cur)} {t("off")}
                    </Text>
                  </View>
                  <Pressable onPress={removePromo} hitSlop={8} testID="cart-promo-remove">
                    <Feather name="x" size={16} color={colors.muted} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.promoRow}>
                  <TextInput
                    style={styles.promoInput}
                    value={promo}
                    onChangeText={setPromo}
                    placeholder={t("promoPlaceholder")}
                    placeholderTextColor={colors.muted}
                    autoCapitalize="characters"
                    testID="cart-promo-input"
                  />
                  <Pressable style={styles.promoBtn} onPress={applyPromo} disabled={promoBusy} testID="cart-promo-apply">
                    {promoBusy ? (
                      <ActivityIndicator color={colors.onPrimary} size="small" />
                    ) : (
                      <Text style={styles.promoBtnText}>{t("apply")}</Text>
                    )}
                  </Pressable>
                </View>
              )}
            </View>

            <View style={styles.totals}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{t("subtotal")}</Text>
                <Text style={styles.totalValue} testID="cart-subtotal">{formatMoney(cart.subtotal, cur)}</Text>
              </View>
              {cart.discount > 0 && (
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: colors.success }]}>
                    {t("discount")} ({cart.discount_percent}%)
                  </Text>
                  <Text style={[styles.totalValue, { color: colors.success }]} testID="cart-discount">
                    -{formatMoney(cart.discount, cur)}
                  </Text>
                </View>
              )}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{t("shipping")}</Text>
                <Text style={styles.totalValue}>{cart.shipping === 0 ? "Free" : formatMoney(cart.shipping, cur)}</Text>
              </View>
              {cart.country === "CH" && !cart.free_shipping ? (
                <Text style={styles.shipHint} testID="cart-free-ship-hint">
                  Free delivery on orders over €{cart.free_shipping_threshold_eur.toFixed(0)}
                </Text>
              ) : null}
              <View style={[styles.totalRow, styles.totalDivider]}>
                <Text style={styles.grandLabel}>{t("total")}</Text>
                <Text style={styles.grandValue} testID="cart-total">{formatMoney(cart.total, cur)}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
            <Pressable
              testID="checkout-button"
              style={({ pressed }) => [styles.checkoutBtn, pressed && { opacity: 0.85 }]}
              onPress={goToDelivery}
            >
              <Text style={styles.checkoutText}>{t("continueToDelivery")}</Text>
            </Pressable>
            <Pressable
              testID="cart-instagram-button"
              style={({ pressed }) => [styles.igBtn, pressed && { opacity: 0.85 }]}
              onPress={() => Linking.openURL(INSTAGRAM_URL)}
            >
              <Feather name="instagram" size={16} color={colors.taupe} />
              <Text style={styles.igBtnText}>{t("kosovoDmCta")}</Text>
            </Pressable>
            <Text style={styles.secure}>
              {t("secureCheckout")} <Text style={{ fontWeight: "700", color: colors.text }}>stripe</Text>
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  blockedBox: {
    flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.chip,
    borderRadius: radius.md, padding: 12, marginBottom: 12,
  },
  blockedText: { flex: 1, fontFamily: font.family, fontSize: 12.5, color: colors.taupe, lineHeight: 18 },
  igBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 10,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  igBtnText: { fontFamily: font.family, fontSize: 13.5, color: colors.taupe, fontWeight: "600" },
  shipHint: { fontFamily: font.family, fontSize: 11.5, color: colors.taupe, textAlign: "right", marginTop: 2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  back: { width: 40 },
  title: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  edit: { fontFamily: font.family, fontSize: 13, color: colors.sub, width: 40, textAlign: "right" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontFamily: font.family, fontSize: 14, color: colors.sub },
  itemCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  itemImg: { width: 60, height: 60, borderRadius: radius.md },
  itemName: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  itemSub: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  itemPrice: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.text, marginTop: 4 },
  itemRight: { alignItems: "flex-end", justifyContent: "space-between" },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text, minWidth: 16, textAlign: "center" },
  totals: { marginTop: 8, gap: 10 },
  promoCard: { marginTop: 6 },
  promoRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  promoInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: font.family,
    fontSize: 14,
    color: colors.text,
    letterSpacing: 0.8,
  },
  promoBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 20,
    paddingVertical: 14,
    minWidth: 84,
    alignItems: "center",
  },
  promoBtnText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.onPrimary },
  promoApplied: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.chip,
    borderRadius: radius.md,
    padding: 13,
  },
  promoCode: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text, letterSpacing: 0.8 },
  promoMeta: { fontFamily: font.family, fontSize: 11.5, color: colors.sub, marginTop: 2 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { fontFamily: font.family, fontSize: 14, color: colors.sub },
  totalValue: { fontFamily: font.family, fontSize: 14, color: colors.text, fontWeight: "500" },
  totalDivider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 2 },
  grandLabel: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text },
  grandValue: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text },
  footer: { paddingHorizontal: 20, paddingTop: 8, backgroundColor: colors.surface },
  checkoutBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center" },
  checkoutText: { fontFamily: font.family, color: "#FFF", fontSize: 16, fontWeight: "600" },
  secure: { fontFamily: font.family, fontSize: 12, color: colors.sub, textAlign: "center", marginTop: 10 },
}));
