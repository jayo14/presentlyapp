import { View, Text, Image, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { storage } from '@/utils/storage';
import Fonts from '@/constants/fonts';

const MIN_SPLASH_MS = 900;
const INK = '#1B1811';

export default function SplashScreen() {
  const router = useRouter();
  const { isLoading, isAuthenticated, user } = useAuth();
  const [minElapsed, setMinElapsed] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: false }).start();
    const timer = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, [fade]);

  useEffect(() => {
    if (isLoading || !minElapsed) return;
    let cancelled = false;

    const route = async () => {
      const hasOnboarded = await storage.hasCompletedOnboarding();
      if (cancelled) return;

      if (user && !isAuthenticated) {
        router.replace('/auth/verify-email');
      } else if (user && isAuthenticated) {
        if (!user.onboardingCompleted) {
          router.replace('/onboarding/school-info');
        } else if (user.role === 'admin') {
          router.replace('/(admin)');
        } else if (user.role === 'lecturer') {
          router.replace('/(lecturer)');
        } else {
          router.replace('/(student)');
        }
      } else if (hasOnboarded) {
        router.replace('/auth/sign-in');
      } else {
        router.replace('/onboarding');
      }
    };

    route();
    return () => {
      cancelled = true;
    };
  }, [isLoading, minElapsed, isAuthenticated, user, router]);

  return (
    <View style={styles.container}>
      <View style={[styles.ring, styles.ringOuter]} />
      <View style={[styles.ring, styles.ringInner]} />
      <Animated.View style={[styles.center, { opacity: fade }]}>
        <Image source={require('../assets/logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Presently logo" />
        <Text style={styles.title}>Presently</Text>
        <Text style={styles.tagline}>Verified attendance. Real presence.</Text>
      </Animated.View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: fade.interpolate({ inputRange: [0, 1], outputRange: [0, 72] }) }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderRadius: 999,
  },
  ringOuter: {
    width: 440,
    height: 440,
    borderColor: '#302C22',
  },
  ringInner: {
    width: 300,
    height: 300,
    borderColor: '#363223',
  },
  track: {
    position: 'absolute',
    bottom: 64,
    width: 120,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#363223',
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 999,
    backgroundColor: '#F9C406',
  },
  logo: {
    width: 104,
    height: 115,
  },
  title: {
    marginTop: 28,
    fontSize: 36,
    letterSpacing: -0.7,
    color: '#FBF9F4',
    fontFamily: Fonts.lexend.extraBold,
  },
  tagline: {
    marginTop: 10,
    fontSize: 15,
    color: '#D9D2BD',
    fontFamily: Fonts.lexend.regular,
  },
});
