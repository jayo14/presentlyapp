import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight } from 'lucide-react-native';
import { api } from '@/services/api';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { Ring, ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { Segmented, StatusPill, FilterChip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { toRows } from '@/utils/schedule';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

const dayLabel = (date: Date) =>
  date.toDateString() === new Date().toDateString()
    ? 'Today'
    : date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export default function AttendanceScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { stats, courses, weekly, refreshData } = useAttendance();
  const [view, setView] = useState<'overview' | 'history'>('overview');
  const [course, setCourse] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const records = useQuery({
    queryKey: ['attendances', 'mine'],
    queryFn: async () => toRows(await api.attendances.list()),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshData(), records.refetch()]);
    setRefreshing(false);
  }, [refreshData, records.refetch]);

  const held = courses.filter((c) => c.totalSessions > 0);
  const cleared = held.filter((c) => c.percentage >= ATTENDANCE_LIMIT).length;

  const groups: { label: string; rows: any[] }[] = [];
  (records.data ?? [])
    .filter((r) => !course || r.course_code === course)
    .forEach((r) => {
      const label = dayLabel(new Date(r.checked_in_at));
      const group = groups.find((g) => g.label === label);
      if (group) group.rows.push(r);
      else groups.push({ label, rows: [r] });
    });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Attendance</Text>
        <Segmented
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'history', label: 'History' },
          ]}
          value={view}
          onChange={setView}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {view === 'overview' ? (
          <>
            <View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ring percent={stats.percentage} size={96} />
              <View style={{ flex: 1, gap: 8 }}>
                <Text style={[styles.summaryTitle, { color: colors.text }]}>Overall attendance</Text>
                {held.length > 0 ? (
                  <StatusPill
                    label={`${cleared} of ${held.length} courses cleared`}
                    tone={cleared === held.length ? 'success' : 'warning'}
                  />
                ) : (
                  <Text style={[styles.meta, { color: colors.textMuted }]}>No classes held yet</Text>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.link, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push('/(student)/exam-clearance')}
              accessibilityRole="button"
            >
              <Text style={[styles.linkText, { color: colors.text }]}>Exam clearance</Text>
              <ChevronRight size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            {courses.length === 0 ? (
              <EmptyState title="No courses yet" message="Register courses to see your attendance." />
            ) : (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {courses.map((c, i) => {
                  const low = c.totalSessions > 0 && c.percentage < ATTENDANCE_LIMIT;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.course, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
                      onPress={() => router.push(`/(student)/courses/${c.id}`)}
                      accessibilityRole="button"
                    >
                      <View style={styles.rowBetween}>
                        <Text style={[styles.courseName, { color: colors.text }]} numberOfLines={1}>
                          {c.code} · {c.name}
                        </Text>
                        <Text style={[styles.pct, { color: low ? colors.warning : colors.text }]}>{Math.round(c.percentage)}%</Text>
                      </View>
                      <ProgressBar percent={c.percentage} warn={low} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {weekly.some((w) => w.attendance > 0) ? (
              <View style={[styles.card, styles.weeks, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.weeksTitle, { color: colors.text }]}>Last {weekly.length} weeks</Text>
                <View style={styles.bars}>
                  {weekly.map((w, i) => (
                    <View key={w.week} style={styles.barColumn} accessibilityLabel={`${w.week}, ${w.attendance} percent`}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: Math.max(4, (w.attendance / 100) * 64),
                            backgroundColor: i === weekly.length - 1 ? colors.primary : colors.border,
                          },
                        ]}
                      />
                      <Text style={[styles.barLabel, { color: colors.textMuted }]}>{w.week.replace('Week', 'Wk')}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={styles.chipRow}>
              <FilterChip label="All courses" selected={!course} onPress={() => setCourse(null)} />
              {courses.map((c) => (
                <FilterChip key={c.id} label={c.code} selected={course === c.code} onPress={() => setCourse(c.code)} />
              ))}
            </ScrollView>
            {records.isError ? (
              <EmptyState title="Could not load your history" message="Pull down to try again." />
            ) : groups.length === 0 ? (
              records.isLoading ? null : (
                <EmptyState title="No check-ins yet" message="Your attendance history shows up here after your first check-in." />
              )
            ) : (
              groups.map((g) => (
                <View key={g.label} style={{ gap: 8 }}>
                  <Text style={[styles.group, { color: colors.textMuted }]}>{g.label}</Text>
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {g.rows.map((r, i) => {
                      const manual = r.verification_metadata?.source === 'manual';
                      const present = r.status === 'PRESENT';
                      return (
                        <View key={r.id} style={[styles.record, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.recordName, { color: colors.text }]} numberOfLines={1}>
                              {r.course_code} · {r.course_name}
                            </Text>
                            <Text style={[styles.meta, { color: colors.textMuted }]}>
                              {new Date(r.checked_in_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                              {manual ? ' · Manual check-in' : ''}
                            </Text>
                          </View>
                          <StatusPill
                            label={present ? 'Attended' : r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                            tone={present ? 'success' : 'warning'}
                          />
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16, gap: 12 },
  title: { fontSize: 24, fontFamily: Fonts.lexend.bold },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 18, borderWidth: 1, borderRadius: radius.card, padding: 18 },
  summaryTitle: { fontSize: 16, fontFamily: Fonts.lexend.semiBold },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingHorizontal: 16, borderWidth: 1, borderRadius: radius.card },
  linkText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  card: { borderWidth: 1, borderRadius: radius.card },
  course: { paddingVertical: 14, paddingHorizontal: 16, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  courseName: { flex: 1, fontSize: 14, fontFamily: Fonts.lexend.medium },
  pct: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  weeks: { padding: 16, gap: 12 },
  weeksTitle: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, height: 84 },
  barColumn: { flex: 1, alignItems: 'center', gap: 6 },
  bar: { alignSelf: 'stretch', borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  barLabel: { fontSize: 12, fontFamily: Fonts.lexend.regular },
  chips: { flexGrow: 0, marginHorizontal: -24 },
  chipRow: { paddingHorizontal: 24, gap: 8 },
  group: { marginTop: 6, fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16 },
  recordName: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  meta: { marginTop: 2, fontSize: 13, fontFamily: Fonts.lexend.regular },
});
