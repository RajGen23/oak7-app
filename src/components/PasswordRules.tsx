import React from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, font, themedStyles } from "@/src/theme";

export type PasswordCheck = { key: string; label: string; ok: boolean };

/** Mirrors the backend password policy in server.py (validate_password_strength). */
export function passwordChecks(pwd: string): PasswordCheck[] {
  return [
    { key: "len", label: "At least 8 characters", ok: pwd.length >= 8 },
    { key: "upper", label: "One uppercase letter", ok: /[A-Z]/.test(pwd) },
    { key: "num", label: "One number", ok: /\d/.test(pwd) },
    { key: "special", label: "One special character", ok: /[^A-Za-z0-9]/.test(pwd) },
  ];
}

export const isStrongPassword = (pwd: string) => passwordChecks(pwd).every((c) => c.ok);

export default function PasswordRules({ password, confirm }: { password: string; confirm?: string }) {
  const checks = passwordChecks(password);
  const rows =
    confirm === undefined
      ? checks
      : [...checks, { key: "match", label: "Passwords match", ok: password.length > 0 && password === confirm }];
  return (
    <View style={styles.wrap} testID="password-rules">
      {rows.map((c) => (
        <View key={c.key} style={styles.row}>
          <Feather
            name={c.ok ? "check-circle" : "circle"}
            size={13}
            color={c.ok ? colors.success : colors.muted}
          />
          <Text style={[styles.label, c.ok && { color: colors.text }]} testID={`pwd-rule-${c.key}-${c.ok ? "ok" : "no"}`}>
            {c.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  wrap: { gap: 6, marginTop: 2, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { fontFamily: font.family, fontSize: 12, color: colors.sub },
}));
