import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTimetable } from '@/hooks/useTimetable';
import { useTheme } from '@/hooks/useTheme';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StatusPill } from '@/components/Chip';
import { classStatuses, classesOn, dayKey } from '@/utils/schedule';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

function weekDays(today: Date, includeSaturday: boolean) {
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return Array.from({ length: includeSaturday ? 6 : 5 }, (_, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return date;
  });
}

export default function TimetableScreen() {
  const { colors } = useTheme();
  const { history, getActiveSession } = useAttendance();
  const timetable = useTimetable();
  const now = new Date();
  const entries = timetable.data ?? [];
  const days = weekDays(now, now.getDay() === 6 || entries.some((e) => e.day === 'SATURDAY'));
  const [picked, setPicked] = useState<string | null>(null);
  const selected = days.find((d) => dayKey(d) === picked) ?? days.find((d) => d.toDateString() === now.toDateString()) ?? days[0];
  const classes = classesOn(entries, selected);
  const live = getActiveSession();
  const isToday = selected.toDateString() === now.toDateString();
  const statuses = isToday ? classStatuses(classes, now, live ? [live.courseCode] : [], history) : [];
  const fullDate = selected.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <ScreenHeader title="Timetable" fallback="/(student)" />
        <View style={styles.strip}>
          {days.map((date) => {
            const on = date === selected;
            const color = on ? colors.onPrimary : colors.text;
            return (
              <TouchableOpacity
                key={date.toISOString()}
                onPress={() => setPicked(dayKey(date))}
                style={[styles.day, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border }]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
              >
                <Text style={[styles.dayName, { color }]}>{date.toLocaleDateString(undefined, { weekday: 'short' })}</Text>
                <Text style={[styles.dayNumber, { color }]}>{date.getDate()}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[styles.date, { color: colors.textMuted }]}>{fullDate}</Text>
        {timetable.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
        ) : timetable.isError ? (
          <EmptyState title="Could not load your timetable" message="Check your connection and try again." />
        ) : classes.length === 0 ? (
          <EmptyState title="No classes on this day" />
        ) : (
          classes.map((c, i) => (
            <View key={c.id} style={styles.row}>
              <View style={styles.times}>
                <Text style={[styles.start, { color: colors.textSecondary }]}>{c.start}</Text>
                <Text style={[styles.end, { color: colors.textMuted }]}>{c.end}</Text>
              </View>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.code, { color: colors.goldInk }]}>{c.code}</Text>
                  <Text style={[styles.title, { color: colors.text }]}>{c.title}</Text>
                  <Text style={[styles.venue, { color: colors.textMuted }]}>{c.venue || 'Venue to be announced'}</Text>
                </View>
                {statuses[i] ? <StatusPill center label={statuses[i]!} tone={statuses[i] === 'Next' ? 'neutral' : 'success'} /> : null}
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
  header: { paddingHorizontal: 24 },
  strip: { flexDirection: 'row', gap: 8, marginTop: 12 },
  day: { flex: 1, height: 64, borderRadius: radius.card, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayName: { fontSize: 12, fontFamily: Fonts.lexend.regular },
  dayNumber: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  body: { paddingHorizontal: 24, paddingBottom: 32, gap: 12, flexGrow: 1 },
  date: { marginTop: 20, fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  row: { flexDirection: 'row', gap: 14 },
  times: { width: 48 },
  start: { fontSize: 13, fontFamily: Fonts.lexend.medium },
  end: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  card: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderWidth: 1, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: 16 },
  code: { fontSize: 13, fontFamily: Fonts.lexend.semiBold },
  title: { marginTop: 2, fontSize: 16, fontFamily: Fonts.lexend.semiBold },
  venue: { marginTop: 4, fontSize: 13, fontFamily: Fonts.lexend.regular },
});
