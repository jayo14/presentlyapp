import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, MapPin, ChevronRight, ShieldCheck, Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useLecturerCourses, useVenues } from '@/hooks/useLecturer';
import { api } from '@/services/api';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const LENGTHS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' },
];

const DELAYS = [
  { minutes: 60, label: 'In 1 hour' },
  { minutes: 120, label: 'In 2 hours' },
  { minutes: 1440, label: 'Tomorrow at this time' },
];

type Which = 'course' | 'venue' | 'later' | null;

export default function StartSessionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const client = useQueryClient();
  const params = useLocalSearchParams<{ course?: string }>();
  const courses = useLecturerCourses();
  const venues = useVenues();

  const [courseId, setCourseId] = useState<string | null>(null);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(60);
  const [open, setOpen] = useState<Which>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wanted = courseId ?? (params.course ? String(params.course) : null);
  const course = (courses.data ?? []).find((c: any) => String(c.id) === wanted) ?? (courses.data ?? [])[0];
  const venue = (venues.data ?? []).find((v: any) => String(v.id) === venueId);

  const create = async (delay: number) => {
    setOpen(null);
    if (!course || !venue) {
      setError(!course ? 'Choose a course first.' : 'Choose a venue first.');
      return;
    }
    setBusy(true);
    setError(null);
    const start = new Date(Date.now() + delay * 60000);
    const end = new Date(start.getTime() + minutes * 60000).toISOString();
    try {
      const session: any = await api.sessions.create({
        course: course.id,
        venue: venue.id,
        start_time: start.toISOString(),
        end_time: end,
        expiry_time: end,
        is_active: true,
        require_qr: true,
        require_gps: true,
        require_pin: true,
      });
      client.invalidateQueries({ queryKey: ['lecturer'] });
      if (delay > 0) {
        router.replace('/(lecturer)/sessions');
      } else {
        router.replace(`/(lecturer)/session/${session.id}`);
      }
    } catch {
      setError('Could not start the session. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const selectors = [
    {
      key: 'course' as const,
      label: 'Course',
      Icon: BookOpen,
      title: course ? `${course.code} · ${course.title || course.name}` : 'Choose a course',
      detail: course ? `${course.enrolled_students_count ?? 0} registered` : undefined,
    },
    {
      key: 'venue' as const,
      label: 'Venue',
      Icon: MapPin,
      title: venue?.name ?? 'Choose a venue',
      detail: venue?.verification_radius ? `Location check within ${venue.verification_radius} m` : undefined,
    },
  ];

  const options: any[] = open === 'course' ? courses.data ?? [] : venues.data ?? [];
  const loadingOptions = open === 'course' ? courses.isLoading : venues.isLoading;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <ScreenHeader title="Start a session" fallback="/(lecturer)" />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {selectors.map(({ key, label, Icon, title, detail }) => (
          <View key={key} style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
            <TouchableOpacity
              style={[styles.select, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
              onPress={() => setOpen(key)}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${title}`}
            >
              <View style={[styles.selectIcon, { backgroundColor: colors.goldSoft }]}>
                <Icon size={20} color={colors.goldInk} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.selectTitle, { color: colors.text }]} numberOfLines={1}>{title}</Text>
                {detail ? <Text style={[styles.detail, { color: colors.textMuted }]}>{detail}</Text> : null}
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: colors.text }]}>How long</Text>
          <View style={styles.pills}>
            {LENGTHS.map((l) => {
              const on = l.minutes === minutes;
              return (
                <TouchableOpacity
                  key={l.minutes}
                  style={[styles.pill, { backgroundColor: on ? colors.text : colors.surface, borderColor: on ? colors.text : colors.border }]}
                  onPress={() => setMinutes(l.minutes)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.pillText, { color: on ? colors.background : colors.textSecondary }]}>{l.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.select, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ShieldCheck size={24} color={colors.success} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.selectTitle, { color: colors.text }]}>Code, QR and location</Text>
            <Text style={[styles.detail, { color: colors.textMuted }]}>Students need to be in the room</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {error ? <Text style={[styles.error, { color: colors.error }]} accessibilityRole="alert">{error}</Text> : null}
        <Button title="Start session" onPress={() => create(0)} loading={busy} />
        <Button title="Schedule for later" variant="ghost" size="sm" onPress={() => setOpen('later')} disabled={busy} />
      </View>

      <Sheet visible={open === 'course' || open === 'venue'} title={open === 'course' ? 'Choose a course' : 'Choose a venue'} onClose={() => setOpen(null)}>
        {loadingOptions ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 32 }} />
        ) : (
          <FlatList
            data={options}
            keyExtractor={(o) => String(o.id)}
            style={{ maxHeight: 360 }}
            ListEmptyComponent={
              <Text style={[styles.empty, { color: colors.textMuted }]}>
                {open === 'course' ? 'No courses yet. Create one from the Courses tab.' : 'No venues have been added yet.'}
              </Text>
            }
            renderItem={({ item }) => {
              const selected = String(item.id) === String(open === 'course' ? course?.id : venueId);
              return (
                <TouchableOpacity
                  style={[styles.option, { borderBottomColor: colors.border }]}
                  onPress={() => {
                    if (open === 'course') setCourseId(String(item.id));
                    else setVenueId(String(item.id));
                    setError(null);
                    setOpen(null);
                  }}
                  accessibilityRole="button"
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    {open === 'course' ? `${item.code} · ${item.title || item.name}` : item.name}
                  </Text>
                  {selected ? <Check size={20} color={colors.goldInk} /> : null}
                </TouchableOpacity>
              );
            }}
          />
        )}
      </Sheet>

      <Sheet visible={open === 'later'} title="Schedule for later" onClose={() => setOpen(null)}>
        <View style={{ gap: 8, marginTop: 8 }}>
          {DELAYS.map((d) => (
            <Button key={d.minutes} title={d.label} variant="secondary" size="sm" onPress={() => create(d.minutes)} />
          ))}
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24 },
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24, gap: 20 },
  label: { fontSize: 14, fontFamily: Fonts.lexend.medium },
  select: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderWidth: 1, borderRadius: radius.field, paddingVertical: 10, paddingHorizontal: 14 },
  selectIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  selectTitle: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  detail: { marginTop: 2, fontSize: 13, fontFamily: Fonts.lexend.regular },
  pills: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, height: 44, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 13, fontFamily: Fonts.lexend.semiBold },
  footer: { paddingHorizontal: 24, paddingBottom: 12, gap: 8 },
  error: { fontSize: 14, textAlign: 'center', fontFamily: Fonts.lexend.medium },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 12 },
  optionText: { flex: 1, fontSize: 16, fontFamily: Fonts.lexend.medium },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 15, fontFamily: Fonts.lexend.regular },
});
