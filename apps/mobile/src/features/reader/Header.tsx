import { useContext } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { copy, type Tab } from "./copy";
import { useReader } from "./reader";
import { Icon, Palette } from "./ui";

type Props = { tab: Tab; busy?: boolean; onRefresh?: () => void };

export function Header({ tab, busy, onRefresh }: Props) {
  const { prefs, update } = useReader();
  const t = copy[prefs.language];
  const c = useContext(Palette);
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 340;
  const title = tab === "home" ? t.brand : t[tab];
  const mode = prefs.dark ? t.light : t.dark;
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: c.line,
      }}
    >
      <View style={[s.bar, compact && { paddingHorizontal: 10, gap: 4 }]}>
        <Image
          accessible={false}
          source={require("../../../assets/icon.png")}
          style={s.logo}
        />
        <View style={s.titles}>
          {tab !== "home" && !compact && (
            <Text style={[s.brand, { color: c.accent }]}>{t.brand}</Text>
          )}
          <Text
            accessibilityRole="header"
            style={[
              s.title,
              {
                color: c.ink,
                fontSize: compact ? 18 : tab === "home" ? 24 : 21,
              },
            ]}
          >
            {title}
          </Text>
        </View>
        {onRefresh && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.refresh}
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={onRefresh}
            style={({ pressed }) => [
              s.action,
              pressed && { backgroundColor: c.chip },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={c.accent} />
            ) : (
              <Icon name="refresh" color={c.ink} />
            )}
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={mode}
          onPress={() => update({ dark: !prefs.dark })}
          style={({ pressed }) => [s.action, { opacity: pressed ? 0.65 : 1 }]}
        >
          <View style={[s.circle, { backgroundColor: c.chip }]}>
            <Icon
              name={prefs.dark ? "sun" : "dark"}
              color={c.accent}
              size={20}
            />
          </View>
        </Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  bar: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  logo: { width: 38, height: 38, borderRadius: 11 },
  titles: { flex: 1 },
  brand: { fontSize: 12, fontWeight: "700" },
  title: { fontWeight: "800" },
  action: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  circle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
});
