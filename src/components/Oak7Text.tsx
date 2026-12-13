import React from "react";
import { StyleProp, Text, TextProps, TextStyle, View } from "react-native";

const BRAND = "OAK7";

/**
 * Renders the brand mark with a raised "7", matching the OAK7 wordmark logo.
 * An inline <View> is used because a nested <Text> would sit on the baseline.
 */
export function Oak7({ size = 16, style }: { size?: number; style?: StyleProp<TextStyle> }) {
  // The raise is kept small enough to stay inside the line box, otherwise the
  // "7" bleeds into the line above in wrapped paragraphs on iOS.
  const sup = size * 0.7;
  return (
    <Text style={style}>
      OAK
      <View style={{ width: sup * 0.62, height: sup, transform: [{ translateY: -size * 0.24 }] }}>
        <Text style={[style, { fontSize: sup, lineHeight: sup }]}>7</Text>
      </View>
    </Text>
  );
}

type Props = TextProps & { children?: React.ReactNode; size?: number };

/**
 * Standalone brand lockup for tight spaces (e.g. the admin sidebar) where an
 * inline superscript could wrap. Lays "OAK" and the raised "7" out side by side.
 */
export function Oak7Mark({ size = 20, style }: { size?: number; style?: StyleProp<TextStyle> }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
      <Text style={[style, { fontSize: size }]}>OAK</Text>
      <Text style={[style, { fontSize: size * 0.6, lineHeight: size * 0.6, marginTop: size * 0.08 }]}>7</Text>
    </View>
  );
}

/**
 * Drop-in replacement for <Text> that raises the "7" in every "OAK7" it finds,
 * so brand text reads correctly anywhere in the app — headings or paragraphs.
 */
export default function Oak7Text({ children, style, size, ...rest }: Props) {
  const flat = (StyleSheetFlatten(style) || {}) as TextStyle;
  const base = size ?? (typeof flat.fontSize === "number" ? flat.fontSize : 14);

  const render = (node: React.ReactNode, key: number): React.ReactNode => {
    if (typeof node !== "string" || !node.includes(BRAND)) return node;
    const parts = node.split(BRAND);
    return parts.flatMap((part, i) =>
      i === 0
        ? [part]
        : [
            <Oak7 key={`${key}-${i}`} size={base} style={style as StyleProp<TextStyle>} />,
            part,
          ]
    );
  };

  const content = Array.isArray(children)
    ? children.map((c, i) => render(c, i))
    : render(children, 0);

  return (
    <Text style={style} {...rest}>
      {content}
    </Text>
  );
}

/** Local flatten so this component stays independent of the theme helpers. */
function StyleSheetFlatten(style: StyleProp<TextStyle>): TextStyle | undefined {
  if (!style) return undefined;
  if (Array.isArray(style)) return style.reduce<TextStyle>((acc, s) => ({ ...acc, ...(StyleSheetFlatten(s as StyleProp<TextStyle>) || {}) }), {});
  return style as TextStyle;
}
