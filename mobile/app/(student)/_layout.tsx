import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { TabBar } from '@/components/TabBar';

export default function StudentLayout() {
  const { user, isLoading } = useAuth();

  if (!isLoading && user && user.role !== 'student') {
    return <Redirect href={user.role === 'admin' ? '/(admin)' : '/(lecturer)'} />;
  }

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="courses" />
      <Tabs.Screen name="mark-attendance" options={{ tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="analytics" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="history" options={{ href: null }} />
      <Tabs.Screen name="attendance-success" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="timetable" options={{ href: null }} />
      <Tabs.Screen name="exam-clearance" options={{ href: null }} />
      <Tabs.Screen name="courses/register" options={{ href: null }} />
      <Tabs.Screen name="courses/search" options={{ href: null }} />
      <Tabs.Screen name="courses/success" options={{ href: null }} />
      <Tabs.Screen name="courses/drop-confirmation" options={{ href: null }} />
      <Tabs.Screen name="courses/drop-success" options={{ href: null }} />
      <Tabs.Screen name="courses/department/[id]" options={{ href: null }} />
      <Tabs.Screen name="courses/[id]" options={{ href: null }} />
      <Tabs.Screen name="edit-photo" options={{ href: null }} />
    </Tabs>
  );
}
