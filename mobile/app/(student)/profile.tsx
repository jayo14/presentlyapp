import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings, ChevronRight, ShieldCheck, CalendarDays, Camera } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile, signOut } = useAuth();
  const { courses, stats } = useAttendance();
  const [confirmOut, setConfirmOut] = useState(false);

  const leave = async () => {
    setConfirmOut(false);
    await signOut();
    router.replace('/auth/sign-in');
  };

  const details: [string, string | undefined][] = [
    ['Matric number', user?.matricNumber],
    ['Department', user?.department],
    ['Level', user?.level],
    ['Email', user?.email],
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.push('/(student)/settings')}
          accessibilityRole="button"
          accessibilityLabel="Settings"
        >
          <Settings size={20} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={styles.identity}>
          <TouchableOpacity
            onPress={() => router.push('/(student)/edit-photo')}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
            style={[styles.avatar, { backgroundColor: colors.goldSoft, borderColor: colors.border }]}
          >
            {profile.avatarUrl ? (
              <Image source={{ uri: profile.avatarUrl }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.initials, { color: colors.goldInk }]}>{profile.initials}</Text>
            )}
            <View style={[styles.camera, { backgroundColor: colors.primary, borderColor: colors.background }]}>
              <Camera size={14} color={colors.onPrimary} />
            </View>
          </TouchableOpacity>
          <Text style={[styles.name, { color: colors.text }]}>{profile.displayName || user?.fullName}</Text>
          <Text style={[styles.email, { color: colors.textMuted }]}>{user?.email}</Text>
        </View>

        <View style={styles.stats}>
          <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statValue, { color: colors.text }]}>{courses.length}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Courses</Text>
          </View>
          <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statValue, { color: colors.text }]}>{Math.round(stats.percentage)}%</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Attendance</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 14 }]}>
          {details
            .filter(([, v]) => !!v)
            .map(([k, v]) => (
              <View key={k} style={styles.fact}>
                <Text style={[styles.factKey, { color: colors.textMuted }]}>{k}</Text>
                <Text style={[styles.factValue, { color: colors.text }]} numberOfLines={1}>
                  {v}
                </Text>
              </View>
            ))}
        </View>

        {[
          { label: 'Exam clearance', icon: ShieldCheck, to: '/(student)/exam-clearance' },
          { label: 'Timetable', icon: CalendarDays, to: '/(student)/timetable' },
        ].map(({ label, icon: Icon, to }) => (
          <TouchableOpacity
            key={label}
            style={[styles.link, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push(to as any)}
            accessibilityRole="button"
          >
            <Icon size={20} color={colors.goldInk} />
            <Text style={[styles.linkText, { color: colors.text }]}>{label}</Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}

        <Button title="Sign out" variant="outline" onPress={() => setConfirmOut(true)} />
      </ScrollView>

      <Sheet visible={confirmOut} title="Sign out?" onClose={() => setConfirmOut(false)}>
        <Text style={[styles.sheetText, { color: colors.textSecondary }]}>You will need your email and password to sign back in.</Text>
        <Button title="Sign out" variant="danger" onPress={leave} />
        <Button title="Stay signed in" variant="ghost" size="sm" onPress={() => setConfirmOut(false)} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12, paddingBottom: 12 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  identity: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 96, height: 96, borderRadius: 48 },
  initials: { fontSize: 32, fontFamily: Fonts.lexend.bold },
  camera: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 22, fontFamily: Fonts.lexend.bold, marginTop: 8, textAlign: 'center' },
  email: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderRadius: radius.card, borderWidth: 1, padding: 16, alignItems: 'center' },
  statValue: { fontSize: 24, fontFamily: Fonts.lexend.extraBold },
  statLabel: { fontSize: 13, fontFamily: Fonts.lexend.regular, marginTop: 2 },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  factKey: { fontSize: 14, fontFamily: Fonts.lexend.regular },
  factValue: { fontSize: 14, fontFamily: Fonts.lexend.semiBold, flex: 1, textAlign: 'right' },
  link: { borderRadius: radius.card, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60 },
  linkText: { flex: 1, fontSize: 16, fontFamily: Fonts.lexend.semiBold },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
