import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { StatusPill } from '@/components/Chip';
import Fonts from '@/constants/fonts';
import { isLive, timeOf } from '@/utils/sessions';

export function SessionRow({ session, enrolled }: { session: any; enrolled: number }) {
  const router = useRouter();
  const { colors } = useTheme();
  const start = new Date(session.start_time);
  const count = session.attendee_count ?? 0;
  const live = isLive(session);
  const scheduled = session.is_active && start > new Date();
  const date = start.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const detail = [
    date,
    session.venue_name,
    scheduled ? timeOf(session.start_time) : enrolled ? `${count} of ${enrolled}` : `${count} present`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={() => router.push(`/(lecturer)/session/${session.id}`)}
      accessibilityRole="button"
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.code, { color: colors.text }]}>{session.course_code}</Text>
        <Text style={[styles.detail, { color: colors.textMuted }]}>{detail}</Text>
      </View>
      {live ? (
        <StatusPill center label="Live" tone="success" />
      ) : scheduled ? (
        <StatusPill center label="Scheduled" tone="neutral" />
      ) : (
        <Text style={[styles.rate, { color: colors.text }]}>{enrolled ? `${Math.round((count / enrolled) * 100)}%` : count}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
  code: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  detail: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  rate: { fontSize: 16, fontFamily: Fonts.lexend.bold },
});
