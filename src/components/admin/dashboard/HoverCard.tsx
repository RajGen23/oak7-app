import React from "react";
import { Pressable, ViewStyle } from "react-native";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

/** Card that slides in (staggered by `index`) and lifts gently on hover / press. */
export default function HoverCard({
  index = 0,
  style,
  children,
  onPress,
  testID,
}: {
  index?: number;
  style?: ViewStyle | (ViewStyle | false | undefined)[];
  children: React.ReactNode;
  onPress?: () => void;
  testID?: string;
}) {
  const lift = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: -6 * lift.value }, { scale: 1 + 0.015 * lift.value }],
  }));
  const on = () => (lift.value = withSpring(1, { damping: 14 }));
  const off = () => (lift.value = withSpring(0, { damping: 14 }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify().damping(16)} style={style}>
      <Pressable onHoverIn={on} onHoverOut={off} onPressIn={on} onPressOut={off} onPress={onPress} testID={testID} style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1, borderRadius: 20 }, anim]}>{children}</Animated.View>
      </Pressable>
    </Animated.View>
  );
}
