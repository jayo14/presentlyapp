import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, MapPin, Clock } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

export default function AttendanceSuccessScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ courseCode?: string; courseName?: string; location?: string; time?: string }>();
  const when = params.time ? new Date(params.time) : new Date();
  const time = isNaN(when.getTime()) ? '' : when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.body}>
        <View style={[styles.badge, { backgroundColor: colors.success }]}>
          <Check size={44} color="#FFFFFF" strokeWidth={3} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>You are marked present</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {params.courseCode ? <Text style={[styles.code, { color: colors.goldInk }]}>{params.courseCode}</Text> : null}
          {params.courseName ? <Text style={[styles.name, { color: colors.text }]}>{params.courseName}</Text> : null}
          <View style={styles.rows}>
            {params.location ? (
              <View style={styles.row}>
                <MapPin size={16} color={colors.textMuted} />
                <Text style={[styles.rowText, { color: colors.textSecondary }]}>{params.location}</Text>
              </View>
            ) : null}
            {time ? (
              <View style={styles.row}>
                <Clock size={16} color={colors.textMuted} />
                <Text style={[styles.rowText, { color: colors.textSecondary }]}>{time}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <View style={styles.footer}>
        <Button title="Done" onPress={() => router.replace('/(student)')} />
        <Button title="View my attendance" variant="ghost" size="sm" onPress={() => router.replace('/(student)/analytics')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 20 },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold, textAlign: 'center' },
  card: { alignSelf: 'stretch', borderRadius: radius.card, borderWidth: 1, padding: 20, gap: 4 },
  code: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  rows: { gap: 8, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowText: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
});
