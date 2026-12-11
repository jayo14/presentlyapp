import { View, Text, Image, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';
import { validation } from '@/utils/validation';

export default function SignInScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { signIn } = useAuth();
  const passwordRef = useRef<TextInput>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  const handleSignIn = async () => {
    const next: typeof errors = {};
    if (!validation.email(email.trim())) next.email = 'Enter the email you signed up with';
    if (!password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    const result = await signIn(email.trim().toLowerCase(), password);
    setLoading(false);

    if (!result.success) {
      setErrors({ form: result.error || 'Email or password is incorrect' });
      return;
    }

    if (result.requiresVerification || !result.user?.emailVerified) {
      router.replace('/auth/verify-email');
      return;
    }
    if (!result.user?.onboardingCompleted) {
      router.replace('/onboarding/school-info');
      return;
    }
    const role = result.user?.role ?? 'student';
    router.replace(role === 'admin' ? '/(admin)' : role === 'lecturer' ? '/(lecturer)' : '/(student)');
  };

  return (
    <AuthScreen
      showBack={false}
      title="Welcome back"
      subtitle="Sign in to check in and track your courses."
      logo={<Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />}
      footer={
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>New to Presently?</Text>
          <TouchableOpacity style={styles.footerLink} onPress={() => router.push('/auth/sign-up')} accessibilityRole="link">
            <Text style={[styles.footerLinkText, { color: colors.goldInk }]}>Create account</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <Input
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email || errors.form) setErrors({});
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
          if (errors.password || errors.form) setErrors({});
        }}
        placeholder="Enter your password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSignIn}
        error={errors.password}
      />
      <TouchableOpacity style={styles.forgot} onPress={() => router.push('/auth/forgot-password')} accessibilityRole="link">
        <Text style={[styles.footerLinkText, { color: colors.goldInk }]}>Forgot password?</Text>
      </TouchableOpacity>
      {errors.form ? (
        <View style={[styles.banner, { backgroundColor: colors.errorBg }]} accessibilityRole="alert">
          <Text style={[styles.bannerText, { color: colors.error }]}>{errors.form}</Text>
        </View>
      ) : null}
      <Button title="Sign in" onPress={handleSignIn} loading={loading} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 40,
    height: 44,
  },
  forgot: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: -8,
    marginBottom: -8,
  },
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
