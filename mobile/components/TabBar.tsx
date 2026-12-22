import { View, TouchableOpacity, StyleSheet } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Home, GraduationCap, BarChart3, Check, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';

export type TabItem = { name: string; label: string; Icon: LucideIcon };
export type TabAction = { label: string; Icon: LucideIcon; onPress: () => void };

const STUDENT_TABS: TabItem[] = [
  { name: 'index', label: 'Home', Icon: Home },
  { name: 'courses', label: 'Courses', Icon: GraduationCap },
  { name: 'analytics', label: 'Attendance', Icon: BarChart3 },
];

export function TabBar({
  state,
  descriptors,
  navigation,
  tabs = STUDENT_TABS,
  action,
}: BottomTabBarProps & { tabs?: TabItem[]; action?: TabAction }) {
  const { colors, isDark } = useTheme();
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

  const main: TabAction = action ?? { label: 'Check in', Icon: Check, onPress: () => go('mark-attendance') };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={[styles.shadow, { borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.7)' }]}>
        <BlurView
          intensity={40}
          tint={isDark ? 'dark' : 'light'}
          experimentalBlurMethod="dimezisBlurView"
          style={[styles.pill, { backgroundColor: isDark ? 'rgba(27,24,18,0.75)' : 'rgba(255,255,255,0.72)' }]}
        >
          {tabs.map(({ name, label, Icon }) => {
            const focused = focusedRoute.name === name;
            return (
              <TouchableOpacity
                key={name}
                onPress={() => go(name)}
                style={[
                  styles.tab,
                  focused && { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
              >
                <Icon size={24} color={focused ? colors.text : colors.textMuted} strokeWidth={focused ? 2.2 : 1.8} />
              </TouchableOpacity>
            );
          })}
        </BlurView>
      </View>
      <TouchableOpacity
        onPress={main.onPress}
        style={[styles.action, { backgroundColor: colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel={main.label}
      >
        <main.Icon size={28} color={colors.onPrimary} strokeWidth={2.6} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  shadow: {
    flex: 1,
    borderRadius: 9999,
    borderWidth: 1,
    shadowColor: '#1B1811',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
  },
  pill: {
    height: 62,
    borderRadius: 9999,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    gap: 4,
  },
  tab: {
    flex: 1,
    height: 54,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'transparent',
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
