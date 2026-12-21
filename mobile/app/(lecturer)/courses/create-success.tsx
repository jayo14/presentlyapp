import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';
import { TAB_BAR_HEIGHT } from '@/constants/layout';

export default function CreateCourseSuccessScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id, code, departments } = useLocalSearchParams<{ id?: string; code?: string; departments?: string }>();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.body}>
        <View style={[styles.badge, { backgroundColor: colors.successBg }]}>
          <Check size={44} color={colors.success} strokeWidth={3} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{code} is ready</Text>
        <Text style={[styles.text, { color: colors.textSecondary }]}>
          Students in {departments || 'the departments you chose'} can now find and register it. Their count will show here.
        </Text>
      </View>
      <View style={styles.footer}>
        <Button
          title="Start a session"
          onPress={() => router.replace({ pathname: '/(lecturer)/start-session' as any, params: { course: String(id) } })}
        />
        <Button title="Back to courses" variant="ghost" size="sm" onPress={() => router.replace('/(lecturer)/courses')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, textAlign: 'center', fontFamily: Fonts.lexend.extraBold },
  text: { fontSize: 15, lineHeight: 22, textAlign: 'center', fontFamily: Fonts.lexend.regular },
  footer: { paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT, gap: 8 },
});
