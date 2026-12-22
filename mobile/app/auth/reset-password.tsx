import { View, Text, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';
import { validation } from '@/utils/validation';

function parseLink(value: string): { uid?: string; token?: string } {
  const uid = value.match(/[?&]uid=([^&\s]+)/)?.[1];
  const token = value.match(/[?&]token=([^&\s]+)/)?.[1];
  return { uid, token };
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { resetPassword } = useAuth();
  const params = useLocalSearchParams<{ uid?: string; token?: string }>();

  const [link, setLink] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const fromLink = parseLink(link);
  const uid = params.uid ? String(params.uid) : fromLink.uid;
  const token = params.token ? String(params.token) : fromLink.token;
  const needsLink = !params.token;

  const rules = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'An uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'A lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'A number', ok: /[0-9]/.test(password) },
  ];

  const submit = async () => {
    if (!token || !uid) {
      setError('Paste the full reset link from your email.');
      return;
    }
    const check = validation.password(password);
    if (!check.valid) {
      setError(check.error ?? 'Choose a stronger password');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setLoading(true);
    const result = await resetPassword(token, password, uid);
    setLoading(false);
    if (!result.success) {
      setError('This link has expired or was already used. Request a new one.');
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <AuthScreen
        showBack={false}
        title="Password updated"
        subtitle="You can now sign in with your new password."
        logo={
          <View style={[styles.icon, { backgroundColor: colors.successBg }]}>
            <Check size={28} color={colors.success} />
          </View>
        }
      >
        <Button title="Sign in" onPress={() => router.replace('/auth/sign-in')} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Choose a new password" subtitle="Use something you have not used on Presently before.">
      {needsLink ? (
        <Input
          label="Reset link from your email"
          value={link}
          onChangeText={(t) => {
            setLink(t);
            setError(null);
          }}
          placeholder="Paste the link"
          autoCapitalize="none"
        />
      ) : null}
      <Input
        label="New password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          setError(null);
        }}
        placeholder="Create a password"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Input
        label="Confirm new password"
        value={confirm}
        onChangeText={(t) => {
          setConfirm(t);
          setError(null);
        }}
        placeholder="Enter it again"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <View style={styles.rules}>
        {rules.map((r) => (
          <Text key={r.label} style={[styles.rule, { color: r.ok ? colors.success : colors.textMuted }]}>
            {r.ok ? '✓' : '•'} {r.label}
          </Text>
        ))}
      </View>
      {error ? (
        <Text style={[styles.error, { color: colors.error }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button title="Update password" onPress={submit} loading={loading} />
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
  rules: {
    gap: 4,
  },
  rule: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
  error: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
});
