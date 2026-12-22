import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, UserRound, Phone, CreditCard, MapPin, Settings, LogOut } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrentPlan } from '@/hooks/useApi';
import { useLecturerCourses, useLecturerSessions, useVenues } from '@/hooks/useLecturer';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { PhoneSheet } from '@/components/PhoneSheet';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function LecturerProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile, signOut } = useAuth();
  const courses = useLecturerCourses();
  const sessions = useLecturerSessions();
  const venues = useVenues();
  const { data: plan } = useCurrentPlan();
  const [confirmOut, setConfirmOut] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);

  const held = (sessions.data ?? []).filter((s: any) => new Date(s.start_time) <= new Date()).length;

  const leave = async () => {
    setConfirmOut(false);
    await signOut();
    router.replace('/auth/sign-in');
  };

  const rows = [
    { label: 'Edit photo', Icon: UserRound, onPress: () => router.push('/(lecturer)/edit-photo') },
    { label: 'Phone number', detail: user?.phoneNumber || 'Not added yet', Icon: Phone, onPress: () => setPhoneOpen(true) },
    { label: plan?.plan?.name ?? 'Free plan', detail: plan?.status === 'ACTIVE' ? 'Active' : 'See plans', Icon: CreditCard, onPress: () => router.push('/pricing') },
    { label: 'Venues', detail: venues.data ? `${venues.data.length} saved` : undefined, Icon: MapPin, onPress: () => router.push('/(lecturer)/venues') },
    { label: 'Settings', Icon: Settings, onPress: () => router.push('/(lecturer)/settings') },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <ScreenHeader title="Profile" fallback="/(lecturer)" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 12 }}>
        <View style={[styles.identity, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            {user?.profilePicture ? (
              <Image source={{ uri: user.profilePicture }} style={styles.avatar} />
            ) : (
              <Text style={[styles.initials, { color: colors.onPrimary }]}>{profile.initials}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>{user?.fullName}</Text>
            <Text style={[styles.detail, { color: colors.textMuted }]}>
              {[user?.department, user?.staffId ? `Staff ID ${user.staffId}` : ''].filter(Boolean).join(' · ') || user?.email}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          {[
            [courses.data?.length ?? '–', 'Courses'],
            [sessions.data ? held : '–', 'Sessions held'],
          ].map(([value, label]) => (
            <View key={label} style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
              <Text style={[styles.detail, { color: colors.textMuted }]}>{label}</Text>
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
                {detail ? <Text style={[styles.detail, { color: colors.textMuted }]}>{detail}</Text> : null}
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
  header: { paddingHorizontal: 24 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderRadius: radius.card, padding: 20 },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 24, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 20, fontFamily: Fonts.lexend.bold },
  detail: { marginTop: 2, fontSize: 13, fontFamily: Fonts.lexend.regular },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderRadius: radius.card, borderWidth: 1, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 22, fontFamily: Fonts.lexend.bold },
  group: { borderRadius: radius.card, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16 },
  rowText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
