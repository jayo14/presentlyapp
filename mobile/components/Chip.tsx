import { Text, StyleSheet, View, TouchableOpacity } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

type Tone = 'success' | 'warning' | 'error' | 'neutral';

export function StatusPill({ label, tone = 'neutral', center = false }: { label: string; tone?: Tone; center?: boolean }) {
  const { colors } = useTheme();
  const map = {
    success: { bg: colors.successBg, fg: colors.success },
    warning: { bg: colors.warningBg, fg: colors.warning },
    error: { bg: colors.errorBg, fg: colors.error },
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: map.bg }, center && { alignSelf: 'center' }]}>
      <Text style={[styles.pillText, { color: map.fg }]}>{label}</Text>
    </View>
  );
}

export function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.borderStrong,
        },
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.chipText, { color: selected ? colors.onPrimary : colors.text, fontFamily: selected ? Fonts.lexend.semiBold : Fonts.lexend.medium }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <TouchableOpacity
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.segmentItem, { backgroundColor: on ? colors.primary : 'transparent' }]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.segmentText, { color: on ? colors.onPrimary : colors.textSecondary, fontFamily: on ? Fonts.lexend.bold : Fonts.lexend.medium }]}>
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontSize: 12,
    fontFamily: Fonts.lexend.medium,
  },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 14,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  segmentItem: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 15,
  },
});
