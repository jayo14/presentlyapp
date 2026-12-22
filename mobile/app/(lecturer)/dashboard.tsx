import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Play, Flag, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { useTimetable } from '@/hooks/useTimetable';
import { useCheckIns, useCourseReports, useLecturerCourses, useLecturerSessions } from '@/hooks/useLecturer';
import { CheckInList } from '@/components/CheckInList';
import { StatusPill } from '@/components/Chip';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';
import { classesOn, clockOf, nextClass, WEEKDAYS } from '@/utils/schedule';
import { isLive, timeOf } from '@/utils/sessions';

const clockLabel = (clock: string) => timeOf(`2000-01-01T${clock}:00`);
const dayName = (day: string) => day.charAt(0) + day.slice(1).toLowerCase();

export default function LecturerHome() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile } = useAuth();
  const courses = useLecturerCourses();
  const sessions = useLecturerSessions(15000);
  const timetable = useTimetable();
  const [refreshing, setRefreshing] = useState(false);

  const now = new Date();
  const courseList: any[] = courses.data ?? [];
  const sessionList: any[] = sessions.data ?? [];
  const live = sessionList.find((s) => isLive(s, now));
  const checkIns = useCheckIns(live ? String(live.id) : undefined, 10000);
  const enrolledOf = (courseId: any) =>
    courseList.find((c) => String(c.id) === String(courseId))?.enrolled_students_count ?? 0;

  const mine = new Set(courseList.map((c) => String(c.id)));
  const entries = (timetable.data ?? []).filter((e) => mine.has(e.courseId));
  const today = classesOn(entries, now);
  const upcoming = nextClass(entries, now);

  const reports = useCourseReports(courseList);
  const atRisk = courseList
    .map((c, i) => ({ course: c, count: reports[i]?.data?.at_risk_count ?? 0 }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)[0];

  const doneToday = (courseId: string) =>
    sessionList.find(
      (s) =>
        String(s.course) === courseId &&
        new Date(s.start_time).toDateString() === now.toDateString() &&
        new Date(s.start_time) <= now &&
        !isLive(s, now)
    );

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([courses.refetch(), sessions.refetch(), timetable.refetch()]);
    setRefreshing(false);
  };

  const start = (course?: string) =>
    router.push({ pathname: '/(lecturer)/start-session' as any, params: course ? { course } : {} });

  const rows = today.map((e) => {
    const done = doneToday(e.courseId);
    const enrolled = enrolledOf(e.courseId);
    let label = 'Later';
    let tone: 'success' | 'warning' | 'neutral' = 'neutral';
    if (done) {
      label = enrolled ? `Done · ${Math.round((done.attendee_count / enrolled) * 100)}%` : 'Done';
      tone = 'success';
    } else if (live && String(live.course) === e.courseId) {
      label = 'Live';
      tone = 'success';
    } else if (upcoming && upcoming.daysAway === 0 && upcoming.entry.id === e.id) {
      label = 'Next';
      tone = 'warning';
    } else if (e.end < clockOf(now)) {
      label = 'Not held';
    }
    return { ...e, label, tone };
  });

  const nextEnrolled = upcoming ? enrolledOf(upcoming.entry.courseId) : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.date, { color: colors.textMuted }]}>
              {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {user?.fullName ? `Hi, ${user.fullName}` : 'Welcome'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.round, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(lecturer)/notifications')}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Bell size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.round, { backgroundColor: colors.goldSoft, borderColor: colors.border }]}
            onPress={() => router.push('/(lecturer)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Text style={[styles.initials, { color: colors.goldInk }]}>{profile?.initials}</Text>
          </TouchableOpacity>
        </View>

        {live ? (
          <View style={[styles.hero, { backgroundColor: colors.hero }]}>
            <View style={styles.heroTop}>
              <View style={styles.liveChip}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Live now</Text>
              </View>
              <Text style={[styles.heroLine, { color: colors.heroMuted }]}>Ends {timeOf(live.end_time)}</Text>
            </View>
            <Text style={[styles.heroCode, { color: colors.primary }]}>
              {[live.course_code, live.venue_name].filter(Boolean).join(' · ')}
            </Text>
            <Text style={[styles.heroCount, { color: colors.heroText }]}>{live.attendee_count}</Text>
            <Text style={[styles.heroLine, { color: colors.heroMuted }]}>of {enrolledOf(live.course)} checked in</Text>
            <View style={{ marginTop: 16 }}>
              <Button title="Open session" onPress={() => router.push(`/(lecturer)/session/${live.id}`)} />
            </View>
          </View>
        ) : (
          <View style={[styles.hero, { backgroundColor: colors.hero }]}>
            <Text style={[styles.heroLine, { color: colors.heroMuted }]}>
              {upcoming
                ? `Next class · ${upcoming.daysAway === 0 ? '' : upcoming.daysAway === 1 ? 'Tomorrow, ' : `${dayName(WEEKDAYS[(now.getDay() + upcoming.daysAway) % 7])}, `}${clockLabel(upcoming.entry.start)} to ${clockLabel(upcoming.entry.end)}`
                : 'No class scheduled'}
            </Text>
            <Text style={[styles.heroCode, { color: colors.primary }]}>{upcoming?.entry.code ?? 'Start anytime'}</Text>
            {upcoming ? (
              <>
                <Text style={[styles.heroTitle, { color: colors.heroText }]}>{upcoming.entry.title}</Text>
                <Text style={[styles.heroLine, { color: colors.heroMuted }]}>
                  {[upcoming.entry.venue, `${nextEnrolled} registered`].filter(Boolean).join(' · ')}
                </Text>
              </>
            ) : null}
            <View style={{ marginTop: 16 }}>
              <Button
                title="Start session"
                icon={<Play size={18} color={colors.onPrimary} />}
                onPress={() => start(upcoming?.entry.courseId)}
              />
            </View>
          </View>
        )}

        {live ? (
          <View style={{ gap: 8 }}>
            <Text style={[styles.section, { color: colors.text }]}>Latest check-ins</Text>
            <CheckInList rows={(checkIns.data ?? []).slice(0, 4)} />
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={styles.sectionRow}>
              <Text style={[styles.section, { color: colors.text }]}>Today</Text>
              <TouchableOpacity style={styles.link} onPress={() => router.push('/(lecturer)/sessions')} accessibilityRole="button">
                <Text style={[styles.linkText, { color: colors.goldInk }]}>All sessions</Text>
              </TouchableOpacity>
            </View>
            {rows.length === 0 ? (
              <Text style={[styles.empty, { color: colors.textMuted }]}>Nothing on your timetable today.</Text>
            ) : (
              <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {rows.map((r, i) => (
                  <View key={r.id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                    <Text style={[styles.rowTime, { color: colors.textSecondary }]}>{r.start}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowCode, { color: colors.text }]}>{r.code}</Text>
                      <Text style={[styles.rowSub, { color: colors.textMuted }]} numberOfLines={1}>
                        {[r.title, r.venue].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <StatusPill center label={r.label} tone={r.tone} />
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {atRisk ? (
          <TouchableOpacity
            style={[styles.risk, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(lecturer)/analytics')}
            accessibilityRole="button"
          >
            <View style={[styles.riskIcon, { backgroundColor: colors.errorBg }]}>
              <Flag size={20} color={colors.error} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowCode, { color: colors.text }]}>
                {atRisk.count} {atRisk.count === 1 ? 'student' : 'students'} below 75%
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>{atRisk.course.code} · at risk for the exam</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12 },
  date: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  name: { fontSize: 24, fontFamily: Fonts.lexend.bold },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  hero: { borderRadius: radius.hero, padding: 20 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#26221A', borderRadius: radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80' },
  liveText: { fontSize: 12, color: '#FBF9F4', fontFamily: Fonts.lexend.semiBold },
  heroCode: { marginTop: 12, fontSize: 28, fontFamily: Fonts.lexend.extraBold },
  heroCount: { marginTop: 8, fontSize: 56, lineHeight: 62, fontFamily: Fonts.lexend.extraBold },
  heroTitle: { fontSize: 18, fontFamily: Fonts.lexend.semiBold },
  heroLine: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  empty: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  list: { borderWidth: 1, borderRadius: radius.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16 },
  rowTime: { width: 44, fontSize: 14, fontFamily: Fonts.lexend.medium },
  rowCode: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  rowSub: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  risk: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: radius.card, padding: 16 },
  riskIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
