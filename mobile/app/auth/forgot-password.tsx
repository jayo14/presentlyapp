import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';
import { validation } from '@/utils/validation';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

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
  };

  if (sent) {
    return (
      <AuthScreen
        title="Check your email"
        subtitle={`If an account exists for ${email.trim()}, we have sent a link to reset your password.`}
        fallback="/auth/sign-in"
        logo={
          <View style={[styles.icon, { backgroundColor: colors.goldSoft }]}>
            <Mail size={26} color={colors.goldInk} />
          </View>
        }
      >
        <Button title="Back to sign in" onPress={() => router.replace('/auth/sign-in')} />
        <TouchableOpacity style={styles.link} onPress={() => setSent(false)} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.goldInk }]}>Use a different email</Text>
        </TouchableOpacity>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Forgot your password?" subtitle="Enter your email and we will send you a link to set a new one.">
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
