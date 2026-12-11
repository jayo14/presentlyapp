import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import Fonts from '@/constants/fonts';

export function goBackOr(router: ReturnType<typeof useRouter>, fallback: string) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback as any);
  }
}

export function ScreenHeader({
  title,
  fallback = '/(student)',
  right,
  onBack,
  hideBack = false,
}: {
  title: string;
  fallback?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  hideBack?: boolean;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {hideBack ? null : (
        <TouchableOpacity
          onPress={onBack ?? (() => goBackOr(router, fallback))}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
      )}
      <Text style={[styles.title, { color: colors.text }, hideBack && { marginLeft: 0 }]} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
  },
  back: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9999,
  },
  title: {
    flex: 1,
    marginLeft: 6,
    fontSize: 20,
    fontFamily: Fonts.lexend.bold,
  },
});
