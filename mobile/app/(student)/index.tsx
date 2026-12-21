import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Clock, CalendarDays, ShieldCheck, History, ChevronRight } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useUnreadNotificationsCount } from '@/hooks/useNotifications';
import { useTimetable } from '@/hooks/useTimetable';
import { useTheme } from '@/hooks/useTheme';
import { Ring, ATTENDANCE_LIMIT } from '@/components/Meter';
import { StatusPill } from '@/components/Chip';
import { classStatuses, classesOn, nextClass, WEEKDAYS } from '@/utils/schedule';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

const clockLabel = (clock: string) => {
  const [h, m] = clock.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

const dayName = (key: string) => key.charAt(0) + key.slice(1).toLowerCase();

export default function StudentHome() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile } = useAuth();
  const { stats, courses, history, getActiveSession, refreshData } = useAttendance();
  const unread = useUnreadNotificationsCount();
  const timetable = useTimetable();
  const [refreshing, setRefreshing] = useState(false);

  const now = new Date();
  const live = getActiveSession();
  const unreadCount = Number((unread.data as any)?.count ?? (unread.data as any)?.unread_count ?? 0);
  const firstName = (user?.fullName || '').split(' ')[0];
  const atRisk = courses.filter((c) => c.percentage < ATTENDANCE_LIMIT);
  const entries = timetable.data ?? [];
  const today = classesOn(entries, now);
  const statuses = classStatuses(today, now, live ? [live.courseCode] : [], history);
  const upcoming = nextClass(entries, now);
  const lecturer = live ? live.lecturerName || courses.find((c) => c.code === live.courseCode)?.lecturerName : '';

  const upcomingLabel = upcoming
    ? `Next: ${upcoming.entry.code} at ${clockLabel(upcoming.entry.start)}${
        upcoming.daysAway === 0
          ? ''
          : upcoming.daysAway === 1
            ? ' tomorrow'
            : ` on ${dayName(WEEKDAYS[(now.getDay() + upcoming.daysAway) % 7])}`
      }${upcoming.entry.venue ? `, ${upcoming.entry.venue}` : ''}`
    : 'Your classes show up here when a lecturer opens attendance.';

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshData(), timetable.refetch()]);
    setRefreshing(false);
  }, [refreshData, timetable.refetch]);

  const checkIn = (tab: 'code' | 'qr') => router.push({ pathname: '/(student)/mark-attendance', params: { tab } });

  const tiles = [
    { label: 'Timetable', Icon: CalendarDays, to: '/(student)/timetable' },
    { label: 'Exam clearance', Icon: ShieldCheck, to: '/(student)/exam-clearance' },
    { label: 'History', Icon: History, to: '/(student)/analytics' },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.date, { color: colors.textMuted }]}>
              {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {firstName ? `Hi, ${firstName}` : 'Welcome'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.round, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(student)/notifications')}
            accessibilityRole="button"
            accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          >
            <Bell size={22} color={colors.text} />
            {unreadCount > 0 ? <View style={[styles.badge, { backgroundColor: colors.error, borderColor: colors.surface }]} /> : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.round, { backgroundColor: colors.goldSoft, borderColor: colors.border }]}
            onPress={() => router.push('/(student)/profile')}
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
              <Text style={[styles.heroMeta, { color: colors.heroMuted }]}>Ends {timeLabel(live.endTime)}</Text>
            </View>
            <Text style={[styles.heroCode, { color: colors.primary }]}>{live.courseCode}</Text>
            <Text style={[styles.heroTitle, { color: colors.heroText }]} numberOfLines={2}>
              {live.courseName}
            </Text>
            <Text style={[styles.heroLine, { color: colors.heroMuted, marginTop: 4 }]} numberOfLines={1}>
              {[live.venueName, `Started ${timeLabel(live.startTime)}`].filter(Boolean).join(' · ')}
            </Text>
            {lecturer ? <Text style={[styles.heroLine, { color: colors.heroMuted }]}>Lecturer: {lecturer}</Text> : null}
            <View style={styles.heroActions}>
              <TouchableOpacity
                style={[styles.heroButton, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                onPress={() => checkIn('code')}
                accessibilityRole="button"
              >
                <Text style={[styles.heroButtonText, { color: colors.onPrimary }]}>Enter code</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.heroButton, { borderColor: '#6B6657' }]}
                onPress={() => checkIn('qr')}
                accessibilityRole="button"
              >
                <Text style={[styles.heroButtonText, { color: colors.heroText }]}>Scan QR</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.idle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.idleTop}>
                <View style={[styles.idleIcon, { backgroundColor: colors.surfaceMuted }]}>
                  <Clock size={24} color={colors.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.idleTitle, { color: colors.text }]}>No class in session</Text>
                  <Text style={[styles.idleBody, { color: colors.textSecondary }]}>{upcomingLabel}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.idleButton, { borderColor: colors.borderStrong }]}
                onPress={() => checkIn('code')}
                accessibilityRole="button"
              >
                <Text style={[styles.idleButtonText, { color: colors.text }]}>Have a code? Check in</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.tiles}>
              {tiles.map(({ label, Icon, to }) => (
                <TouchableOpacity
                  key={label}
                  style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => router.push(to as any)}
                  accessibilityRole="button"
                >
                  <Icon size={24} color={colors.text} />
                  <Text style={[styles.tileText, { color: colors.text }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <View style={styles.sectionHead}>
          <Text style={[styles.section, { color: colors.text }]}>Today</Text>
          <TouchableOpacity style={styles.link} onPress={() => router.push('/(student)/timetable')} accessibilityRole="button">
            <Text style={[styles.linkText, { color: colors.goldInk }]}>Timetable</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {today.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              {timetable.isError ? 'Could not load your timetable. Pull down to try again.' : 'No classes on your timetable today.'}
            </Text>
          ) : (
            today.map((c, i) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.classRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
                onPress={() => router.push(`/(student)/courses/${c.courseId}`)}
                accessibilityRole="button"
              >
                <Text style={[styles.classTime, { color: colors.text }]}>{c.start}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.classCode, { color: colors.text }]}>{c.code}</Text>
                  <Text style={[styles.classTitle, { color: colors.textMuted }]} numberOfLines={1}>
                    {c.title}
                  </Text>
                </View>
                {statuses[i] ? <StatusPill center label={statuses[i]!} tone={statuses[i] === 'Next' ? 'neutral' : 'success'} /> : null}
              </TouchableOpacity>
            ))
          )}
        </View>

        {live && courses.length > 0 ? (
          <TouchableOpacity
            style={[styles.overall, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(student)/analytics')}
            accessibilityRole="button"
          >
            <Ring percent={stats.percentage} size={64} stroke={8} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.overallTitle, { color: colors.text }]}>Overall attendance</Text>
              <Text style={[styles.classTitle, { color: atRisk.length > 0 ? colors.warning : colors.success }]}>
                {atRisk.length > 0
                  ? `${atRisk.length} course${atRisk.length > 1 ? 's' : ''} below the ${ATTENDANCE_LIMIT}% limit`
                  : `Every course is above the ${ATTENDANCE_LIMIT}% limit`}
              </Text>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, gap: 10 },
  date: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  name: { fontSize: 20, fontFamily: Fonts.lexend.bold },
  initials: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 9, right: 10, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  hero: { marginTop: 16, borderRadius: radius.hero, padding: 20 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#26221A', paddingVertical: 5, paddingHorizontal: 12, borderRadius: radius.pill },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80' },
  liveText: { fontSize: 12, color: '#DCFCE7', fontFamily: Fonts.lexend.medium },
  heroMeta: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  heroCode: { marginTop: 14, fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  heroTitle: { marginTop: 2, fontSize: 22, fontFamily: Fonts.lexend.bold },
  heroLine: { marginTop: 2, fontSize: 14, fontFamily: Fonts.lexend.regular },
  heroActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  heroButton: { flex: 1, height: 48, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroButtonText: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  idle: { marginTop: 16, borderRadius: radius.hero, borderWidth: 1, padding: 20 },
  idleTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  idleIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  idleTitle: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  idleBody: { marginTop: 2, fontSize: 14, fontFamily: Fonts.lexend.regular },
  idleButton: { marginTop: 16, height: 48, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  idleButtonText: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 16 },
  tile: { flex: 1, minHeight: 84, borderWidth: 1, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8 },
  tileText: { fontSize: 13, textAlign: 'center', fontFamily: Fonts.lexend.medium },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 },
  section: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  link: { minHeight: 44, justifyContent: 'center', marginVertical: -8 },
  linkText: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  list: { marginTop: 4, borderWidth: 1, borderRadius: radius.card },
  empty: { padding: 16, fontSize: 14, fontFamily: Fonts.lexend.regular },
  classRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16 },
  classTime: { width: 42, fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  classCode: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  classTitle: { marginTop: 1, fontSize: 13, fontFamily: Fonts.lexend.regular },
  overall: { marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderRadius: radius.card, padding: 16 },
  overallTitle: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
});
