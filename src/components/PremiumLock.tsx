import React from "react";
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect, Path, Circle } from "react-native-svg";
import { colors } from "@/src/theme";

/**
 * OAK7 premium-access badge — an original padlock "gem" used to mark
 * workout videos that require an active subscription. The rounded-square
 * chip picks up the live theme accent (rose or blue) with a soft gradient,
 * a clean white padlock and a small shine so it reads as "premium" rather
 * than "disabled".
 */
export default function PremiumLock({ size = 28 }: { size?: number }) {
  return (
    <View
      style={{
        borderRadius: size * 0.3,
        boxShadow: "0px 2px 4px rgba(0,0,0,0.18)",
        elevation: 3,
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <LinearGradient id="oak7lock" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.accent} stopOpacity={0.82} />
          </LinearGradient>
        </Defs>
        {/* Rounded gem chip */}
        <Rect x="0.5" y="0.5" width="23" height="23" rx="7" fill="url(#oak7lock)" />
        {/* Soft top shine */}
        <Rect x="3.5" y="2.6" width="17" height="6" rx="3" fill="#FFFFFF" opacity={0.16} />
        {/* Shackle */}
        <Path
          d="M8.3 10.4 V8.4 a3.7 3.7 0 0 1 7.4 0 V10.4"
          stroke="#FFFFFF"
          strokeWidth={1.7}
          fill="none"
          strokeLinecap="round"
        />
        {/* Body */}
        <Rect x="6" y="10.2" width="12" height="8.6" rx="2.4" fill="#FFFFFF" />
        {/* Keyhole */}
        <Circle cx="12" cy="13.7" r="1.5" fill={colors.primary} />
        <Rect x="11.3" y="13.7" width="1.4" height="3.1" rx="0.7" fill={colors.primary} />
      </Svg>
    </View>
  );
}
