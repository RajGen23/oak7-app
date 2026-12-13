import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get, post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { formatMoney, priceIn } from "@/src/utils/money";
import { useAuth } from "@/src/context/AuthContext";

type Product = {
  id: string;
  name: Record<string, string>;
  subtitle: Record<string, string>;
  description: Record<string, string>;
  price: number;
  prices?: Record<string, number>;
  image: string;
  images?: string[];
  colors: string[];
};

const HERO_HEIGHT = 320;

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t, pick } = useI18n();
  const currency = useAuth().user?.currency ?? "USD";
  const { showToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    get(`/products/${id}`)
      .then((p: Product) => {
        setProduct(p);
        setColor(p.colors?.[0] ?? null);
      })
      .catch(() => {});
  }, [id]);

  const addToCart = async () => {
    if (!product) return;
    setBusy(true);
    try {
      await post("/cart", { product_id: product.id, quantity: qty, color });
      showToast(t("addedToCart"));
      router.push("/cart");
    } catch {
      showToast(t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  if (!product) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const gallery = (product.images?.length ? product.images : [product.image]).filter(Boolean);

  return (
    <View style={styles.container} testID="product-detail-screen">      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <View>
          {gallery.length > 1 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
                testID="product-gallery"
              >
                {gallery.map((uri, i) => (
                  <Image key={`${uri}-${i}`} source={{ uri }} style={{ width, height: HERO_HEIGHT }} contentFit="cover" />
                ))}
              </ScrollView>
              <View style={styles.dots}>
                {gallery.map((uri, i) => (
                  <View key={`dot-${i}`} style={[styles.dot, i === slide && styles.dotActive]} />
                ))}
              </View>
            </>
          ) : (
            <Image source={{ uri: gallery[0] }} style={styles.hero} contentFit="cover" />
          )}
          <View style={[styles.heroRow, { top: insets.top + 8 }]}>
            <Pressable testID="product-back-btn" style={styles.roundBtn} onPress={() => router.back()} hitSlop={8}>
              <Feather name="chevron-left" size={22} color={colors.text} />
            </Pressable>
            <Pressable testID="product-fav-btn" style={styles.roundBtn} onPress={() => showToast(t("saved"))} hitSlop={8}>
              <Feather name="heart" size={18} color={colors.text} />
            </Pressable>
          </View>
        </View>
        <View style={{ padding: 20 }}>
          <Text style={styles.name} testID="product-name">{pick(product.name)}</Text>
          <Text style={styles.subtitle}>{pick(product.subtitle)}</Text>
          <Text style={styles.price} testID="product-price">{formatMoney(priceIn(product, currency), currency)}</Text>
          <Text style={styles.desc}>{pick(product.description)}</Text>

          <Text style={styles.label}>{t("color")}</Text>
          <View style={styles.swatchRow}>
            {product.colors.map((c) => (
              <Pressable
                key={c}
                testID={`color-swatch-${c.replace("#", "")}`}
                style={[styles.swatchOuter, color === c && styles.swatchActive]}
                onPress={() => setColor(c)}
              >
                <View style={[styles.swatch, { backgroundColor: c }]} />
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{t("quantity")}</Text>
          <View style={styles.qtyRow}>
            <Pressable testID="qty-minus-btn" style={styles.qtyBtn} onPress={() => setQty(Math.max(1, qty - 1))}>
              <Feather name="minus" size={16} color={colors.text} />
            </Pressable>
            <Text style={styles.qtyText} testID="qty-value">{qty}</Text>
            <Pressable testID="qty-plus-btn" style={styles.qtyBtn} onPress={() => setQty(qty + 1)}>
              <Feather name="plus" size={16} color={colors.text} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          testID="add-to-cart-button"
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}
          onPress={addToCart}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.addBtnText}>{t("addToCart")}</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  hero: { width: "100%", height: HERO_HEIGHT },
  dots: { position: "absolute", bottom: 12, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.6)" },
  dotActive: { backgroundColor: "#FFF", width: 18 },
  heroRow: { position: "absolute", left: 16, right: 16, flexDirection: "row", justifyContent: "space-between" },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontFamily: font.family, fontSize: 24, fontWeight: "700", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 4 },
  price: { fontFamily: font.family, fontSize: 22, fontWeight: "700", color: colors.text, marginTop: 12 },
  desc: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 10, lineHeight: 21 },
  label: { fontFamily: font.family, fontSize: 15, fontWeight: "600", color: colors.text, marginTop: 22, marginBottom: 10 },
  swatchRow: { flexDirection: "row", gap: 12 },
  swatchOuter: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  swatchActive: { borderColor: colors.text },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.border },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 18 },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.text, minWidth: 24, textAlign: "center" },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  addBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center" },
  addBtnText: { fontFamily: font.family, color: "#FFF", fontSize: 16, fontWeight: "600" },
}));
