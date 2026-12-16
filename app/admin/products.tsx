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
  price_chf?: number | null;
  in_stock?: boolean;
  waiting_emails?: number;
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
        in_stock: true,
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
        {
          key: "in_stock",
          label: "Stock",
          type: "toggle",
          onLabel: "In stock",
          offLabel: "Out of stock",
          hint: "Out of stock: members can't buy it but can leave their email. Switching back to In stock emails everyone who is waiting.",
        },
        { key: "image", label: "Shop list photo", type: "media", hint: "The picture shown in the Shop list, before someone opens the product. A close-up of the product works best." },
        { key: "images", label: "Product page photos", type: "gallery", hint: "The photos shown when someone opens the product — swipe through as many as you like. If empty, the Shop list photo is used." },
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
        { key: "price", label: "Price", width: 110, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.text }}>{r.price_chf ? `CHF ${r.price_chf.toFixed(2)}` : `€${r.price.toFixed(2)}`}</Text> },
        {
          key: "in_stock",
          label: "Stock",
          width: 170,
          render: (r) => (
            <View>
              <Text style={{ fontFamily: font.family, fontSize: 13, fontWeight: "600", color: r.in_stock === false ? colors.primary : colors.text }}>
                {r.in_stock === false ? "Out of stock" : "In stock"}
              </Text>
              {r.waiting_emails ? (
                <Text style={{ fontFamily: font.family, fontSize: 12, color: colors.sub }}>
                  {r.waiting_emails} waiting for an email
                </Text>
              ) : null}
            </View>
          ),
        },
      ]}
    />
  );
}
