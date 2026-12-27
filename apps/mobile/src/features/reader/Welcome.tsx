import { useState } from "react";
import {
  ScrollView,
  StatusBar,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { topics } from "../../../../../shared/archive";
import { copy, languages, type Tab, tabs } from "./copy";
import { Feed } from "./Feed";
import { Header } from "./Header";
import { toggle, useReader } from "./reader";
import {
  Button,
  dark,
  Entrance,
  light,
  Motion,
  Palette,
  styles,
  useMotion,
} from "./ui";

function Preferences({ finish }: { finish: () => void }) {
  const { prefs, update } = useReader();
  const [selection, select] = useState(prefs.interests);
  const t = copy[prefs.language];
  const c = prefs.dark ? dark : light;
  const { width, fontScale } = useWindowDimensions();
  const editing = prefs.interests.length > 0;
  return (
    <>
      <Header tab={editing ? "settings" : "home"} />
      <ScrollView contentContainerStyle={styles.column}>
        <View style={{ gap: 6 }}>
          {!editing && (
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: c.ink }]}
            >
              {t.title}
            </Text>
          )}
          <Text style={[styles.body, { color: c.sub }]}>{t.intro}</Text>
        </View>
        <View
          style={[
            styles.row,
            {
              backgroundColor: c.surface,
              borderRadius: 17,
              padding: 4,
              gap: 2,
            },
          ]}
        >
          {languages.map((language) => (
            <Button
              kind="language"
              key={language}
              label={copy[language].language}
              active={language === prefs.language}
              onPress={() => update({ language })}
            />
          ))}
        </View>
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Text style={{ color: c.ink, fontSize: 18, fontWeight: "700" }}>
            {t.interests}
          </Text>
          <Text style={[styles.meta, { color: c.accent }]}>
            {selection.length} / {topics.length}
          </Text>
        </View>
        <View style={[styles.row, { alignItems: "stretch", gap: 8 }]}>
          {topics.map((topic) => (
            <Button
              wide={width / fontScale < 340}
              kind="topic"
              icon={topic}
              key={topic}
              label={t.topics[topic]}
              active={selection.includes(topic)}
              onPress={() => select(toggle(selection, topic))}
            />
          ))}
        </View>
      </ScrollView>
      <View
        style={{
          backgroundColor: c.surface,
          borderTopWidth: 1,
          borderColor: c.line,
          padding: 12,
        }}
      >
        <Button
          kind="primary"
          label={editing ? t.apply : t.start}
          disabled={!selection.length}
          onPress={() => {
            update({ interests: selection });
            finish();
          }}
        />
      </View>
    </>
  );
}

export function Welcome() {
  const { prefs, failed } = useReader();
  const [tab, setTab] = useState<Tab>("home");
  const t = copy[prefs.language];
  const c = prefs.dark ? dark : light;
  const motion = useMotion();
  const onboarding = prefs.interests.length === 0;
  return (
    <Palette.Provider value={c}>
      <SafeAreaView
        style={[
          styles.page,
          {
            backgroundColor: c.page,
            direction: prefs.language === "ar" ? "rtl" : "ltr",
          },
        ]}
      >
        <StatusBar barStyle={prefs.dark ? "light-content" : "dark-content"} />
        {failed && (
          <Text accessibilityRole="alert" style={{ color: c.ink }}>
            {t.storage}
          </Text>
        )}
        <Motion.Provider value={motion}>
          <Entrance key={onboarding ? "onboarding" : tab}>
            {onboarding || tab === "settings" ? (
              <Preferences finish={() => setTab("home")} />
            ) : (
              <Feed key={tab} tab={tab} onExplore={() => setTab("explore")} />
            )}
          </Entrance>
        </Motion.Provider>
        {!onboarding && (
          <View
            style={[
              styles.dock,
              { backgroundColor: c.surface, borderColor: c.line },
            ]}
          >
            {tabs.map((item) => (
              <Button
                kind="tab"
                icon={item}
                key={item}
                label={t[item]}
                active={tab === item}
                onPress={() => setTab(item)}
              />
            ))}
          </View>
        )}
      </SafeAreaView>
    </Palette.Provider>
  );
}
