import React from "react";
import { Image, Text, View } from "react-native";
import { AdminList } from "@/src/components/admin/AdminList";
import { colors, font } from "@/src/theme";

type Product = {
  id: string;
  name: Record<string, string>;
  price: number;
  category: string;
  image: string;
  images?: string[];
};

export default function AdminProducts() {
  return (
    <AdminList<Product>
      title="Products"
      entityLabel="Product"
      endpoint="/admin/products"
      emptyValues={{
        name: { en: "", fr: "", sq: "" },
        subtitle: { en: "", fr: "", sq: "" },
        description: { en: "", fr: "", sq: "" },
        price: 0,
        category: "mats",
        images: [],
        colors: [],
      }}
      fields={[
        { key: "name", label: "Name", type: "multilingual", placeholder: "Product name" },
        { key: "subtitle", label: "Subtitle", type: "multilingual", placeholder: "Short subtitle" },
        { key: "description", label: "Description", type: "multilingual", placeholder: "Full description", multiline: true },
        { key: "price", label: "Base Price (EUR)", type: "number", placeholder: "29.99" },
        { key: "price_chf", label: "Price in CHF (optional)", type: "number", placeholder: "auto-converted when empty" },
        { key: "price_usd", label: "Price in USD (optional)", type: "number", placeholder: "auto-converted when empty" },
        {
          key: "category",
          label: "Category",
          type: "select",
          options: [
            { value: "mats", label: "Mats" },
            { value: "accessories", label: "Accessories" },
            { value: "apparel", label: "Apparel" },
          ],
        },
        { key: "images", label: "Product Images", type: "gallery", hint: "Upload or paste any number of images — the first one is the main photo shown in the shop." },
        { key: "colors", label: "Color Swatches", type: "list", hint: "One hex color per line, e.g. #1C1B1A" },
      ]}
      columns={[
        {
          key: "image",
          label: "",
          width: 64,
          render: (r) =>
            r.image ? <Image source={{ uri: r.image }} style={{ width: 48, height: 48, borderRadius: 8 }} /> : <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.beige }} />,
        },
        { key: "images", label: "Photos", width: 80, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.sub }}>{r.images?.length ?? (r.image ? 1 : 0)}</Text> },
        { key: "name", label: "Name", render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text }}>{r.name?.en || "—"}</Text> },
        { key: "category", label: "Category", width: 130, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text, textTransform: "capitalize" }}>{r.category}</Text> },
        { key: "price", label: "Price", width: 100, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.text }}>€{r.price.toFixed(2)}</Text> },
      ]}
    />
  );
}
