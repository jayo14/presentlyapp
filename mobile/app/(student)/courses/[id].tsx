import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/services/api';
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
  const low = pct < ATTENDANCE_LIMIT;
  const facts: [string, string | undefined][] = [
    ['Lecturer', course.lecturer_name || course.instructor],
    ['Units', course.credit_units ? String(course.credit_units) : undefined],
    ['Department', Array.isArray(course.department_name) ? course.department_name.join(', ') : course.department_name],
    ['Semester', course.semester ? String(course.semester) : undefined],
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title="" fallback="/(student)/courses" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32, gap: 20 }} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={[styles.code, { color: colors.goldInk }]}>{course.code}</Text>
          <Text style={[styles.title, { color: colors.text }]}>{course.title || course.name}</Text>
        </View>

        {course.is_enrolled ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
            <Ring percent={pct} size={88} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {course.sessions_attended ?? 0} of {course.total_sessions ?? 0} classes
              </Text>
              <StatusPill label={low ? `Below ${ATTENDANCE_LIMIT}% limit` : 'Cleared for exams'} tone={low ? 'warning' : 'success'} />
            </View>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 14 }]}>
          {facts
            .filter(([, v]) => !!v)
            .map(([k, v]) => (
              <View key={k} style={styles.fact}>
                <Text style={[styles.factKey, { color: colors.textMuted }]}>{k}</Text>
                <Text style={[styles.factValue, { color: colors.text }]}>{v}</Text>
              </View>
            ))}
        </View>

        {message ? (
          <Text style={[styles.message, { color: colors.error }]} accessibilityRole="alert">
            {message}
          </Text>
        ) : null}

        {course.is_enrolled ? (
          <Button title="Drop course" variant="danger" onPress={() => setDropOpen(true)} />
        ) : (
          <Button title="Register course" onPress={enrol} loading={busy} />
        )}
      </ScrollView>

      <Sheet visible={dropOpen} title={`Drop ${course.code}?`} onClose={() => !busy && setDropOpen(false)}>
        <Text style={[styles.sheetText, { color: colors.textSecondary }]}>
          You will lose your attendance records for this course and will not be able to check in to its classes.
        </Text>
        <Button title="Drop course" variant="danger" onPress={drop} loading={busy} />
        <Button title="Keep course" variant="ghost" size="sm" onPress={() => setDropOpen(false)} disabled={busy} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  code: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  title: { fontSize: 26, lineHeight: 32, letterSpacing: -0.4, fontFamily: Fonts.lexend.extraBold, marginTop: 4 },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16 },
  cardTitle: { fontSize: 16, fontFamily: Fonts.lexend.bold },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  factKey: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  factValue: { fontSize: 14, fontFamily: Fonts.lexend.semiBold, flex: 1, textAlign: 'right' },
  message: { fontSize: 14, fontFamily: Fonts.lexend.medium },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
