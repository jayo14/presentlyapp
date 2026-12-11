import { View, TouchableOpacity, StyleSheet } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, BookOpen, BarChart3, Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { TAB_BAR_HEIGHT } from '@/constants/layout';

const TABS = [
  { name: 'index', label: 'Home', Icon: Home },
  { name: 'courses', label: 'Courses', Icon: BookOpen },
  { name: 'analytics', label: 'Attendance', Icon: BarChart3 },
] as const;

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const focusedRoute = state.routes[state.index];
  const focusedOptions = descriptors[focusedRoute.key]?.options as any;
  if (focusedOptions?.tabBarStyle?.display === 'none') return null;

  const go = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const focused = focusedRoute.key === route.key;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigation.navigate(name);
  };

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {TABS.map(({ name, label, Icon }) => {
          const focused = focusedRoute.name === name;
          return (
            <TouchableOpacity
              key={name}
              onPress={() => go(name)}
              style={[styles.tab, focused && { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong, borderWidth: 1 }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
            >
              <Icon size={24} color={focused ? colors.text : colors.textMuted} strokeWidth={focused ? 2.2 : 1.8} />
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        onPress={() => go('mark-attendance')}
        style={[styles.action, { backgroundColor: colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel="Check in"
      >
        <Check size={28} color={colors.onPrimary} strokeWidth={2.8} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  pill: {
    flex: 1,
    height: 64,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    height: 54,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
