import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import Fonts from '@/constants/fonts';

export const ATTENDANCE_LIMIT = 75;

export function ProgressBar({ percent, warn = false, showLimit = true }: { percent: number; warn?: boolean; showLimit?: boolean }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: warn ? colors.warning : colors.primary }]} />
      {showLimit ? <View style={[styles.limit, { left: `${ATTENDANCE_LIMIT}%`, backgroundColor: colors.text }]} /> : null}
    </View>
  );
}

export function Ring({ percent, size = 96, stroke = 10 }: { percent: number; size?: number; stroke?: number }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} accessibilityLabel={`${Math.round(pct)} percent`}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceMuted} strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={pct < ATTENDANCE_LIMIT ? colors.warning : colors.primary}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${(c * pct) / 100} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <SvgText
        x={size / 2}
        y={size / 2 + size * 0.07}
        textAnchor="middle"
        fontFamily={Fonts.lexend.bold}
        fontSize={size * 0.23}
        fill={colors.text}
      >
        {`${Math.round(pct)}%`}
      </SvgText>
    </Svg>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: 9999,
    justifyContent: 'center',
  },
  fill: {
    height: 8,
    borderRadius: 9999,
  },
  limit: {
    position: 'absolute',
    top: -3,
    width: 2,
    height: 14,
  },
});
