import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  multi?: boolean;
  emoji?: string;
  testID?: string;
};

export function Option({ label, selected, onPress, multi, emoji, testID }: Props) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      style={[styles.row, selected && styles.rowSelected]}
    >
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      <View style={[styles.mark, multi && styles.markSquare, selected && styles.markSelected]}>
        {selected && <Feather name="check" size={12} color={colors.onPrimary} />}
      </View>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, testID }: Omit<Props, "multi" | "emoji">) {
  return (
    <Pressable onPress={onPress} testID={testID} style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = themedStyles((colors) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 15,
    marginBottom: 10,
    minHeight: 52,
  },
  rowSelected: { borderColor: colors.primary, backgroundColor: colors.chip },
  emoji: { fontSize: 16 },
  label: { flex: 1, fontFamily: font.family, fontSize: 14, color: colors.text, lineHeight: 19 },
  labelSelected: { fontWeight: "700", color: colors.heading },
  mark: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  markSquare: { borderRadius: 6 },
  markSelected: { backgroundColor: colors.primary, borderColor: colors.primary },

  chip: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: font.family, fontSize: 13.5, color: colors.text },
  chipTextSelected: { color: colors.onPrimary, fontWeight: "700" },
}));
