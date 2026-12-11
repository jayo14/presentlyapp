import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Keyboard, QrCode, CalendarDays, ChevronRight, MapPin } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useUnreadNotificationsCount } from '@/hooks/useNotifications';
import { useTheme } from '@/hooks/useTheme';
import { Ring, ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { EmptyState } from '@/components/EmptyState';
import { StatusPill } from '@/components/Chip';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function StudentHome() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile } = useAuth();
  const { stats, courses, history, getActiveSession, refreshData, isLoading } = useAttendance();
  const unread = useUnreadNotificationsCount();
  const [refreshing, setRefreshing] = useState(false);

  const live = getActiveSession();
  const unreadCount = Number((unread.data as any)?.count ?? (unread.data as any)?.unread_count ?? 0);
  const firstName = (profile?.displayName || user?.fullName || '').split(' ')[0];
  const recent = history.slice(0, 4);
  const atRisk = courses.filter((c) => c.percentage < ATTENDANCE_LIMIT);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  }, [refreshData]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.hello, { color: colors.textMuted }]}>{greeting()}</Text>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {firstName || 'Welcome'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.bell, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(student)/notifications')}
            accessibilityRole="button"
            accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          >
            <Bell size={20} color={colors.text} />
            {unreadCount > 0 ? <View style={[styles.badge, { backgroundColor: colors.error }]} /> : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.bell, { backgroundColor: colors.goldSoft, borderColor: colors.border }]}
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
              <View style={[styles.liveDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.heroLabel, { color: colors.heroMuted }]}>Class in session</Text>
            </View>
            <Text style={[styles.heroCode, { color: colors.primary }]}>{live.courseCode}</Text>
            <Text style={[styles.heroTitle, { color: colors.heroText }]} numberOfLines={2}>
              {live.courseName}
            </Text>
            <View style={styles.venueRow}>
              <MapPin size={14} color={colors.heroMuted} />
              <Text style={[styles.venue, { color: colors.heroMuted }]} numberOfLines={1}>
                {live.venueName}
              </Text>
            </View>
            <View style={styles.heroActions}>
              <TouchableOpacity
                style={[styles.primaryAction, { backgroundColor: colors.primary }]}
                onPress={() => router.push({ pathname: '/(student)/mark-attendance', params: { tab: 'code' } })}
                accessibilityRole="button"
              >
                <Keyboard size={20} color={colors.onPrimary} />
                <Text style={[styles.actionText, { color: colors.onPrimary }]}>Enter code</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryAction, { borderColor: colors.heroMuted }]}
                onPress={() => router.push({ pathname: '/(student)/mark-attendance', params: { tab: 'qr' } })}
                accessibilityRole="button"
              >
                <QrCode size={20} color={colors.heroText} />
                <Text style={[styles.actionText, { color: colors.heroText }]}>Scan QR</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[styles.idle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.idleTitle, { color: colors.text }]}>No class in session</Text>
            <Text style={[styles.idleBody, { color: colors.textSecondary }]}>
              When your lecturer opens attendance, it shows up here. Have a code already?
            </Text>
            <TouchableOpacity
              style={[styles.idleButton, { borderColor: colors.borderStrong }]}
              onPress={() => router.push({ pathname: '/(student)/mark-attendance', params: { tab: 'code' } })}
              accessibilityRole="button"
            >
              <Keyboard size={18} color={colors.text} />
              <Text style={[styles.idleButtonText, { color: colors.text }]}>Enter code</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.summaryRow}>
            <Ring percent={stats.percentage} size={84} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Overall attendance</Text>
              <Text style={[styles.muted, { color: colors.textSecondary }]}>
                {stats.attended} of {stats.totalSessions} classes attended
              </Text>
              {atRisk.length > 0 ? (
                <StatusPill label={`${atRisk.length} below ${ATTENDANCE_LIMIT}%`} tone="warning" />
              ) : stats.totalSessions > 0 ? (
                <StatusPill label="On track" tone="success" />
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.sectionHead}>
          <Text style={[styles.section, { color: colors.text }]}>My courses</Text>
          <TouchableOpacity style={styles.seeAll} onPress={() => router.push('/(student)/courses')} accessibilityRole="button">
            <Text style={[styles.seeAllText, { color: colors.goldInk }]}>See all</Text>
          </TouchableOpacity>
        </View>
        {courses.length === 0 && !isLoading ? (
          <EmptyState
            icon={<CalendarDays size={24} color={colors.textMuted} />}
            title="No courses yet"
            message="Register your courses to start checking in."
            action={
              <TouchableOpacity onPress={() => router.push('/(student)/courses/register')} style={styles.seeAll} accessibilityRole="button">
                <Text style={[styles.seeAllText, { color: colors.goldInk }]}>Register courses</Text>
              </TouchableOpacity>
            }
          />
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 16 }]}>
            {courses.slice(0, 4).map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => router.push(`/(student)/courses/${c.id}`)}
                style={{ gap: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`${c.code}, ${Math.round(c.percentage)} percent`}
              >
                <View style={styles.courseRow}>
                  <Text style={[styles.courseCode, { color: colors.text }]}>{c.code}</Text>
                  <Text style={[styles.coursePct, { color: c.percentage < ATTENDANCE_LIMIT ? colors.warning : colors.success }]}>
                    {Math.round(c.percentage)}%
                  </Text>
                </View>
                <ProgressBar percent={c.percentage} warn={c.percentage < ATTENDANCE_LIMIT} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {recent.length > 0 ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.section, { color: colors.text }]}>Recent check-ins</Text>
              <TouchableOpacity style={styles.seeAll} onPress={() => router.push('/(student)/analytics')} accessibilityRole="button">
                <Text style={[styles.seeAllText, { color: colors.goldInk }]}>History</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, paddingVertical: 4 }]}>
              {recent.map((r, i) => (
                <View key={r.id} style={[styles.recentRow, i > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.courseCode, { color: colors.text }]}>{r.courseCode}</Text>
                    <Text style={[styles.muted, { color: colors.textMuted }]}>
                      {new Date(r.timestamp).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                    </Text>
                  </View>
                  <StatusPill label={String(r.status).toLowerCase() === 'present' ? 'Present' : String(r.status)} tone={String(r.status).toLowerCase() === 'present' ? 'success' : 'warning'} />
                  <ChevronRight size={18} color={colors.textMuted} />
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, paddingBottom: 20, gap: 12 },
  hello: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  name: { fontSize: 26, letterSpacing: -0.4, fontFamily: Fonts.lexend.extraBold },
  initials: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  bell: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5 },
  hero: { borderRadius: radius.hero, padding: 24, gap: 6 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  heroLabel: { fontSize: 13, fontFamily: Fonts.lexend.medium },
  heroCode: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  heroTitle: { fontSize: 22, lineHeight: 28, fontFamily: Fonts.lexend.bold },
  venueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  venue: { fontSize: 13, fontFamily: Fonts.lexend.regular, flex: 1 },
  heroActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  primaryAction: { flex: 1, height: 52, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryAction: { flex: 1, height: 52, borderRadius: radius.pill, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionText: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  idle: { borderRadius: radius.hero, borderWidth: 1, padding: 24, gap: 8 },
  idleTitle: { fontSize: 20, fontFamily: Fonts.lexend.bold },
  idleBody: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular },
  idleButton: { marginTop: 8, height: 48, borderRadius: radius.pill, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  idleButtonText: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16, marginTop: 16 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  cardTitle: { fontSize: 17, fontFamily: Fonts.lexend.bold },
  muted: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28 },
  section: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  seeAll: { minHeight: 44, justifyContent: 'center' },
  seeAllText: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  courseRow: { flexDirection: 'row', justifyContent: 'space-between' },
  courseCode: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  coursePct: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
});
