import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin } from 'lucide-react-native';
import { api } from '@/services/api';
import { useTheme } from '@/hooks/useTheme';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetableScreen() {
  const { colors } = useTheme();
  const todayIndex = (new Date().getDay() + 6) % 7;
  const [day, setDay] = useState(DAYS[Math.min(todayIndex, DAYS.length - 1)]);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data: any = await api.timetables.list();
        setRows(Array.isArray(data) ? data : data.results || []);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const classes = rows.filter((t) => t.day === day).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title="" fallback="/(student)/analytics" />
      <Text style={[styles.title, { color: colors.text }]}>Timetable</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip} style={{ flexGrow: 0 }}>
        {DAYS.map((d) => {
          const on = d === day;
          return (
            <TouchableOpacity
              key={d}
              onPress={() => setDay(d)}
              style={[styles.chip, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border }]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, { color: on ? colors.onPrimary : colors.text }]}>{d.slice(0, 3)}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32, gap: 12, flexGrow: 1 }}>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
        ) : failed ? (
          <EmptyState title="Could not load your timetable" message="Check your connection and try again." />
        ) : classes.length === 0 ? (
          <EmptyState title={`No classes on ${day}`} />
        ) : (
          classes.map((c, i) => (
            <View key={c.id ?? i} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.time, { color: colors.goldInk }]}>
                {String(c.start_time).slice(0, 5)} to {String(c.end_time).slice(0, 5)}
              </Text>
              <Text style={[styles.code, { color: colors.text }]}>{c.course_code}</Text>
              <Text style={[styles.name, { color: colors.textSecondary }]}>{c.course_name}</Text>
              <View style={styles.venue}>
                <MapPin size={14} color={colors.textMuted} />
                <Text style={[styles.name, { color: colors.textMuted }]}>{c.venue_name || 'Venue to be announced'}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold, paddingHorizontal: 24 },
  strip: { paddingHorizontal: 24, paddingVertical: 16, gap: 8 },
  chip: { minWidth: 56, height: 44, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  chipText: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16, gap: 2 },
  time: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  code: { fontSize: 18, fontFamily: Fonts.lexend.bold, marginTop: 4 },
  name: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  venue: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
});
