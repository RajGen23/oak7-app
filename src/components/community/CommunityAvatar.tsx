import React from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

export type Author = { id?: string; name?: string; role?: string; gender?: string };

const initials = (name?: string) =>
  (name || "M")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

/** Initials bubble used across the community feed. Admin posts get the studio mark. */
export default function CommunityAvatar({ author, size = 38 }: { author: Author; size?: number }) {
  const isAdmin = author?.role === "admin";
  return (
    <View
      style={[
        styles.bubble,
        { width: size, height: size, borderRadius: size / 2 },
        isAdmin && styles.bubbleAdmin,
      ]}
    >
      {isAdmin ? (
        <Feather name="feather" size={size * 0.45} color={colors.onPrimary} />
      ) : (
        <Text style={[styles.text, { fontSize: size * 0.36 }]}>{initials(author?.name)}</Text>
      )}
    </View>
  );
}

/** Author name + relative time, with the verified tick for the studio account. */
export function AuthorLine({ author, time, size = 13 }: { author: Author; time: string; size?: number }) {
  return (
    <View style={styles.line}>
      <Oak7Text style={[styles.name, { fontSize: size }]} size={size} numberOfLines={1}>
        {author?.role === "admin" ? "OAK7 Admin" : author?.name || "Member"}
      </Oak7Text>
      {author?.role === "admin" ? <Feather name="check-circle" size={12} color={colors.accent} /> : null}
      <Text style={styles.time}>{time}</Text>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  bubble: { backgroundColor: colors.chip, alignItems: "center", justifyContent: "center" },
  bubbleAdmin: { backgroundColor: colors.primary },
  text: { fontFamily: font.family, fontWeight: "700", color: colors.taupe },
  line: { flexDirection: "row", alignItems: "center", gap: 5 },
  name: { fontFamily: font.family, fontWeight: "700", color: colors.text },
  time: { fontFamily: font.family, fontSize: 11, color: colors.muted },
}));
