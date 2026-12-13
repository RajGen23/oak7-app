import React, { useEffect } from "react";
import { View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/** Soft blob that floats and breathes forever — decoration for the hero banner. */
export function FloatingBlob({ size, color, style, delay = 0 }: { size: number; color: string; style: ViewStyle; delay?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t, delay]);
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: -14 * t.value }, { scale: 1 + 0.08 * t.value }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style, anim]}
    />
  );
}

/** Pulsing "live" dot. */
export function LiveDot({ color }: { color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withSequence(withTiming(1, { duration: 1100 }), withTiming(0, { duration: 0 })), -1);
  }, [p]);
  const ring = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ scale: 1 + 1.6 * p.value }] }));
  return (
    <View style={{ width: 10, height: 10, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", width: 10, height: 10, borderRadius: 5, backgroundColor: color }, ring]} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

/** Horizontal bar that grows to `pct` (0–1). */
export function GrowBar({ pct, color, track, delay = 0 }: { pct: number; color: string; track: string; delay?: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withTiming(Math.max(0, Math.min(1, pct)), { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [pct, delay, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: track, overflow: "hidden" }}>
      <Animated.View style={[{ height: 10, borderRadius: 5, backgroundColor: color }, anim]} />
    </View>
  );
}
