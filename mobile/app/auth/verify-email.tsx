import { View, Text, TextInput, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';
import { maskEmail } from '@/utils/schedule';

const LENGTH = 6;
const RESEND_SECONDS = 30;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { verifyEmail, resendOTP, signOut, user } = useAuth();
  const inputRef = useRef<TextInput>(null);

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const submitting = useRef(false);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  const submit = async (value: string) => {
    if (submitting.current || value.length < LENGTH) return;
    submitting.current = true;
    setLoading(true);
    setError(null);
    const result = await verifyEmail(value);
    setLoading(false);
    submitting.current = false;

    if (!result.success) {
      setError(result.error || 'That code is not right. Check it and try again.');
      setCode('');
      inputRef.current?.focus();
      return;
    }
    router.replace('/onboarding/school-info');
  };

  const onChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    if (error) setError(null);
    if (digits.length === LENGTH) submit(digits);
  };

  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    onChange(text);
  };

  const resend = async () => {
    if (timer > 0) return;
    setNotice(null);
    const result = await resendOTP();
    if (result.success) {
      setTimer(RESEND_SECONDS);
      setNotice('A new code is on its way.');
    } else {
      setError(result.error || 'Could not resend the code. Try again shortly.');
    }
  };

  const changeEmail = async () => {
    await signOut();
    router.replace('/auth/sign-up');
  };

  return (
    <AuthScreen
      showBack={false}
      title="Enter the 6-digit code"
      subtitle={`We sent it to ${user?.email ? maskEmail(user.email) : 'your email'}. It arrives within a minute.`}
      footer={
        <TouchableOpacity style={styles.link} onPress={changeEmail} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.textSecondary }]}>Wrong email? Change it. Nothing in your inbox? Check spam.</Text>
        </TouchableOpacity>
      }
    >
      <Pressable onPress={() => inputRef.current?.focus()} accessibilityLabel="Enter the 6-digit code">
        <View style={styles.boxes}>
          {Array.from({ length: LENGTH }).map((_, i) => {
            const active = i === Math.min(code.length, LENGTH - 1);
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  {
                    backgroundColor: colors.surface,
                    borderColor: error ? colors.error : active ? colors.primary : colors.border,
                    borderWidth: active || error ? 2 : 1,
                  },
                ]}
              >
                <Text style={[styles.digit, { color: colors.text }]}>{code[i] ?? ''}</Text>
              </View>
            );
          })}
        </View>
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={onChange}
          keyboardType="number-pad"
          maxLength={LENGTH}
          autoFocus
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          style={styles.hiddenInput}
          caretHidden
        />
      </Pressable>
      {error ? (
        <Text style={[styles.message, { color: colors.error }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {notice ? <Text style={[styles.message, { color: colors.success }]}>{notice}</Text> : null}
      <Button title="Verify" onPress={() => submit(code)} loading={loading} disabled={code.length < LENGTH} />
      <View style={styles.row}>
        <TouchableOpacity style={styles.link} onPress={paste} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.goldInk }]}>Paste code</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.link} onPress={resend} disabled={timer > 0} accessibilityRole="button">
          <Text style={[styles.linkText, { color: timer > 0 ? colors.textMuted : colors.goldInk }]}>
            {timer > 0 ? `Resend in ${timer}s` : 'Resend code'}
          </Text>
        </TouchableOpacity>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  box: {
    flex: 1,
    height: 60,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: {
    fontSize: 26,
    fontFamily: Fonts.lexend.bold,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 1,
    width: 1,
  },
  message: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.bold,
    textAlign: 'center',
  },
});
