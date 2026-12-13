import React, { createContext, useContext, useRef, useState } from "react";
import { Animated, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, font, themedStyles } from "@/src/theme";

type ToastCtx = { showToast: (msg: string, type?: "success" | "error") => void };
const Ctx = createContext<ToastCtx>({ showToast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState("");
  const [type, setType] = useState<"success" | "error">("success");
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (m: string, t: "success" | "error" = "success") => {
    setMsg(m);
    setType(t);
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    }, 2200);
  };

  return (
    <Ctx.Provider value={{ showToast }}>
      {children}
      {msg ? (
        <Animated.View
          pointerEvents="none"
          testID="app-toast"
          style={[
            styles.toast,
            { top: insets.top + 12, opacity, backgroundColor: type === "error" ? colors.error : colors.primary },
          ]}
        >
          <Text style={styles.text}>{msg}</Text>
        </Animated.View>
      ) : null}
    </Ctx.Provider>
  );
}

const styles = themedStyles((colors) => ({
  toast: {
    position: "absolute",
    left: 24,
    right: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    alignItems: "center",
    boxShadow: "0px 4px 8px rgba(0,0,0,0.15)",
    elevation: 6,
  },
  text: { color: "#FFF", fontSize: 14, fontFamily: font.family, fontWeight: "600" },
}));

export const useToast = () => useContext(Ctx);
