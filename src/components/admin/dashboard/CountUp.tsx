import React, { useEffect, useState } from "react";
import { Text, TextStyle } from "react-native";

/** Number that counts up from 0 to `value` with an ease-out curve. */
export default function CountUp({
  value,
  format = (n) => Math.round(n).toLocaleString(),
  duration = 1200,
  delay = 0,
  style,
  testID,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  delay?: number;
  style?: TextStyle | TextStyle[];
  testID?: string;
}) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    let start = 0;
    const timer = setTimeout(() => {
      const tick = (t: number) => {
        if (!start) start = t;
        const p = Math.min(1, (t - start) / duration);
        setN(value * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, duration, delay]);
  return (
    <Text style={style} testID={testID}>
      {format(n)}
    </Text>
  );
}
