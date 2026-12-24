import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";
import { icons } from "./art";
export const light = {
  page: "#F5F7FC",
  surface: "#FFFFFF",
  ink: "#101A32",
  accent: "#244EE8",
  chip: "#E6EDFF",
  onAccent: "#FFFFFF",
  sub: "#53617B",
  line: "#DCE2EF",
};
export const dark = {
  page: "#0C1221",
  surface: "#161F33",
  ink: "#F4F7FF",
  accent: "#A7BDFF",
  chip: "#263967",
  onAccent: "#0C1A40",
  sub: "#B6C2DB",
  line: "#33415C",
};
export const Palette = createContext(light);
type SymbolName = keyof typeof icons;
export function Icon({
  name,
  color,
  size = 21,
}: {
  name: SymbolName;
  color: string;
  size?: number;
}) {
  return (
    <Image
      accessible={false}
      source={icons[name]}
      style={{ width: size, height: size, tintColor: color }}
    />
  );
}
export const Motion = createContext(false);
export function useMotion() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    const update = (reduced: boolean) => {
      if (alive) setEnabled(!reduced);
    };
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      update,
    );
    AccessibilityInfo.isReduceMotionEnabled().then(update);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  return enabled;
}
export function Entrance({ children }: { children: ReactNode }) {
  const motion = useContext(Motion);
  const value = useRef(new Animated.Value(motion ? 0 : 1)).current;
  useEffect(() => {
    if (!motion) return;
    const animation = Animated.timing(value, {
      toValue: 1,
      duration: 190,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [motion, value]);
  return (
    <Animated.View
      style={[
        styles.page,
        motion && {
          opacity: value.interpolate({
            inputRange: [0, 1],
            outputRange: [0.7, 1],
          }),
          transform: [
            {
              translateY: value.interpolate({
                inputRange: [0, 1],
                outputRange: [6, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
export function Button({
  label,
  active,
  disabled,
  onPress,
  icon,
  wide,
  kind = "chip",
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
  icon?: SymbolName;
  wide?: boolean;
  kind?: "chip" | "topic" | "primary" | "tab" | "plain" | "language";
}) {
  const c = useContext(Palette);
  const tab = kind === "tab",
    topic = kind === "topic",
    filled = kind === "primary" || (active && kind === "chip");
  const color = filled ? c.onAccent : active ? c.accent : tab ? c.sub : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          opacity: disabled ? 0.48 : pressed ? 0.65 : 1,
          backgroundColor: filled
            ? c.accent
            : tab || kind === "plain"
              ? "transparent"
              : active
                ? c.chip
                : c.surface,
        },
        topic && {
          flexBasis: wide ? "100%" : "47%",
          flexGrow: 1,
          borderWidth: 1,
          borderColor: active ? c.accent : c.line,
          justifyContent: "flex-start",
          minHeight: 62,
        },
        kind === "language" && { flex: 1, paddingHorizontal: 3 },
        kind === "primary" && { minHeight: 52 },
        tab && {
          flex: 1,
          flexDirection: "column",
          gap: 3,
          paddingHorizontal: 1,
          paddingVertical: 6,
          borderTopWidth: 3,
          borderTopColor: active ? c.accent : "transparent",
        },
      ]}
    >
      {icon && (
        <Icon
          name={icon}
          color={topic ? c.accent : color}
          size={tab ? 23 : 20}
        />
      )}
      <Text
        style={{
          flexShrink: 1,
          textAlign: topic ? "auto" : "center",
          fontSize: tab ? 12 : kind === "primary" ? 16 : 14,
          fontWeight: active || filled ? "700" : "500",
          color,
        }}
      >
        {label}
      </Text>
      {topic && active && <Icon name="check" color={c.accent} size={15} />}
    </Pressable>
  );
}
export const styles = StyleSheet.create({
  page: { flex: 1 },
  column: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    padding: 18,
    gap: 14,
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  button: {
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    gap: 7,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    maxWidth: "100%",
  },
  title: { fontSize: 32, fontWeight: "800" },
  headline: { fontSize: 25, fontWeight: "800", lineHeight: 31 },
  body: { fontSize: 17, lineHeight: 25 },
  meta: { fontSize: 13, fontWeight: "600" },
  bar: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  dock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "stretch",
  },
});
