import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { useAttendance } from '@/contexts/AttendanceContext';
import { StatusPill } from '@/components/Chip';
import { ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

export default function AttendanceSuccessScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { courses } = useAttendance();
  const params = useLocalSearchParams<{ courseCode?: string; courseName?: string; location?: string; time?: string }>();
  const when = params.time ? new Date(params.time) : new Date();
  const time = isNaN(when.getTime()) ? '' : when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const course = courses.find((c) => c.code === params.courseCode);
  const facts: [string, string | undefined][] = [
    ['Course', [params.courseCode, params.courseName].filter(Boolean).join(' · ')],
    ['Venue', params.location],
    ['Time', time],
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.body}>
        <View style={[styles.badge, { backgroundColor: colors.successBg }]}>
          <Check size={44} color={colors.success} strokeWidth={3} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>You are checked in</Text>
        <StatusPill center label="Location verified" tone="success" />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {facts
            .filter(([, v]) => !!v)
            .map(([k, v], i) => (
              <View key={k} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <Text style={[styles.key, { color: colors.textMuted }]}>{k}</Text>
                <Text style={[styles.value, { color: colors.text }]}>{v}</Text>
              </View>
            ))}
        </View>
        {course ? (
          <View style={[styles.card, styles.meter, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.meterHead}>
              <Text style={[styles.key, { color: colors.textSecondary }]}>{course.code} attendance</Text>
              <Text style={[styles.value, { color: colors.text }]}>{Math.round(course.percentage)}%</Text>
            </View>
            <ProgressBar percent={course.percentage} warn={course.percentage < ATTENDANCE_LIMIT} />
          </View>
        ) : null}
      </View>
      <View style={styles.footer}>
        <Button title="Done" onPress={() => router.replace('/(student)')} />
        <Button title="View attendance" variant="ghost" size="sm" onPress={() => router.replace('/(student)/analytics')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 14 },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontFamily: Fonts.lexend.bold, textAlign: 'center' },
  card: { alignSelf: 'stretch', borderRadius: radius.card, borderWidth: 1, paddingHorizontal: 16, marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 14 },
  meter: { paddingVertical: 16, gap: 12 },
  meterHead: { flexDirection: 'row', justifyContent: 'space-between' },
  key: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  value: { flexShrink: 1, textAlign: 'right', fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
});
