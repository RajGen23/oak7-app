import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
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
  price: number;
  prices?: Record<string, number>;
  image: string;
  category: string;
  in_stock?: boolean;
};

const CATS = ["all", "mats", "accessories", "apparel"];

export default function Shop() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const currency = useAuth().user?.currency ?? "USD";
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [cartCount, setCartCount] = useState(0);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (cat !== "all") params.set("category", cat);
    if (search) params.set("search", search);
    get(`/products?${params.toString()}`).then(setProducts).catch(() => setProducts([]));
    get("/cart").then((c) => setCartCount(c.items.reduce((n: number, i: { quantity: number }) => n + i.quantity, 0))).catch(() => {});
  }, [cat, search]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const quickAdd = async (p: Product) => {
    try {
      const c = await post("/cart", { product_id: p.id, quantity: 1 });
      setCartCount(c.items.reduce((n: number, i: { quantity: number }) => n + i.quantity, 0));
      showToast(t("addedToCart"));
    } catch {
      showToast(t("errorGeneric"), "error");
    }
  };

  return (
    <View style={styles.container} testID="shop-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{t("shop")}</Text>
          <Pressable testID="cart-icon-btn" style={styles.cartBtn} onPress={() => router.push("/cart")} hitSlop={8}>
            <Feather name="shopping-cart" size={20} color={colors.text} />
            {cartCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={colors.muted} />
          <TextInput
            testID="shop-search-input"
            style={styles.searchInput}
            placeholder={t("searchProducts")}
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
        </View>
        <View style={styles.chipRowWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {CATS.map((c) => (
              <Pressable
                key={c}
                testID={`category-chip-${c}`}
                style={[styles.chip, cat === c && styles.chipActive]}
                onPress={() => setCat(c)}
              >
                <Text style={[styles.chipText, cat === c && styles.chipTextActive]}>{t(c)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      {!products ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 12 }}
          ListEmptyComponent={<Text style={styles.empty}>{t("noProducts")}</Text>}
          renderItem={({ item }) => (
            <Pressable
              testID={`product-card-${item.id}`}
              style={styles.card}
              onPress={() => router.push(`/product/${item.id}`)}
            >
              <Image source={{ uri: item.image }} style={styles.cardImg} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>{pick(item.name)}</Text>
                <Text style={styles.cardSub} numberOfLines={1}>{pick(item.subtitle)}</Text>
                <Text style={styles.cardPrice}>{formatMoney(priceIn(item, currency), currency)}</Text>
                {item.in_stock === false && <Text style={styles.cardStock}>{t("outOfStock")}</Text>}
              </View>
              {item.in_stock === false ? (
                <Pressable
                  testID={`notify-${item.id}`}
                  style={styles.addBtn}
                  onPress={() => router.push(`/product/${item.id}`)}
                  hitSlop={8}
                  accessibilityLabel={t("notifyMe")}
                >
                  <Feather name="bell" size={16} color={colors.text} />
                </Pressable>
              ) : (
                <Pressable testID={`quick-add-${item.id}`} style={styles.addBtn} onPress={() => quickAdd(item)} hitSlop={8}>
                  <Feather name="shopping-cart" size={16} color={colors.text} />
                </Pressable>
              )}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: 20, backgroundColor: colors.surface, paddingBottom: 4 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  title: { fontFamily: font.serif, fontSize: 26, color: colors.heading },
  cartBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: { fontFamily: font.family, fontSize: 10, color: "#FFF", fontWeight: "700" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 44,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontFamily: font.family, fontSize: 14, color: colors.text },
  chipRowWrap: { height: 48 },
  chipRow: { gap: 8, alignItems: "center", paddingRight: 20 },
  chip: {
    flexShrink: 0,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  chipTextActive: { color: "#FFF" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", marginTop: 48 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  cardImg: { width: 68, height: 68, borderRadius: radius.md },
  cardTitle: { fontFamily: font.family, fontSize: 15, fontWeight: "600", color: colors.text },
  cardSub: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  cardPrice: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text, marginTop: 6 },
  cardStock: { fontFamily: font.family, fontSize: 12, fontWeight: "600", color: colors.primary, marginTop: 3 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
}));
