import { View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet, ActivityIndicator } from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, Plus, ChevronRight } from 'lucide-react-native';
import { api } from '@/services/api';
import { useTheme } from '@/hooks/useTheme';
import { ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function MyCoursesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const data: any = await api.courses.getMyCourses();
      setCourses(data.courses || data.results || (Array.isArray(data) ? data : []));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const totalUnits = courses.reduce((n, c) => n + (Number(c.credit_units) || 0), 0);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>My courses</Text>
          {courses.length > 0 ? (
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {courses.length} registered{totalUnits ? `, ${totalUnits} units` : ''}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          style={[styles.add, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/(student)/courses/register')}
          accessibilityRole="button"
          accessibilityLabel="Register courses"
        >
          <Plus size={22} color={colors.onPrimary} strokeWidth={2.5} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 12, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            failed ? (
              <EmptyState
                title="Could not load your courses"
                message="Check your connection and pull down to try again."
                action={<Button title="Try again" size="sm" onPress={load} />}
              />
            ) : (
              <EmptyState
                icon={<BookOpen size={26} color={colors.textMuted} />}
                title="No courses yet"
                message="Register your courses to check in to their classes."
                action={<Button title="Register courses" size="sm" onPress={() => router.push('/(student)/courses/register')} />}
              />
            )
          }
          renderItem={({ item }) => {
            const pct = Number(item.attendance_percentage ?? item.percentage ?? 0);
            const low = pct < ATTENDANCE_LIMIT;
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => router.push(`/(student)/courses/${item.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`${item.code}, ${Math.round(pct)} percent attendance`}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.code, { color: colors.goldInk }]}>{item.code}</Text>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                      {item.title || item.name}
                    </Text>
                  </View>
                  <Text style={[styles.pct, { color: low ? colors.warning : colors.success }]}>{Math.round(pct)}%</Text>
                  <ChevronRight size={18} color={colors.textMuted} />
                </View>
                <ProgressBar percent={pct} warn={low} />
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  {item.sessions_attended ?? 0} of {item.total_sessions ?? 0} classes
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16, gap: 12 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold },
  sub: { fontSize: 14, fontFamily: Fonts.lexend.regular, marginTop: 2 },
  add: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  code: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 16, fontFamily: Fonts.lexend.semiBold, marginTop: 2 },
  pct: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  meta: { fontSize: 13, fontFamily: Fonts.lexend.regular },
});
