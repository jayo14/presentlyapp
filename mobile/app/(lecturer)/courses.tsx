import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useCurrentPlan } from '@/hooks/useApi';
import { useCourseReports, useLecturerCourses } from '@/hooks/useLecturer';
import { ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function LecturerCoursesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const courses = useLecturerCourses();
  const list: any[] = courses.data ?? [];
  const reports = useCourseReports(list);
  const [refreshing, setRefreshing] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const { data: currentPlan } = useCurrentPlan();
  const canCreate = !currentPlan || currentPlan.course_limit === null || list.length < currentPlan.course_limit;

  const create = () => (canCreate ? router.push('/(lecturer)/create-course') : setLimitOpen(true));

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([courses.refetch(), ...reports.map((r) => r.refetch())]);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Courses</Text>
          <TouchableOpacity style={[styles.new, { backgroundColor: colors.text }]} onPress={create} accessibilityRole="button" accessibilityLabel="New course">
            <Plus size={18} color={colors.background} />
            <Text style={[styles.newText, { color: colors.background }]}>New</Text>
          </TouchableOpacity>
        </View>
        {list.length > 0 ? (
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {list.length} {list.length === 1 ? 'course' : 'courses'}
          </Text>
        ) : null}

        {courses.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
        ) : courses.isError ? (
          <EmptyState title="Could not load your courses" message="Pull down to try again." />
        ) : list.length === 0 ? (
          <EmptyState
            title="No courses yet"
            message="Create a course so students can register it."
            action={<Button title="Create course" onPress={create} fullWidth={false} />}
          />
        ) : (
          list.map((c, i) => {
            const report = reports[i]?.data;
            const rate = report && report.total_sessions > 0 ? Math.round(report.avg_attendance) : null;
            const low = rate !== null && rate < ATTENDANCE_LIMIT;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => router.push(`/(lecturer)/courses/${c.id}` as any)}
                accessibilityRole="button"
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.code, { color: colors.goldInk }]}>{c.code}</Text>
                    <Text style={[styles.name, { color: colors.text }]}>{c.title || c.name}</Text>
                    <Text style={[styles.sub, { color: colors.textMuted }]}>{c.enrolled_students_count ?? 0} registered</Text>
                  </View>
                  <Text style={[styles.rate, { color: low ? colors.error : colors.success }]}>{rate === null ? '' : `${rate}%`}</Text>
                </View>
                <ProgressBar percent={rate ?? 0} warn={low} />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <Sheet visible={limitOpen} title="Course limit reached" onClose={() => setLimitOpen(false)}>
        <Text style={[styles.sheetText, { color: colors.textSecondary }]}>
          Your plan allows {currentPlan?.course_limit ?? 1} course. Upgrade to create more.
        </Text>
        <Button
          title="See plans"
          onPress={() => {
            setLimitOpen(false);
            router.push('/pricing');
          }}
        />
        <Button title="Not now" variant="ghost" size="sm" onPress={() => setLimitOpen(false)} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  title: { fontSize: 26, fontFamily: Fonts.lexend.extraBold },
  new: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 16, borderRadius: radius.pill },
  newText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  sub: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  card: { borderWidth: 1, borderRadius: radius.card, padding: 16, gap: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  code: { fontSize: 13, fontFamily: Fonts.lexend.semiBold },
  name: { marginTop: 2, fontSize: 17, fontFamily: Fonts.lexend.bold },
  rate: { fontSize: 20, fontFamily: Fonts.lexend.extraBold },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
