import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react-native';
import { api } from '@/services/api';
import { useTimetable } from '@/hooks/useTimetable';
import { nextClass, toRows } from '@/utils/schedule';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { Ring, ATTENDANCE_LIMIT } from '@/components/Meter';
import { StatusPill } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

export default function CourseDetailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshData } = useAttendance();
  const timetable = useTimetable();
  const records = useQuery({
    queryKey: ['attendances', 'course', id],
    queryFn: async () => toRows(await api.attendances.list({ course: id })),
  });
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    try {
      setCourse(await api.courses.get(String(id)));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const enrol = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await api.courses.register(String(id));
      await Promise.all([refreshData(), load()]);
    } catch {
      setMessage('Could not register this course. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const drop = async () => {
    setBusy(true);
    try {
      await api.courses.drop(String(id));
      await refreshData();
      setDropOpen(false);
      router.replace('/(student)/courses');
    } catch {
      setDropOpen(false);
      setMessage('Could not drop this course. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ScreenHeader title="" fallback="/(student)/courses" />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      </SafeAreaView>
    );
  }

  if (failed || !course) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ScreenHeader title="" fallback="/(student)/courses" />
        <EmptyState title="Course not found" message="It may have been removed." />
      </SafeAreaView>
    );
  }

  const pct = Number(course.attendance_percentage ?? course.percentage ?? 0);
  const held = Number(course.total_sessions ?? 0);
  const low = held > 0 && pct < ATTENDANCE_LIMIT;
  const upcoming = nextClass((timetable.data ?? []).filter((e) => e.courseId === String(course.id)), new Date());
  const nextDate = upcoming ? new Date(Date.now() + upcoming.daysAway * 86400000) : null;
  const subtitle = [course.credit_units ? `${course.credit_units} units` : '', course.lecturer_name || course.instructor]
    .filter(Boolean)
    .join(' · ');
  const recent = (records.data ?? []).slice(0, 8);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <ScreenHeader title={course.code} fallback="/(student)/courses" />
      </View>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {course.is_enrolled && held > 0 ? <Ring percent={pct} size={96} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>{course.title || course.name}</Text>
            {subtitle ? <Text style={[styles.sub, { color: colors.textMuted }]}>{subtitle}</Text> : null}
            {course.is_enrolled && held > 0 ? (
              <View style={{ marginTop: 8 }}>
                <StatusPill
                  label={low ? `Below the ${ATTENDANCE_LIMIT}% limit` : `Above the ${ATTENDANCE_LIMIT}% limit`}
                  tone={low ? 'warning' : 'success'}
                />
              </View>
            ) : null}
          </View>
        </View>

        {upcoming && nextDate ? (
          <View style={[styles.next, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <CalendarDays size={22} color={colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.sub, { color: colors.textMuted, marginTop: 0 }]}>Next class</Text>
              <Text style={[styles.nextText, { color: colors.text }]}>
                {[
                  nextDate.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
                  upcoming.entry.start,
                  upcoming.entry.venue,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>
        ) : null}

        {recent.length > 0 ? (
          <>
            <Text style={[styles.section, { color: colors.text }]}>Recent check-ins</Text>
            <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {recent.map((r: any, i: number) => {
                const when = new Date(r.checked_in_at);
                return (
                  <View key={r.id} style={[styles.record, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.nextText, { color: colors.text }]}>
                        {when.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                      </Text>
                      <Text style={[styles.sub, { color: colors.textMuted, marginTop: 0 }]}>
                        {when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                        {r.verification_metadata?.source === 'manual' ? ' · Manual check-in' : ''}
                      </Text>
                    </View>
                    <StatusPill center
                      label={r.status === 'PRESENT' ? 'Attended' : r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                      tone={r.status === 'PRESENT' ? 'success' : 'warning'}
                    />
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {message ? (
          <Text style={[styles.message, { color: colors.error }]} accessibilityRole="alert">
            {message}
          </Text>
        ) : null}

        {course.is_enrolled ? (
          <TouchableOpacity style={styles.drop} onPress={() => setDropOpen(true)} accessibilityRole="button">
            <Text style={[styles.dropText, { color: colors.error }]}>Drop course</Text>
          </TouchableOpacity>
        ) : (
          <Button title="Register course" onPress={enrol} loading={busy} />
        )}
      </ScrollView>

      <Sheet visible={dropOpen} title={`Drop ${course.code}?`} onClose={() => !busy && setDropOpen(false)}>
        <Text style={[styles.sheetText, { color: colors.textSecondary }]}>
          It will be removed from your timetable and attendance list. You can register it again later.
        </Text>
        <Button title="Drop course" variant="danger" onPress={drop} loading={busy} />
        <Button title="Keep course" variant="ghost" size="sm" onPress={() => setDropOpen(false)} disabled={busy} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24 },
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32, gap: 12 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 18, borderWidth: 1, borderRadius: radius.hero, padding: 20 },
  title: { fontSize: 20, lineHeight: 24, fontFamily: Fonts.lexend.bold },
  sub: { marginTop: 4, fontSize: 13, fontFamily: Fonts.lexend.regular },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: 16 },
  nextText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  section: { marginTop: 12, fontSize: 18, fontFamily: Fonts.lexend.bold },
  list: { borderWidth: 1, borderRadius: radius.card },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 16 },
  drop: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dropText: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  message: { fontSize: 14, fontFamily: Fonts.lexend.medium },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
