import { useQuery } from "@tanstack/react-query";
import { useContext, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  Linking,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import {
  archive,
  type Story,
  type Topic,
  topics,
} from "../../../../../shared/archive";
import { personalPreview } from "../../config/env";
import { copy, type Tab } from "./copy";
import { Header } from "./Header";
import { fetchHeadlines } from "./headlines";
import { baseUrl, bookmark, fetchFeed, useReader } from "./reader";
import { Button, Icon, Motion, Palette, styles } from "./ui";

const covers: Record<string, number> = {
  "webb-2022": require("./art/webb.png"),
  "paris-2024": require("./art/paris.png"),
  "showcase-2024": require("./art/gaming.png"),
  "ev-2024": require("./art/ev.png"),
  "ai-act-2024": require("./art/ai.png"),
};

function Cover({ story }: { story: Story }) {
  const c = useContext(Palette);
  const [failed, setFailed] = useState<string>();
  const source =
    story.imageUrl && failed !== story.imageUrl
      ? { uri: story.imageUrl }
      : story.sample
        ? covers[story.id]
        : undefined;
  if (!source) return null;
  return (
    <View
      testID="cover-frame"
      style={{
        width: "100%",
        aspectRatio: 2.4,
        borderRadius: 18,
        overflow: "hidden",
        backgroundColor: c.chip,
      }}
    >
      <Image
        source={source}
        testID="story-cover"
        onError={() => setFailed(story.imageUrl)}
        accessible={false}
        resizeMode={story.sample ? "contain" : "cover"}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}

function Skeleton() {
  const c = useContext(Palette);
  const { prefs } = useReader();
  return (
    <View
      style={styles.column}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={copy[prefs.language].loading}
    >
      <View
        style={{
          backgroundColor: prefs.dark ? "#142956" : "#244EE8",
          borderRadius: 18,
          overflow: "hidden",
          padding: 20,
          minHeight: 140,
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <View
          style={{
            position: "absolute",
            width: 240,
            height: 240,
            borderRadius: 120,
            borderWidth: 42,
            borderColor: "#FFFFFF0D",
            top: -90,
            end: -95,
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 160,
            height: 160,
            borderRadius: 80,
            backgroundColor: "#82DFFF1A",
            bottom: -84,
            start: -45,
          }}
        />
        <Icon name="mark" color="#FFFFFF" size={44} />
        <View style={[styles.row, { justifyContent: "center" }]}>
          <ActivityIndicator color="#FFFFFF" size="small" />
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 15,
              fontWeight: "600",
              textAlign: "center",
            }}
          >
            {copy[prefs.language].loading}
          </Text>
        </View>
      </View>
      {[90, 65, 100, 95, 85, 96, 60].map((width, i) => (
        <View
          key={width}
          style={{
            height: i < 2 ? 24 : 14,
            width: `${width}%`,
            backgroundColor: c.line,
            borderRadius: 6,
          }}
        />
      ))}
    </View>
  );
}

function Article({
  story,
  height,
  next,
  position,
}: {
  story: Story;
  height: number;
  next?: () => void;
  position: string;
}) {
  const { prefs, update } = useReader();
  const c = useContext(Palette);
  const t = copy[prefs.language];
  const [headline, body] = story.text[prefs.language];
  const saved = prefs.saved.includes(story.id);
  const error = () => Alert.alert(t.failed);
  return (
    <View
      style={[
        styles.column,
        {
          minHeight: height,
          backgroundColor: c.surface,
          gap: 11,
          paddingTop: 12,
          borderBottomWidth: 1,
          borderColor: c.line,
        },
      ]}
    >
      <View style={[styles.row, { justifyContent: "space-between" }]}>
        <View style={styles.row}>
          <Icon name={story.topics[0]} color={c.accent} size={18} />
          <Text style={[styles.meta, { color: c.accent }]}>
            {story.topics.map((topic) => t.topics[topic]).join(" · ")}
          </Text>
        </View>
        <Text style={[styles.meta, { color: c.sub }]}>{position}</Text>
      </View>
      <Cover key={story.imageUrl} story={story} />
      <View style={styles.row}>
        {story.sample && (
          <Text
            style={[
              styles.meta,
              {
                color: c.accent,
                backgroundColor: c.chip,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
              },
            ]}
          >
            {t.sample}
          </Text>
        )}
        <Text style={[styles.meta, { color: c.sub }]}>
          {story.publisher} ·{" "}
          {new Date(story.date).toLocaleDateString(prefs.language, {
            dateStyle: "medium",
            timeZone: "UTC",
          })}
        </Text>
      </View>
      <Text
        accessibilityRole="header"
        style={[styles.headline, { color: c.ink }]}
      >
        {headline}
      </Text>
      <Text style={[styles.body, { color: c.ink }]}>{body}</Text>
      <View
        style={[
          styles.row,
          { marginTop: "auto", justifyContent: "space-between", gap: 2 },
        ]}
      >
        <Button
          label={t.source}
          active
          onPress={() => Linking.openURL(story.url).catch(error)}
        />
        <Button
          kind="plain"
          icon="saved"
          label={saved ? t.remove : t.save}
          active={saved}
          onPress={() => update(bookmark(prefs, story))}
        />
        <Button
          kind="plain"
          icon="share"
          label={t.share}
          onPress={() =>
            Share.share({
              message: `${headline}\n${story.publisher} · ${story.url}`,
            }).catch(error)
          }
        />
      </View>
      {next && <Button kind="plain" label={t.next} onPress={next} />}
    </View>
  );
}

function Pages({ stories }: { stories: Story[] }) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const motion = useContext(Motion);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [height, setHeight] = useState(0);
  const [offsets, setOffsets] = useState<number[]>([]);
  return (
    <Animated.ScrollView
      scrollEventThrottle={16}
      onScroll={Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
        { useNativeDriver: true },
      )}
      ref={ref}
      style={styles.page}
      testID="pages"
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      snapToOffsets={
        offsets.length === stories.length &&
        stories.every((_, i) => Number.isFinite(offsets[i]))
          ? pageStops(offsets, height)
          : undefined
      }
      decelerationRate="fast"
      snapToEnd={false}
      disableIntervalMomentum
    >
      {stories.map((story, i) => (
        <Animated.View
          style={
            motion && height && offsets[i] > 0
              ? {
                  opacity: scrollY.interpolate({
                    inputRange: [
                      offsets[i] - height,
                      offsets[i] - height * 0.55,
                    ],
                    outputRange: [0.5, 1],
                    extrapolate: "clamp",
                  }),
                }
              : undefined
          }
          key={story.id}
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setOffsets((old) => {
              if (old[i] === y) return old;
              const next = [...old];
              next[i] = y;
              return next;
            });
          }}
        >
          <Article
            story={story}
            height={height}
            position={`${i + 1} / ${stories.length}`}
            next={
              i + 1 < stories.length
                ? () =>
                    ref.current?.scrollTo({
                      y: offsets[i + 1],
                      animated: motion,
                    })
                : undefined
            }
          />
        </Animated.View>
      ))}
    </Animated.ScrollView>
  );
}

