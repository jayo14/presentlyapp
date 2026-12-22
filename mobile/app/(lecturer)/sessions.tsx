import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useLecturerCourses, useLecturerSessions } from '@/hooks/useLecturer';
import { FilterChip } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SessionRow } from '@/components/SessionRow';
import { EmptyState } from '@/components/EmptyState';
import Fonts from '@/constants/fonts';
import { TAB_BAR_HEIGHT } from '@/constants/layout';

export default function SessionsScreen() {
  const { colors } = useTheme();
  const courses = useLecturerCourses();
  const sessions = useLecturerSessions();
  const [courseId, setCourseId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const list: any[] = courses.data ?? [];
  const rows = (sessions.data ?? []).filter((s: any) => !courseId || String(s.course) === courseId);
  const enrolledOf = (id: any) => list.find((c) => String(c.id) === String(id))?.enrolled_students_count ?? 0;

  const refresh = async () => {
    setRefreshing(true);
    await sessions.refetch();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.pad}>
        <ScreenHeader title="Sessions" fallback="/(lecturer)" />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <FilterChip label="All courses" selected={!courseId} onPress={() => setCourseId(null)} />
          {list.map((c) => (
            <FilterChip key={c.id} label={c.code} selected={courseId === String(c.id)} onPress={() => setCourseId(String(c.id))} />
          ))}
        </ScrollView>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {sessions.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
        ) : sessions.isError ? (
          <EmptyState title="Could not load sessions" message="Pull down to try again." />
        ) : rows.length === 0 ? (
          <Text style={[styles.empty, { color: colors.textMuted }]}>No sessions yet.</Text>
        ) : (
          rows.map((s: any) => <SessionRow key={s.id} session={s} enrolled={enrolledOf(s.course)} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { paddingHorizontal: 24 },
  chips: { paddingHorizontal: 24, paddingVertical: 8, gap: 8 },
  empty: { paddingVertical: 32, textAlign: 'center', fontSize: 15, fontFamily: Fonts.lexend.regular },
});
