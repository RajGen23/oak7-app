import React, { useEffect } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { colors } from "@/src/theme";

type Props = {
  children: React.ReactNode;
  /** Match the child's border radius so the halo hugs its shape. */
  radius?: number;
  enabled?: boolean;
  style?: ViewStyle;
};

/**
 * A soft halo ring that keeps pulsing outward from whatever it wraps — used to
 * draw the eye to the main call to action without a hard "flashing" effect.
 */
export default function PulseRing({ children, radius = 999, enabled = true, style }: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!enabled) return;
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );
  }, [enabled, progress]);

  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * 0.16 }],
    opacity: 0.6 * (1 - progress.value),
  }));

  if (!enabled) return <View style={style}>{children}</View>;

  return (
    <View style={style}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius, borderWidth: 2, borderColor: colors.primary },
          ring,
        ]}
      />
      {children}
    </View>
  );
}
