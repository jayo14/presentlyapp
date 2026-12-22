import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings, ChevronRight, ShieldCheck, CalendarDays, UserRound, Phone, LogOut } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { PhoneSheet } from '@/components/PhoneSheet';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile, signOut } = useAuth();
  const { courses, stats } = useAttendance();
  const [confirmOut, setConfirmOut] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);

  const leave = async () => {
    setConfirmOut(false);
    await signOut();
    router.replace('/auth/sign-in');
  };

  const rows = [
    { label: 'Edit photo', Icon: UserRound, onPress: () => router.push('/(student)/edit-photo') },
    { label: 'Phone number', detail: user?.phoneNumber || 'Not added yet', Icon: Phone, onPress: () => setPhoneOpen(true) },
    { label: 'Exam clearance', Icon: ShieldCheck, onPress: () => router.push('/(student)/exam-clearance') },
    { label: 'Timetable', Icon: CalendarDays, onPress: () => router.push('/(student)/timetable') },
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
          <Settings size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.identity, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            {user?.profilePicture ? (
              <Image source={{ uri: user.profilePicture }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.initials, { color: colors.onPrimary }]}>{profile.initials}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>{user?.fullName}</Text>
            <Text style={[styles.matric, { color: colors.textSecondary }]}>{user?.matricNumber || user?.email}</Text>
            {user?.department || user?.school ? (
              <Text style={[styles.dept, { color: colors.textMuted }]}>
                {[user?.department, user?.school].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.stats}>
          {[
            [String(courses.length), 'Courses'],
            [`${Math.round(stats.percentage)}%`, 'Attendance'],
          ].map(([value, label]) => (
            <View key={label} style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {rows.map(({ label, detail, Icon, onPress }, i) => (
            <TouchableOpacity
              key={label}
              style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              onPress={onPress}
              accessibilityRole="button"
            >
              <Icon size={22} color={colors.text} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowText, { color: colors.text }]}>{label}</Text>
                {detail ? <Text style={[styles.dept, { color: colors.textMuted }]}>{detail}</Text> : null}
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity style={styles.row} onPress={() => setConfirmOut(true)} accessibilityRole="button">
            <LogOut size={22} color={colors.error} />
            <Text style={[styles.rowText, { color: colors.error }]}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <PhoneSheet visible={phoneOpen} onClose={() => setPhoneOpen(false)} />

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
  title: { fontSize: 24, fontFamily: Fonts.lexend.bold },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderRadius: radius.card, padding: 20 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 72, height: 72, borderRadius: 36 },
  initials: { fontSize: 26, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 20, fontFamily: Fonts.lexend.bold },
  matric: { marginTop: 3, fontSize: 14, fontFamily: Fonts.lexend.regular },
  dept: { marginTop: 2, fontSize: 13, fontFamily: Fonts.lexend.regular },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderRadius: radius.card, borderWidth: 1, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 22, fontFamily: Fonts.lexend.bold },
  statLabel: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  group: { borderRadius: radius.card, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16 },
  rowText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
