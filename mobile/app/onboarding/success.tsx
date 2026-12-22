import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';

export default function OnboardingSuccessScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const role = user?.role ?? 'student';
  const isStudent = role === 'student';

  const goHome = () => router.replace(role === 'admin' ? '/(admin)' : role === 'lecturer' ? '/(lecturer)' : '/(student)');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Check size={44} color={colors.onPrimary} strokeWidth={3} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>You are all set</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          {isStudent
            ? "Add this semester's courses next, then you can start marking attendance."
            : 'Your profile is ready. You can start sessions from your dashboard.'}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {(
            [
              ['School', user?.school],
              ['Faculty', user?.college],
              ['Department', user?.department],
              [isStudent ? 'Matric number' : 'Staff ID', isStudent ? user?.matricNumber : user?.staffId],
            ] as const
          )
            .filter(([, value]) => !!value)
            .map(([key, value]) => (
              <View key={key} style={styles.row}>
                <Text style={[styles.key, { color: colors.textMuted }]}>{key}</Text>
                <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
              </View>
            ))}
        </View>
      </View>
      <View style={styles.footer}>
        {isStudent ? (
          <>
            <Button title="Register courses" onPress={() => router.replace('/(student)/courses/register')} />
            <Button title="Go to dashboard" variant="ghost" size="sm" onPress={goHome} />
          </>
        ) : (
          <Button title="Go to dashboard" onPress={goHome} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.5,
    fontFamily: Fonts.lexend.extraBold,
    marginTop: 8,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    fontFamily: Fonts.lexend.regular,
  },
  card: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  key: {
    fontSize: 14,
    fontFamily: Fonts.lexend.regular,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 14,
    fontFamily: Fonts.lexend.semiBold,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 8,
  },
});
