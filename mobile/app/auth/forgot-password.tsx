import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';
import { validation } from '@/utils/validation';
import { maskEmail } from '@/utils/schedule';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  const send = async () => {
    if (!validation.email(email.trim())) {
      setError('Enter the email you signed up with');
      return;
    }
    setLoading(true);
    const result = await forgotPassword(email.trim().toLowerCase());
    setLoading(false);
    if (!result.success) {
      setError(result.error || 'Could not send the link. Try again.');
      return;
    }
    setSent(true);
    setTimer(42);
  };

  if (sent) {
    return (
      <AuthScreen
        title="Check your email"
        subtitle={`If an account exists for ${maskEmail(email.trim())}, we sent a reset link. Open it on this phone to choose a new password.`}
        fallback="/auth/sign-in"
        logo={
          <View style={[styles.icon, { backgroundColor: colors.goldSoft }]}>
            <Mail size={26} color={colors.goldInk} />
          </View>
        }
      >
        <Button title="Open email app" onPress={() => Linking.openURL('mailto:').catch(() => {})} />
        <Button
          title={timer > 0 ? `Resend link in 0:${String(timer).padStart(2, '0')}` : 'Resend link'}
          variant="secondary"
          onPress={send}
          loading={loading}
          disabled={timer > 0}
        />
        <TouchableOpacity style={styles.link} onPress={() => router.replace('/auth/sign-in')} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.goldInk }]}>Back to sign in</Text>
        </TouchableOpacity>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Reset your password" subtitle="Enter the email on your account and we will send you a reset link.">
      <Input
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (error) setError(null);
        }}
        placeholder="you@school.edu.ng"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="go"
        onSubmitEditing={send}
        error={error ?? undefined}
      />
      <Button title="Send reset link" onPress={send} loading={loading} />
      <TouchableOpacity style={styles.link} onPress={() => router.replace('/auth/sign-in')} accessibilityRole="button">
        <Text style={[styles.linkText, { color: colors.goldInk }]}>Back to sign in</Text>
      </TouchableOpacity>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  link: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.bold,
  },
});
