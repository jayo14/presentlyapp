import { View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet, ActivityIndicator } from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, Plus } from 'lucide-react-native';
import { api } from '@/services/api';
import { useTheme } from '@/hooks/useTheme';
import { ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { EmptyState } from '@/components/EmptyState';
import { StatusPill } from '@/components/Chip';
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
        <Text style={[styles.title, { color: colors.text }]}>My courses</Text>
        {courses.length > 0 ? (
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {totalUnits ? `This semester · ${totalUnits} units` : `${courses.length} registered`}
          </Text>
        ) : null}
        <Button
          title="Register courses"
          size="sm"
          icon={<Plus size={20} color={colors.onPrimary} />}
          onPress={() => router.push('/(student)/courses/register')}
          style={styles.register}
        />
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
          ListFooterComponent={
            courses.length > 0 ? (
              <Text style={[styles.note, { color: colors.textMuted }]}>
                The black mark is the {ATTENDANCE_LIMIT}% limit for exam clearance.
              </Text>
            ) : null
          }
          renderItem={({ item }) => {
            const pct = Number(item.attendance_percentage ?? item.percentage ?? 0);
            const held = Number(item.total_sessions ?? 0);
            const low = held > 0 && pct < ATTENDANCE_LIMIT;
            const units = Number(item.credit_units) || 0;
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => router.push(`/(student)/courses/${item.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`${item.code}, ${Math.round(pct)} percent attendance`}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.code, { color: colors.goldInk }]}>
                      {units ? `${item.code} · ${units} units` : item.code}
                    </Text>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                      {item.title || item.name}
                    </Text>
                  </View>
                  {held > 0 ? <StatusPill label={low ? 'At risk' : 'Cleared'} tone={low ? 'warning' : 'success'} /> : null}
                </View>
                {held > 0 ? (
                  <View style={styles.meter}>
                    <View style={{ flex: 1 }}>
                      <ProgressBar percent={pct} warn={low} />
                    </View>
                    <Text style={[styles.pct, { color: low ? colors.warning : colors.text }]}>{Math.round(pct)}%</Text>
                  </View>
                ) : (
                  <Text style={[styles.meta, { color: colors.textMuted }]}>No classes held yet</Text>
                )}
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
  header: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 20 },
  title: { fontSize: 24, fontFamily: Fonts.lexend.bold },
  sub: { fontSize: 14, fontFamily: Fonts.lexend.regular, marginTop: 2 },
  register: { marginTop: 16, height: 52 },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  code: { fontSize: 13, fontFamily: Fonts.lexend.semiBold },
  name: { fontSize: 16, fontFamily: Fonts.lexend.semiBold, marginTop: 2 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pct: { width: 40, textAlign: 'right', fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  meta: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  note: { marginTop: 2, fontSize: 13, fontFamily: Fonts.lexend.regular },
});
