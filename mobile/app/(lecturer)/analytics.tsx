import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Share, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useCourseReports, useLecturerCourses, useLecturerSessions } from '@/hooks/useLecturer';
import { FilterChip } from '@/components/Chip';
import { StudentRow } from '@/components/StudentRow';
import { EmptyState } from '@/components/EmptyState';
import { ATTENDANCE_LIMIT } from '@/components/Meter';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';
import { isLive } from '@/utils/sessions';

const CHART_HEIGHT = 96;
const cell = (v: unknown) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;

export default function RecordsScreen() {
  const { colors } = useTheme();
  const courses = useLecturerCourses();
  const sessions = useLecturerSessions();
  const list: any[] = courses.data ?? [];
  const reports = useCourseReports(list);
  const [picked, setPicked] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const index = Math.max(0, list.findIndex((c) => String(c.id) === picked));
  const course = list[index];
  const report = reports[index]?.data;
  const students: any[] = report?.students ?? [];
  const atRisk = students
    .filter((s) => s.attendance_rate < ATTENDANCE_LIMIT)
    .sort((a, b) => a.attendance_rate - b.attendance_rate);
  const recent = (sessions.data ?? [])
    .filter((s: any) => course && String(s.course) === String(course.id) && new Date(s.start_time) <= new Date() && !isLive(s))
    .slice(0, 6)
    .reverse();
  const enrolled = course?.enrolled_students_count ?? students.length;

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([courses.refetch(), sessions.refetch(), ...reports.map((r) => r.refetch())]);
    setRefreshing(false);
  };

  const exportCsv = async () => {
    const rows = [
      ['Matric number', 'Name', 'Sessions attended', 'Attendance %'],
      ...students.map((s) => [s.matric_number, s.full_name, s.sessions_attended, Math.round(s.attendance_rate)]),
    ];
    await Share.share({ title: `${course.code} attendance`, message: rows.map((r) => r.map(cell).join(',')).join('\n') });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Records</Text>
          {students.length > 0 ? (
            <TouchableOpacity style={[styles.export, { borderColor: colors.borderStrong }]} onPress={exportCsv} accessibilityRole="button">
              <Text style={[styles.exportText, { color: colors.text }]}>Export</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {courses.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
        ) : !course ? (
          <EmptyState title="No records yet" message="Records appear once you have a course and have held a session." />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {list.map((c, i) => (
                <FilterChip
                  key={c.id}
                  label={c.code}
                  selected={i === index}
                  onPress={() => {
                    setPicked(String(c.id));
                    setShowAll(false);
                  }}
                />
              ))}
            </ScrollView>

            {!report ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
            ) : (
              <>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.label, { color: colors.textMuted }]}>Average attendance</Text>
                  <Text style={[styles.big, { color: colors.text }]}>
                    {report.total_sessions > 0 ? `${Math.round(report.avg_attendance)}%` : '–'}
                  </Text>
                  {recent.length > 0 ? (
                    <View style={styles.chart}>
                      {recent.map((s: any) => {
                        const rate = enrolled ? Math.min(100, Math.round((s.attendee_count / enrolled) * 100)) : 0;
                        const day = new Date(s.start_time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
                        return (
                          <View key={s.id} style={styles.column} accessible accessibilityLabel={`${day}: ${rate}%`}>
                            <View style={styles.barTrack}>
                              <View style={[styles.bar, { backgroundColor: colors.primary, height: Math.max(4, (rate / 100) * CHART_HEIGHT) }]} />
                            </View>
                            <Text style={[styles.axis, { color: colors.textMuted }]}>{day}</Text>
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <Text style={[styles.label, { color: colors.textMuted }]}>No sessions held yet.</Text>
                  )}
                </View>

                <View style={styles.stats}>
                  {[
                    [report.good_standing_count, `Above ${ATTENDANCE_LIMIT}%`],
                    [report.at_risk_count, `Below ${ATTENDANCE_LIMIT}%`],
                  ].map(([value, label]) => (
                    <View key={label} style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
                      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
                    </View>
                  ))}
                </View>

                {atRisk.length > 0 ? (
                  <View>
                    <View style={styles.header}>
                      <Text style={[styles.section, { color: colors.text }]}>Students at risk</Text>
                      {atRisk.length > 3 ? (
                        <TouchableOpacity style={styles.link} onPress={() => setShowAll((v) => !v)} accessibilityRole="button">
                          <Text style={[styles.exportText, { color: colors.goldInk }]}>{showAll ? 'Show less' : 'See all'}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {(showAll ? atRisk : atRisk.slice(0, 3)).map((s) => (
                      <StudentRow key={s.id} name={s.full_name} matric={s.matric_number} rate={s.attendance_rate} />
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  title: { fontSize: 26, fontFamily: Fonts.lexend.extraBold },
  export: { height: 44, paddingHorizontal: 18, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  exportText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  card: { borderWidth: 1, borderRadius: radius.card, padding: 16, gap: 6 },
  label: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  big: { fontSize: 40, fontFamily: Fonts.lexend.extraBold },
  chart: { flexDirection: 'row', gap: 8, marginTop: 8 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { height: CHART_HEIGHT, justifyContent: 'flex-end', alignSelf: 'stretch', alignItems: 'center' },
  bar: { width: 24, borderRadius: 6 },
  axis: { fontSize: 11, fontFamily: Fonts.lexend.regular },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderWidth: 1, borderRadius: radius.card, padding: 16, alignItems: 'center' },
  statValue: { fontSize: 24, fontFamily: Fonts.lexend.extraBold },
  section: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  link: { minHeight: 44, justifyContent: 'center' },
});
