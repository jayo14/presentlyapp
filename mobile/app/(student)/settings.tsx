import { View, Text, Switch, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useState } from 'react';
import Constants from 'expo-constants';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Moon, KeyRound, ChevronRight, Shield, CircleHelp } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Sheet } from '@/components/Sheet';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';
import { validation } from '@/utils/validation';

const LINKS = [
  { label: 'Privacy policy', Icon: Shield, url: 'https://www.getpresently.com.ng/privacy' },
  { label: 'Help and support', Icon: CircleHelp, url: 'mailto:support@getpresently.com.ng' },
];

export default function SettingsScreen() {
  return <Settings fallback="/(student)/profile" />;
}

export function Settings({ fallback }: { fallback: string }) {
  const insets = useSafeAreaInsets();
  const { colors, isDark, toggleTheme } = useTheme();
  const { changePassword } = useAuth();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const close = () => {
    if (saving) return;
    setOpen(false);
    setCurrent('');
    setNext('');
    setError(null);
  };

  const submit = async () => {
    if (!current) {
      setError('Enter your current password');
      return;
    }
    const check = validation.password(next);
    if (!check.valid) {
      setError(check.error ?? 'Choose a stronger password');
      return;
    }
    setSaving(true);
    const result = await changePassword({ old_password: current, new_password: next, new_password2: next });
    setSaving(false);
    if (!result.success) {
      setError('Could not change your password. Check your current password and try again.');
      return;
    }
    close();
    setDone(true);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={{ paddingHorizontal: 24 }}>
        <ScreenHeader title="" fallback={fallback} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 12 }}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

        <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Moon size={20} color={colors.goldInk} />
          <Text style={[styles.label, { color: colors.text }]}>Dark mode</Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Dark mode"
          />
        </View>

        <TouchableOpacity
          style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => {
            setDone(false);
            setOpen(true);
          }}
          accessibilityRole="button"
        >
          <KeyRound size={20} color={colors.goldInk} />
          <Text style={[styles.label, { color: colors.text }]}>Change password</Text>
          <ChevronRight size={18} color={colors.textMuted} />
        </TouchableOpacity>
        {LINKS.map(({ label, Icon, url }) => (
          <TouchableOpacity
            key={label}
            style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => Linking.openURL(url)}
            accessibilityRole="link"
          >
            <Icon size={20} color={colors.goldInk} />
            <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
        <Text style={[styles.version, { color: colors.textMuted }]}>Presently v{Constants.expoConfig?.version}</Text>
        {done ? <Text style={[styles.done, { color: colors.success }]}>Password changed.</Text> : null}
      </ScrollView>

      <Sheet visible={open} title="Change password" onClose={close}>
        <View style={{ gap: 12, marginVertical: 8 }}>
          <Input label="Current password" value={current} onChangeText={(t) => { setCurrent(t); setError(null); }} secureTextEntry autoComplete="current-password" />
          <Input
            label="New password"
            value={next}
            onChangeText={(t) => { setNext(t); setError(null); }}
            secureTextEntry
            autoComplete="new-password"
            helper="At least 8 characters, with upper and lower case letters and a number."
            error={error ?? undefined}
          />
        </View>
        <Button title="Update password" onPress={submit} loading={saving} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold, marginBottom: 8 },
  row: { borderRadius: radius.card, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 },
  label: { flex: 1, fontSize: 16, fontFamily: Fonts.lexend.semiBold },
  version: { fontSize: 13, textAlign: 'center', marginTop: 8, fontFamily: Fonts.lexend.regular },
  done: { fontSize: 14, fontFamily: Fonts.lexend.medium },
});
