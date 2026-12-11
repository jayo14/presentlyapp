import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import { storage } from '@/utils/storage';
import { Button } from '@/components/Button';
import { ProgressBar } from '@/components/Meter';
import { StatusPill } from '@/components/Chip';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const SLIDES = [
  {
    title: 'Check in in seconds',
    body: 'Enter the code your lecturer shares in class, or scan the QR code. That is all it takes.',
  },
  {
    title: 'Your location is checked once',
    body: 'We confirm you are in the lecture hall at the moment you check in. No background tracking.',
  },
  {
    title: 'Know where you stand before exams',
    body: 'See attendance for every course, and your exam clearance status, as the semester goes.',
  },
];

function CodeIllustration() {
  const { colors } = useTheme();
  const letters = ['K', '7', 'M', '2', 'P', '9', 'X', '4'];
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardHead}>
        <View>
          <Text style={[styles.cardCode, { color: colors.goldInk }]}>CSC 301</Text>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Operating Systems</Text>
        </View>
        <StatusPill label="Open" tone="success" />
      </View>
      <View style={styles.codeRow}>
        {letters.map((l, i) => (
          <View
            key={i}
            style={[
              styles.codeBox,
              { backgroundColor: i === 7 ? colors.surface : colors.surfaceMuted, borderColor: i === 7 ? colors.primary : colors.border, borderWidth: i === 7 ? 2 : 1 },
            ]}
          >
            <Text style={[styles.codeText, { color: colors.text }]}>{l}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.fakeButton, { backgroundColor: colors.primary }]}>
        <Text style={[styles.fakeButtonText, { color: colors.onPrimary }]}>Check in</Text>
      </View>
    </View>
  );
}

function LocationIllustration() {
  const { colors } = useTheme();
  return (
    <View style={styles.illustrationFill}>
      <Svg width={260} height={260} viewBox="0 0 260 260">
        <Circle cx={130} cy={130} r={120} fill="none" stroke={colors.border} strokeWidth={1.5} />
        <Circle cx={130} cy={130} r={86} fill={colors.goldSoft} stroke={colors.primary} strokeWidth={1.5} strokeDasharray="6 6" />
        <Circle cx={130} cy={130} r={42} fill={colors.surface} stroke={colors.primary} strokeWidth={2} />
        <Path d="M130 108c-9 0-16 7-16 16 0 12 16 28 16 28s16-16 16-28c0-9-7-16-16-16z" fill={colors.text} />
        <Circle cx={130} cy={124} r={5.5} fill={colors.primary} />
      </Svg>
      <View style={[styles.floatingPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.dot, { backgroundColor: colors.success }]} />
        <Text style={[styles.floatingText, { color: colors.success }]}>Inside the hall</Text>
      </View>
    </View>
  );
}

function ClearanceIllustration() {
  const { colors } = useTheme();
  const rows = [
    { code: 'CSC 301', pct: 82, warn: false },
    { code: 'MTH 201', pct: 88, warn: false },
    { code: 'GST 212', pct: 68, warn: true },
  ];
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Exam clearance</Text>
        <StatusPill label="1 at risk" tone="warning" />
      </View>
      {rows.map((r) => (
        <View key={r.code} style={{ gap: 8 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.rowCode, { color: colors.text }]}>{r.code}</Text>
            <Text style={[styles.rowPct, { color: r.warn ? colors.warning : colors.success }]}>{r.pct}%</Text>
          </View>
          <ProgressBar percent={r.pct} warn={r.warn} />
        </View>
      ))}
      <Text style={[styles.limitNote, { color: colors.textMuted }]}>Clearance needs 75% attendance</Text>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;
  const pageWidth = width;

  const finish = async (destination: '/auth/sign-up' | '/auth/sign-in') => {
    await storage.setOnboardingDone();
    router.replace(destination);
  };

  const goTo = (i: number) => {
    scrollRef.current?.scrollTo({ x: i * pageWidth, animated: true });
    setIndex(i);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[styles.brandText, { color: colors.text }]}>Presently</Text>
        </View>
        {last ? null : (
          <TouchableOpacity style={styles.skip} onPress={() => finish('/auth/sign-in')} accessibilityRole="button">
            <Text style={[styles.skipText, { color: colors.textMuted }]}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.pager}
      >
        {SLIDES.map((slide, i) => (
          <View key={slide.title} style={[styles.page, { width: pageWidth }]}>
            <View style={[styles.illustration, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              {i === 0 ? <CodeIllustration /> : i === 1 ? <LocationIllustration /> : <ClearanceIllustration />}
            </View>
            <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
              {slide.title}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>{slide.body}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dotItem, { backgroundColor: i === index ? colors.primary : colors.borderStrong, width: i === index ? 24 : 8 }]}
            />
          ))}
        </View>
        {last ? (
          <>
            <Button title="Create account" onPress={() => finish('/auth/sign-up')} />
            <Button title="I already have an account" variant="ghost" size="sm" onPress={() => finish('/auth/sign-in')} />
          </>
        ) : (
          <Button title="Next" onPress={() => goTo(index + 1)} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 24,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 27,
    height: 30,
  },
  brandText: {
    fontSize: 18,
    fontFamily: Fonts.lexend.extraBold,
  },
  skip: {
    minWidth: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.semiBold,
  },
  pager: {
    flex: 1,
  },
  page: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  illustration: {
    height: 296,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  illustrationFill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 28,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    fontFamily: Fonts.lexend.extraBold,
  },
  body: {
    marginTop: 12,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Fonts.lexend.regular,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dotItem: {
    height: 8,
    borderRadius: radius.pill,
  },
  card: {
    width: 292,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardCode: {
    fontSize: 13,
    fontFamily: Fonts.lexend.semiBold,
  },
  cardTitle: {
    fontSize: 17,
    marginTop: 2,
    fontFamily: Fonts.lexend.bold,
  },
  codeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  codeBox: {
    width: 28,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: {
    fontSize: 18,
    fontFamily: Fonts.lexend.bold,
  },
  fakeButton: {
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fakeButtonText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.bold,
  },
  floatingPill: {
    position: 'absolute',
    bottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  floatingText: {
    fontSize: 13,
    fontFamily: Fonts.lexend.medium,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowCode: {
    fontSize: 14,
    fontFamily: Fonts.lexend.bold,
  },
  rowPct: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
  limitNote: {
    fontSize: 13,
    fontFamily: Fonts.lexend.regular,
  },
});
