import { Redirect, Tabs, useRouter } from 'expo-router';
import { Home, GraduationCap, BarChart3, Play } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { TabBar, type TabItem } from '@/components/TabBar';

const TABS: TabItem[] = [
  { name: 'index', label: 'Home', Icon: Home },
  { name: 'courses', label: 'Courses', Icon: GraduationCap },
  { name: 'analytics', label: 'Records', Icon: BarChart3 },
];

const HIDDEN = [
  'start-session',
  'sessions',
  'profile',
  'dashboard',
  'students',
  'venues',
  'settings',
  'courses/[id]',
  'session/[id]',
  'session/attendance/[id]',
  'session/override/[id]',
  'notifications',
  'create-course',
  'courses/create-success',
  'edit-photo',
];

export default function LecturerLayout() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/auth/sign-in" />;
  }

  if (user.role !== 'lecturer') {
    return <Redirect href={user.role === 'admin' ? '/(admin)' : '/(student)'} />;
  }

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <TabBar
          {...props}
          tabs={TABS}
          action={{ label: 'Start session', Icon: Play, onPress: () => router.push('/(lecturer)/start-session' as any) }}
        />
      )}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label }} />
      ))}
      {HIDDEN.map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            href: null,
            tabBarStyle: name === 'start-session' || name === 'session/[id]' ? { display: 'none' } : undefined,
          }}
        />
      ))}
    </Tabs>
  );
}
