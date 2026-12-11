import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck, ChevronRight, CalendarDays } from 'lucide-react-native';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { Ring, ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { Segmented, StatusPill } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function AttendanceScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { stats, courses, history, refreshData } = useAttendance();
  const [view, setView] = useState<'overview' | 'history'>('overview');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  }, [refreshData]);

  const atRisk = courses.filter((c) => c.percentage < ATTENDANCE_LIMIT);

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
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {view === 'overview' ? (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', gap: 12 }]}>
              <Ring percent={stats.percentage} size={160} />
              <Text style={[styles.big, { color: colors.text }]}>
                {stats.attended} of {stats.totalSessions} classes attended
              </Text>
              {stats.totalSessions > 0 ? (
                <StatusPill
                  label={stats.percentage >= ATTENDANCE_LIMIT ? 'Above the 75% exam limit' : 'Below the 75% exam limit'}
                  tone={stats.percentage >= ATTENDANCE_LIMIT ? 'success' : 'warning'}
                />
              ) : null}
            </View>

            <TouchableOpacity
              style={[styles.link, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push('/(student)/exam-clearance')}
              accessibilityRole="button"
            >
              <ShieldCheck size={22} color={colors.goldInk} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkTitle, { color: colors.text }]}>Exam clearance</Text>
                <Text style={[styles.linkSub, { color: colors.textMuted }]}>
                  {atRisk.length > 0 ? `${atRisk.length} course${atRisk.length > 1 ? 's' : ''} at risk` : 'See your clearance per course'}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.link, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push('/(student)/timetable')}
              accessibilityRole="button"
            >
              <CalendarDays size={22} color={colors.goldInk} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkTitle, { color: colors.text }]}>Timetable</Text>
                <Text style={[styles.linkSub, { color: colors.textMuted }]}>Your weekly classes</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>

            <Text style={[styles.section, { color: colors.text }]}>By course</Text>
            {courses.length === 0 ? (
              <EmptyState title="No courses yet" message="Register courses to see your attendance." />
            ) : (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 18 }]}>
                {courses.map((c) => {
                  const low = c.percentage < ATTENDANCE_LIMIT;
                  return (
                    <View key={c.id} style={{ gap: 8 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.code, { color: colors.text }]}>{c.code}</Text>
                        <Text style={[styles.pct, { color: low ? colors.warning : colors.success }]}>{Math.round(c.percentage)}%</Text>
                      </View>
                      <ProgressBar percent={c.percentage} warn={low} />
                      <Text style={[styles.meta, { color: colors.textMuted }]}>
                        {c.attendedSessions} of {c.totalSessions} classes
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        ) : history.length === 0 ? (
          <EmptyState title="No check-ins yet" message="Your attendance history will show up here after your first check-in." />
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, paddingVertical: 4 }]}>
            {history.map((r, i) => {
              const present = String(r.status).toLowerCase() === 'present';
              const d = new Date(r.timestamp);
              return (
                <View key={r.id} style={[styles.historyRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.code, { color: colors.text }]}>{r.courseCode}</Text>
                    <Text style={[styles.meta, { color: colors.textMuted }]}>
                      {d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })},{' '}
                      {d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                    </Text>
                  </View>
                  <StatusPill label={present ? 'Present' : String(r.status)} tone={present ? 'success' : 'warning'} />
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16, gap: 16 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16 },
  big: { fontSize: 16, fontFamily: Fonts.lexend.semiBold },
  link: { borderRadius: radius.card, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 },
  linkTitle: { fontSize: 16, fontFamily: Fonts.lexend.bold },
  linkSub: { fontSize: 13, fontFamily: Fonts.lexend.regular, marginTop: 2 },
  section: { fontSize: 18, fontFamily: Fonts.lexend.bold, marginTop: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  code: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  pct: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  meta: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8 },
});
