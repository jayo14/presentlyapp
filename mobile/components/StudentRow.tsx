import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { initialsOf } from '@/components/CheckInList';
import { ATTENDANCE_LIMIT } from '@/components/Meter';
import Fonts from '@/constants/fonts';

export function StudentRow({ name, matric, rate }: { name: string; matric?: string; rate: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={[styles.avatar, { backgroundColor: colors.goldSoft }]}>
        <Text style={[styles.initials, { color: colors.goldInk }]}>{initialsOf(name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        {matric ? <Text style={[styles.matric, { color: colors.textMuted }]}>{matric}</Text> : null}
      </View>
      <Text style={[styles.rate, { color: rate < ATTENDANCE_LIMIT ? colors.error : colors.text }]}>{Math.round(rate)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  matric: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  rate: { fontSize: 16, fontFamily: Fonts.lexend.bold },
});
