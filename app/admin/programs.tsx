import React from "react";
import { Image, Text, View } from "react-native";
import { AdminList } from "@/src/components/admin/AdminList";
import { colors, font } from "@/src/theme";

type Program = {
  id: string;
  title: Record<string, string>;
  duration: number;
  difficulty: string;
  image: string;
  video_url: string;
  order?: number;
  category?: string;
  is_quick?: boolean;
};

export default function AdminPrograms() {
  return (
    <AdminList<Program>
      title="Programs"
      entityLabel="Program"
      endpoint="/admin/programs"
      emptyValues={{
        title: { en: "", fr: "", sq: "" },
        description: { en: "", fr: "", sq: "" },
        duration: 20,
        difficulty: "beginner",
        image: "",
        video_url: "",
        video_url_en: "",
        video_url_fr: "",
        video_url_sq: "",
        order: 0,
        category: "",
      }}
      fields={[
        { key: "title", label: "Title", type: "multilingual", placeholder: "Program title" },
        { key: "description", label: "Description", type: "multilingual", placeholder: "Short description", multiline: true },
        { key: "duration", label: "Duration (minutes)", type: "number", placeholder: "20" },
        {
          key: "difficulty",
          label: "Difficulty",
          type: "select",
          options: [
            { value: "beginner", label: "Beginner" },
            { value: "intermediate", label: "Intermediate" },
            { value: "advanced", label: "Advanced" },
          ],
        },
        {
          key: "category",
          label: "Category",
          type: "select",
          options: [
            { value: "", label: "Program video (courses)" },
            { value: "quick", label: "Quick Training" },
            { value: "morning_flow", label: "Morning Flow" },
          ],
        },
        { key: "image", label: "Thumbnail Image", type: "media" },
        { key: "video_url", label: "Default Video (MP4)", type: "video" },
        { key: "video_url_en", label: "English Audio Video (optional)", type: "video" },
        { key: "video_url_fr", label: "French Audio Video (optional)", type: "video" },
        { key: "video_url_sq", label: "Albanian Audio Video (optional)", type: "video" },
        { key: "order", label: "Display Order", type: "number", placeholder: "0" },
      ]}
      columns={[
        {
          key: "image",
          label: "",
          width: 64,
          render: (r) =>
            r.image ? <Image source={{ uri: r.image }} style={{ width: 48, height: 48, borderRadius: 8 }} /> : <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.beige }} />,
        },
        { key: "title", label: "Title", render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text }}>{r.title?.en || "—"}</Text> },
        { key: "duration", label: "Duration", width: 100, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text }}>{r.duration} min</Text> },
        { key: "difficulty", label: "Difficulty", width: 130, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.text, textTransform: "capitalize" }}>{r.difficulty}</Text> },
        {
          key: "category",
          label: "Category",
          width: 130,
          render: (r) => (
            <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.sub }}>
              {r.category === "morning_flow" ? "Morning Flow" : r.category === "quick" || r.is_quick ? "Quick Training" : "Program"}
            </Text>
          ),
        },
        { key: "order", label: "Order", width: 80, render: (r) => <Text style={{ fontFamily: font.family, fontSize: 13, color: colors.sub }}>{r.order ?? "—"}</Text> },
      ]}
    />
  );
}
