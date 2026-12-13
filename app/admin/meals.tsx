import React from "react";
import { Image, Text, View } from "react-native";
import { AdminList } from "@/src/components/admin/AdminList";
import { colors, font } from "@/src/theme";

type Meal = {
  id: string;
  category: string;
  image: string;
  name: Record<string, string>;
  ingredients: string[];
  instructions: string[];
};

export default function AdminMeals() {
  return (
    <AdminList<Meal>
      title="Nutrition Recipes"
      entityLabel="Recipe"
      endpoint="/admin/meals"
      emptyValues={{
        category: "breakfast",
        image: "",
        name: { en: "", fr: "", sq: "" },
        ingredients: [],
        instructions: [],
        duration: 15,
      }}
      fields={[
        { key: "name", label: "Recipe Name", type: "multilingual", placeholder: "Recipe name" },
        {
          key: "category",
          label: "Category",
          type: "select",
          options: [
            { value: "breakfast", label: "Breakfast" },
            { value: "lunch_dinner", label: "Lunch / Dinner" },
            { value: "snacks", label: "Snacks" },
            { value: "drinks", label: "Drinks" },
          ],
        },
        { key: "duration", label: "Duration (minutes)", type: "number", placeholder: "15" },
        { key: "image", label: "Recipe Image", type: "media" },
        { key: "ingredients", label: "Ingredients", type: "list", hint: "One ingredient per line" },
        { key: "instructions", label: "Preparation Steps", type: "list", hint: "One step per line" },
      ]}
      columns={[
        {
          key: "image",
          label: "",
          width: 64,
          render: (r) =>
            r.image ? <Image source={{ uri: r.image }} style={{ width: 48, height: 48, borderRadius: 8 }} /> : <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.beige }} />,
        },
        { key: "name", label: "Name", render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text }}>{r.name?.en || "—"}</Text> },
        { key: "category", label: "Category", width: 130, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text, textTransform: "capitalize" }}>{r.category}</Text> },
        { key: "steps", label: "Steps", width: 80, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.sub }}>{(r.instructions || []).length}</Text> },
      ]}
    />
  );
}
