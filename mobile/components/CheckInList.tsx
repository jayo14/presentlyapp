import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { StatusPill } from '@/components/Chip';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';
import { timeOf } from '@/utils/sessions';

export const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

export function CheckInList({ rows }: { rows: any[] }) {
  const { colors } = useTheme();
  if (rows.length === 0) {
    return <Text style={[styles.empty, { color: colors.textMuted }]}>No one has checked in yet.</Text>;
  }
  return (
    <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {rows.map((r, i) => {
        const name = r.student_name || r.student_name_manual || r.matric_number || 'Student';
        const manual = r.verification_metadata?.source === 'manual';
        return (
          <View key={r.id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <View style={[styles.avatar, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.initials, { color: colors.goldInk }]}>{initialsOf(name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{name}</Text>
              <Text style={[styles.time, { color: colors.textMuted }]}>{timeOf(r.checked_in_at)}</Text>
            </View>
            {manual ? <StatusPill center label="Manual" tone="warning" /> : null}
            {r.status && r.status !== 'PRESENT' && !manual ? (
              <StatusPill center label={r.status.charAt(0) + r.status.slice(1).toLowerCase()} tone="warning" />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 1, borderRadius: radius.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  time: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  empty: { fontSize: 14, fontFamily: Fonts.lexend.regular, paddingVertical: 12 },
});
