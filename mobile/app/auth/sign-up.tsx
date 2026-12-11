import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Segmented } from '@/components/Chip';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';
import { validation } from '@/utils/validation';

type Role = 'student' | 'lecturer';

export default function SignUpScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { signUp, updateProfileDetails } = useAuth();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const [role, setRole] = useState<Role>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});

  const handleSignUp = async () => {
    const next: typeof errors = {};
    if (!validation.fullName(fullName)) next.name = 'Enter your full name, letters only';
    if (!validation.email(email.trim())) next.email = 'Enter a valid email address';
    const pw = validation.password(password);
    if (!pw.valid) next.password = pw.error;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    const result = await signUp({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      password2: password,
    });

    if (!result.success) {
      setLoading(false);
      setErrors({ form: result.error || 'Could not create your account. Try again.' });
      return;
    }

    await updateProfileDetails({ role });
    setLoading(false);
    router.replace({ pathname: '/auth/verify-email', params: { mode: 'signup' } });
  };

  return (
    <AuthScreen
      fallback="/auth/sign-in"
      title="Create your account"
      subtitle="It takes about a minute."
      footer={
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>Already have an account?</Text>
          <TouchableOpacity style={styles.footerLink} onPress={() => router.replace('/auth/sign-in')} accessibilityRole="link">
            <Text style={[styles.footerLinkText, { color: colors.goldInk }]}>Sign in</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <Segmented
        options={[
          { value: 'student', label: 'Student' },
          { value: 'lecturer', label: 'Lecturer' },
        ]}
        value={role}
        onChange={(v) => setRole(v as Role)}
      />
      <Input
        label="Full name"
        value={fullName}
        onChangeText={(t) => {
          setFullName(t);
          if (errors.name) setErrors({ ...errors, name: undefined });
        }}
        placeholder="As on your school records"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        error={errors.name}
      />
      <Input
        ref={emailRef}
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors({ ...errors, email: undefined });
        }}
        placeholder="you@school.edu.ng"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={errors.email}
      />
      <Input
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (errors.password) setErrors({ ...errors, password: undefined });
        }}
        placeholder="Create a password"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={handleSignUp}
        helper="At least 8 characters, with upper and lower case letters and a number."
        error={errors.password}
      />
      {errors.form ? (
        <View style={[styles.banner, { backgroundColor: colors.errorBg }]} accessibilityRole="alert">
          <Text style={[styles.bannerText, { color: colors.error }]}>{errors.form}</Text>
        </View>
      ) : null}
      <Button title="Create account" onPress={handleSignUp} loading={loading} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.regular,
  },
  footerLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  footerLinkText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.bold,
  },
  banner: {
    padding: 12,
    borderRadius: 12,
  },
  bannerText: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
});
