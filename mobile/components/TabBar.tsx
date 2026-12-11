import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, BookOpen, BarChart3, User, Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import Fonts from '@/constants/fonts';
import { TAB_BAR_HEIGHT } from '@/constants/layout';

const LABELS: Record<string, string> = {
  index: 'Home',
  courses: 'Courses',
  'mark-attendance': 'Check in',
  analytics: 'Stats',
  profile: 'Profile',
};

const ORDER = ['index', 'courses', 'mark-attendance', 'analytics', 'profile'];

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const focusedRoute = state.routes[state.index];
  const focusedOptions = descriptors[focusedRoute.key]?.options as any;
  if (focusedOptions?.tabBarStyle?.display === 'none') return null;

  const routes = ORDER.map((name) => state.routes.find((r) => r.name === name)).filter(Boolean) as typeof state.routes;

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderTopColor: colors.border, height: TAB_BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom },
      ]}
    >
      {routes.map((route) => {
        const focused = focusedRoute.key === route.key;
        const label = LABELS[route.name];
        const isMark = route.name === 'mark-attendance';
        const color = focused ? colors.text : colors.textMuted;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        if (isMark) {
          return (
            <TouchableOpacity key={route.key} onPress={onPress} style={styles.item} accessibilityRole="button" accessibilityLabel="Check in">
              <View style={[styles.fab, { backgroundColor: colors.primary, borderColor: colors.background }]}>
                <Check size={28} color={colors.onPrimary} strokeWidth={2.8} />
              </View>
              <Text style={[styles.label, styles.fabLabel, { color: colors.text }]}>{label}</Text>
            </TouchableOpacity>
          );
        }
        const Icon = route.name === 'index' ? Home : route.name === 'courses' ? BookOpen : route.name === 'analytics' ? BarChart3 : User;
        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
          >
            <View style={[styles.indicator, { backgroundColor: focused ? colors.primary : 'transparent' }]} />
            <Icon size={24} color={color} strokeWidth={2} />
            <Text style={[styles.label, { color, fontFamily: focused ? Fonts.lexend.semiBold : Fonts.lexend.medium }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    height: TAB_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  indicator: {
    width: 20,
    height: 3,
    borderRadius: 9999,
  },
  label: {
    fontSize: 12,
    fontFamily: Fonts.lexend.medium,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
  },
  fabLabel: {
    fontFamily: Fonts.lexend.semiBold,
  },
});