export function Feed({ tab }: { tab: Exclude<Tab, "settings"> }) {
  if (personalPreview && tab === "home") return <PersonalHeadlines />;
  return <StoryFeed tab={tab} />;
}

function PersonalHeadlines() {
  const { prefs } = useReader();
  const t = copy[prefs.language];
  const c = useContext(Palette);
  const query = useQuery({
    queryKey: ["personal-google-news-de"],
    queryFn: ({ signal }) => fetchHeadlines(signal),
    refetchInterval: 15 * 60 * 1000,
    staleTime: 60000,
    retry: 1,
  });
  const refresh = () => query.refetch();
  return (
    <View style={styles.page}>
      <Header tab="home" busy={query.isFetching} onRefresh={refresh} />
      <View style={styles.bar}>
        <Text
          accessibilityRole="header"
          style={[styles.meta, { color: c.accent }]}
        >
          {t.headlines}
        </Text>
        {query.data && (
          <Text style={[styles.meta, { color: c.sub }]}>
            {query.data.length}
          </Text>
        )}
      </View>
      {query.isError && (
        <View style={styles.bar}>
          <Text
            accessibilityRole="alert"
            style={{ color: c.ink, flexShrink: 1 }}
          >
            {t.error}
          </Text>
          <Button
            label={t.retry}
            disabled={query.isFetching}
            onPress={refresh}
          />
        </View>
      )}
      {query.isPending ? (
        <Skeleton />
      ) : (
        <FlatList
          data={query.data ?? []}
          keyExtractor={(item) => item.url}
          onRefresh={refresh}
          refreshing={query.isRefetching}
          contentContainerStyle={[styles.column, { paddingTop: 4, gap: 12 }]}
          renderItem={({ item }) => (
            <View
              style={{
                borderRadius: 18,
                backgroundColor: c.surface,
                borderWidth: 1,
                borderColor: c.line,
                padding: 16,
                gap: 10,
              }}
            >
              <View style={[styles.row, { justifyContent: "space-between" }]}>
                <Text style={[styles.meta, { color: c.accent }]}>
                  {item.publisher}
                </Text>
                <Text style={[styles.meta, { color: c.sub }]}>
                  {new Date(item.date).toLocaleString(prefs.language, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </Text>
              </View>
              <Text
                accessibilityRole="header"
                style={{
                  color: c.ink,
                  fontWeight: "700",
                  fontSize: 21,
                  lineHeight: 28,
                  direction: "ltr",
                  textAlign: "left",
                }}
              >
                {item.title}
              </Text>
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  label={t.source}
                  active
                  onPress={() =>
                    Linking.openURL(item.url).catch(() => Alert.alert(t.failed))
                  }
                />
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

function StoryFeed({ tab }: { tab: Exclude<Tab, "settings"> }) {
  const { prefs } = useReader();
  const t = copy[prefs.language];
  const c = useContext(Palette);
  const [filter, setFilter] = useState<Topic>();
  const interests = tab === "home" ? prefs.interests : filter ? [filter] : [];
  const query = useQuery({
    queryKey: ["feed", interests],
    queryFn: ({ signal }) => fetchFeed(signal, interests),
    initialData: baseUrl ? undefined : archive,
    enabled: !!baseUrl && tab !== "saved",
    retry: false,
    refetchInterval: baseUrl && tab !== "saved" ? 15 * 60 * 1000 : false,
  });
  const available = [...(prefs.snapshots ?? []), ...archive];
  const stories =
    tab === "saved"
      ? prefs.saved.flatMap((id) => available.find((s) => s.id === id) ?? [])
      : (query.data ?? archive).filter(
          (s) =>
            !interests.length || s.topics.some((t) => interests.includes(t)),
        );
  return (
    <View style={styles.page}>
      <Header
        tab={tab}
        busy={query.isFetching}
        onRefresh={
          baseUrl && tab !== "saved" ? () => query.refetch() : undefined
        }
      />
      {tab !== "saved" && query.isError && (
        <View style={styles.bar}>
          <Text
            accessibilityRole="alert"
            style={{ color: c.ink, flexShrink: 1 }}
          >
            {t.error}
          </Text>
          <Button
            label={t.retry}
            disabled={query.isFetching}
            onPress={() => query.refetch()}
          />
        </View>
      )}
      {tab === "explore" && (
        <View>
          <ScrollView
            horizontal
            contentContainerStyle={[
              styles.row,
              { flexWrap: "nowrap", paddingHorizontal: 14, paddingVertical: 8 },
            ]}
          >
            <Button
              label={t.all}
              active={!filter}
              onPress={() => setFilter(undefined)}
            />
            {topics.map((topic) => (
              <Button
                icon={topic}
                key={topic}
                label={t.topics[topic]}
                active={filter === topic}
                onPress={() => setFilter(topic)}
              />
            ))}
          </ScrollView>
        </View>
      )}
      {tab !== "saved" && query.isPending ? (
        <Skeleton />
      ) : stories.length ? (
        <Pages
          key={stories.map((story) => story.id).join(",")}
          stories={stories}
        />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.column,
            { flexGrow: 1, alignItems: "center", justifyContent: "center" },
          ]}
        >
          <View
            style={{ padding: 22, borderRadius: 48, backgroundColor: c.chip }}
          >
            <Icon
              name={tab === "saved" ? "saved" : "explore"}
              color={c.accent}
              size={36}
            />
          </View>
          <Text style={[styles.body, { color: c.sub, textAlign: "center" }]}>
            {tab === "saved" ? t.none : t.empty}
          </Text>
          {filter && (
            <Button active label={t.all} onPress={() => setFilter(undefined)} />
          )}
        </ScrollView>
      )}
    </View>
  );
}

// A tall article needs intermediate stops so a swipe cannot skip its controls.
export function pageStops(offsets: number[], height: number) {
  if (height <= 0) return undefined;
  return offsets.flatMap((start, i) => {
    const stops = [start];
    const end = offsets[i + 1];
    if (end - start > height + 1) {
      for (let y = start + height * 0.85; y < end - height; y += height * 0.85)
        stops.push(y);
      stops.push(end - height);
    }
    return stops;
  });
}
