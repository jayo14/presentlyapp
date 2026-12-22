import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useCourseReports, useLecturerCourses, useLecturerSessions } from '@/hooks/useLecturer';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { RepsList } from '@/components/RepsSheet';
import { StudentRow } from '@/components/StudentRow';
import { SessionRow } from '@/components/SessionRow';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

type Tab = 'students' | 'sessions' | 'reps';

export default function LecturerCourseScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const courses = useLecturerCourses();
  const sessions = useLecturerSessions();
  const [tab, setTab] = useState<Tab>('students');

  const course = (courses.data ?? []).find((c: any) => String(c.id) === String(id));
  const report = useCourseReports(course ? [course] : [])[0];
  const students: any[] = report?.data?.students ?? [];
  const roster = students.map((s) => ({ ...s, name: s.full_name }));
  const held = (sessions.data ?? []).filter((s: any) => String(s.course) === String(id));
  const levels = (course?.applicable_levels ?? []).join(', ');
  const meta = [levels ? `${levels} level` : '', course?.credit_units ? `${course.credit_units} units` : '', '75% needed for exam']
    .filter(Boolean)
    .join(' · ');

  if (!course) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.pad}>
          <ScreenHeader title="Course" fallback="/(lecturer)/courses" />
        </View>
        {courses.isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 64 }} />
        ) : (
          <Text style={[styles.empty, { color: colors.textMuted }]}>This course could not be loaded.</Text>
        )}
      </SafeAreaView>
    );
  }

  const facts = [
    [course.enrolled_students_count ?? students.length, 'Registered'],
    [report?.data ? `${Math.round(report.data.avg_attendance)}%` : '–', 'Average'],
    [report?.data?.at_risk_count ?? '–', 'At risk'],
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.pad}>
        <ScreenHeader title={course.code} fallback="/(lecturer)/courses" />
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{course.title || course.name}</Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>{meta}</Text>
        </View>
        <View style={styles.facts}>
          {facts.map(([value, label]) => (
            <View key={label} style={[styles.fact, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.factValue, { color: colors.text }]}>{value}</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>
        <Segmented
          options={[
            { value: 'students', label: 'Students' },
            { value: 'sessions', label: 'Sessions' },
            { value: 'reps', label: 'Reps' },
          ]}
          value={tab}
          onChange={(v) => setTab(v)}
        />
        {tab === 'students' ? (
          students.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              {report?.isLoading ? 'Loading students…' : 'No students have registered yet.'}
            </Text>
          ) : (
            <View>
              {students.map((s) => (
                <StudentRow key={s.id} name={s.full_name} matric={s.matric_number} rate={s.attendance_rate} />
              ))}
            </View>
          )
        ) : null}
        {tab === 'sessions' ? (
          held.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textMuted }]}>No sessions yet.</Text>
          ) : (
            <View>
              {held.map((s: any) => (
                <SessionRow key={s.id} session={s} enrolled={course.enrolled_students_count ?? 0} />
              ))}
            </View>
          )
        ) : null}
        {tab === 'reps' ? <RepsList courseId={String(id)} students={roster} /> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title="Start session"
          onPress={() => router.push({ pathname: '/(lecturer)/start-session' as any, params: { course: String(id) } })}
        />
        <TouchableOpacity onPress={() => router.push('/(lecturer)/analytics')} style={styles.link} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.goldInk }]}>View records</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { paddingHorizontal: 24 },
  body: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, gap: 16 },
  title: { fontSize: 22, fontFamily: Fonts.lexend.bold },
  meta: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  facts: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, borderWidth: 1, borderRadius: radius.card, paddingVertical: 14, alignItems: 'center' },
  factValue: { fontSize: 22, fontFamily: Fonts.lexend.extraBold },
  empty: { paddingVertical: 24, textAlign: 'center', fontSize: 14, fontFamily: Fonts.lexend.regular },
  footer: { paddingHorizontal: 24, paddingBottom: 96 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
});
