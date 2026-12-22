import { View, Text, StyleSheet, ScrollView, Linking } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useCurrentPlan, useCheckout } from '@/hooks/useApi';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StatusPill } from '@/components/Chip';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

const PLANS = [
  { name: 'Free', price: '₦0', period: 'forever', note: null, pro: false, features: ['1 course', 'Unlimited students and sessions', 'Basic attendance records'] },
  {
    name: 'Lecturer Pro',
    price: '₦3,000',
    period: 'per month',
    note: 'or ₦30,000 a year, 2 months free',
    pro: true,
    features: ['Unlimited courses', 'Advanced analytics', 'CSV and PDF export', 'No Presently branding', 'Priority support'],
  },
];

export default function PricingScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: currentPlan } = useCurrentPlan();
  const checkout = useCheckout();
  const [error, setError] = useState<string | null>(null);
  const isPro = currentPlan?.plan?.code === 'lecturer_pro_monthly';

  const upgrade = async () => {
    setError(null);
    try {
      const result = await checkout.mutateAsync('lecturer_pro_monthly');
      await WebBrowser.openAuthSessionAsync(result.authorization_url);
    } catch {
      setError('Could not start checkout. Try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <ScreenHeader title="Plans" fallback="/(lecturer)/profile" />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }]}>
        {PLANS.map((plan) => {
          const current = plan.pro === isPro;
          return (
            <View key={plan.name} style={[styles.card, { backgroundColor: colors.surface, borderColor: plan.pro ? colors.primary : colors.border, borderWidth: plan.pro ? 2 : 1 }]}>
              <View style={styles.row}>
                <Text style={[styles.name, { color: colors.text }]}>{plan.name}</Text>
                {current ? <StatusPill center label="Your plan" tone="success" /> : plan.pro ? <StatusPill center label="Most popular" tone="warning" /> : null}
              </View>
              <Text style={[styles.price, { color: colors.text }]}>
                {plan.price} <Text style={[styles.period, { color: colors.textMuted }]}>{plan.period}</Text>
              </Text>
              {plan.note ? <Text style={[styles.period, { color: colors.textMuted }]}>{plan.note}</Text> : null}
              <View style={styles.features}>
                {plan.features.map((f) => (
                  <View key={f} style={styles.feature}>
                    <Check size={18} color={colors.success} />
                    <Text style={[styles.featureText, { color: colors.textSecondary }]}>{f}</Text>
                  </View>
                ))}
              </View>
              {plan.pro && !current ? <Button title="Upgrade to Pro" onPress={upgrade} loading={checkout.isPending} /> : null}
              {plan.pro && current ? (
                <Button title="Manage plan" variant="secondary" onPress={() => Linking.openURL('mailto:support@getpresently.com.ng?subject=Manage%20my%20plan')} />
              ) : null}
            </View>
          );
        })}
        {error ? <Text style={[styles.period, { color: colors.error }]} accessibilityRole="alert">{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24 },
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 12 },
  card: { borderRadius: radius.hero, padding: 20, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  price: { fontSize: 36, fontFamily: Fonts.lexend.extraBold },
  period: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  features: { gap: 10, marginVertical: 10 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { flex: 1, fontSize: 14, fontFamily: Fonts.lexend.regular },
});
