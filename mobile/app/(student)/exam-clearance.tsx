import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/services/api';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { CircleCheck, CircleAlert } from 'lucide-react-native';
import { ATTENDANCE_LIMIT } from '@/components/Meter';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { toRows } from '@/utils/schedule';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

export default function ExamClearanceScreen() {
  const { colors } = useTheme();
  const { courses, isLoading } = useAttendance();
  const [records, setRecords] = useState<any[]>([]);

  useEffect(() => {
    api.examClearance
      .list()
      .then((data: any) => setRecords(data?.clearances ?? toRows(data)))
      .catch(() => setRecords([]));
  }, []);

  const rows = courses
    .map((course) => {
      const record = records.find((r) => r.course_code === course.code);
      const held = record?.total_sessions ?? course.totalSessions;
      const pct = Math.round(record?.attendance_percentage ?? course.percentage);
      const limit = Math.round(record?.minimum_attendance_required || ATTENDANCE_LIMIT);
      return { course, held, pct, limit, cleared: record?.is_cleared || (held > 0 && pct >= limit) };
    })
    .filter((r) => r.held > 0);
  const cleared = rows.filter((r) => r.cleared).length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <ScreenHeader title="Exam clearance" fallback="/(student)" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
        ) : rows.length === 0 ? (
          <EmptyState title="Nothing to show yet" message="Clearance appears once your registered courses have held classes." />
        ) : (
          <>
            <View style={[styles.summary, { backgroundColor: colors.hero }]}>
              <Text style={[styles.summaryLabel, { color: colors.heroMuted }]}>This semester</Text>
              <Text style={[styles.summaryTitle, { color: colors.heroText }]}>
                {cleared} of {rows.length} course{rows.length > 1 ? 's' : ''} cleared
              </Text>
              <View style={styles.bars}>
                {rows.map((r, i) => (
                  <View key={r.course.id} style={[styles.bar, { backgroundColor: i < cleared ? colors.primary : '#363223' }]} />
                ))}
              </View>
              <Text style={[styles.summaryNote, { color: colors.heroMuted }]}>
                The limit is {ATTENDANCE_LIMIT}% attendance in each course.
              </Text>
            </View>
            <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {rows.map((r, i) => {
                const gap = r.pct - r.limit;
                const Icon = r.cleared ? CircleCheck : CircleAlert;
                return (
                  <View key={r.course.id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                    <Icon size={26} color={r.cleared ? colors.success : colors.warning} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.code, { color: colors.text }]}>
                        {r.course.code} · {r.course.name}
                      </Text>
                      <Text style={[styles.gap, { color: r.cleared ? colors.success : colors.warning }]}>
                        {gap === 0 ? 'Exactly at the limit' : `${Math.abs(gap)} points ${gap > 0 ? 'above' : 'below'} the limit`}
                      </Text>
                    </View>
                    <Text style={[styles.pct, { color: colors.text }]}>{r.pct}%</Text>
                  </View>
                );
              })}
            </View>
            <Text style={[styles.note, { color: colors.textMuted }]}>
              Clearance is worked out from your verified check-ins. If a check-in is missing, ask your lecturer for a manual
              check-in.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24 },
  summary: { marginTop: 12, borderRadius: radius.hero, padding: 20 },
  summaryLabel: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  summaryTitle: { marginTop: 4, fontSize: 26, fontFamily: Fonts.lexend.bold },
  bars: { flexDirection: 'row', gap: 6, marginTop: 14 },
  bar: { flex: 1, height: 8, borderRadius: radius.pill },
  summaryNote: { marginTop: 12, fontSize: 13, fontFamily: Fonts.lexend.regular },
  list: { marginTop: 16, borderWidth: 1, borderRadius: radius.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  code: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  gap: { marginTop: 3, fontSize: 13, fontFamily: Fonts.lexend.regular },
  pct: { fontSize: 16, fontFamily: Fonts.lexend.bold },
  note: { marginTop: 14, fontSize: 13, lineHeight: 20, fontFamily: Fonts.lexend.regular },
});
