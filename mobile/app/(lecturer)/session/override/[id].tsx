import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/hooks/useTheme';
import { useSessionRoster } from '@/hooks/useSessionRoster';
import { api } from '@/services/api';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Sheet } from '@/components/Sheet';
import { Segmented } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { initialsOf } from '@/components/CheckInList';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';
import { isLive } from '@/utils/sessions';

export default function ManualCheckinScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const client = useQueryClient();
  const { session, checkIns, students, absent } = useSessionRoster(String(id));
  const [tab, setTab] = useState<'absent' | 'present'>('absent');
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<any>(null);
  const [status, setStatus] = useState<'PRESENT' | 'LATE'>('PRESENT');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const presentIds = new Set((checkIns.data ?? []).map((c: any) => String(c.student)));
  const present = (students.data ?? []).filter((s: any) => presentIds.has(String(s.id)));
  const q = query.trim().toLowerCase();
  const rows = (tab === 'absent' ? absent : present).filter(
    (s: any) => !q || `${s.name} ${s.matric_number}`.toLowerCase().includes(q)
  );

  const open = (student: any) => {
    setTarget(student);
    setStatus('PRESENT');
    setReason('');
    setError(null);
  };

  const mark = async () => {
    if (!target.matric_number) {
      setError('This student has no matric number on their profile yet.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.sessions.manualMark(String(id), {
        matric_number: target.matric_number,
        full_name: target.name,
        status,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      await Promise.all([session.refetch(), checkIns.refetch()]);
      client.invalidateQueries({ queryKey: ['lecturer'] });
      setTarget(null);
    } catch {
      setError('Could not mark this student. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const data = session.data;
  const subtitle = data
    ? [data.course_code, data.course_name, isLive(data) ? 'session is live' : 'session ended'].filter(Boolean).join(' · ')
    : '';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.pad}>
        <ScreenHeader title="Manual check-in" fallback={`/(lecturer)/session/${id}`} />
        <Text style={[styles.sub, { color: colors.textMuted }]}>{subtitle}</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name or matric number"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search name or matric number"
          style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        />
        <Segmented
          options={[
            { value: 'absent', label: `Absent ${absent.length}` },
            { value: 'present', label: `Present ${present.length}` },
          ]}
          value={tab}
          onChange={(v) => setTab(v)}
        />
      </View>

      <FlatList
        data={rows}
        keyExtractor={(s: any) => String(s.id)}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: TAB_BAR_HEIGHT + 32 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          students.isLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
          ) : (
            <Text style={[styles.empty, { color: colors.textMuted }]}>No students here.</Text>
          )
        }
        ListFooterComponent={
          <Text style={[styles.note, { color: colors.textMuted }]}>
            Class reps can do this too, for their own course only, while the session is live. Every mark is logged with who made it.
          </Text>
        }
        renderItem={({ item }: { item: any }) => (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <View style={[styles.avatar, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.initials, { color: colors.goldInk }]}>{initialsOf(item.name || '')}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>{item.matric_number || 'No matric number'}</Text>
            </View>
            {tab === 'absent' ? (
              <TouchableOpacity
                style={[styles.mark, { borderColor: colors.borderStrong }]}
                onPress={() => open(item)}
                accessibilityRole="button"
                accessibilityLabel={`Mark ${item.name}`}
              >
                <Text style={[styles.markText, { color: colors.text }]}>Mark</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      />

      <Sheet visible={!!target} title="Mark attendance" onClose={() => !busy && setTarget(null)}>
        <Text style={[styles.name, { color: colors.text }]}>{target?.name}</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>{target?.matric_number}</Text>
        <View style={{ gap: 16, marginTop: 16 }}>
          <Segmented
            options={[
              { value: 'PRESENT', label: 'Present' },
              { value: 'LATE', label: 'Late' },
            ]}
            value={status}
            onChange={(v) => setStatus(v)}
          />
          <Input label="Reason" value={reason} onChangeText={setReason} placeholder="Phone battery died" autoCapitalize="sentences" />
          {error ? <Text style={[styles.sub, { color: colors.error }]} accessibilityRole="alert">{error}</Text> : null}
          <Button title={status === 'LATE' ? 'Mark late' : 'Mark present'} onPress={mark} loading={busy} />
          <Button title="Cancel" variant="ghost" size="sm" onPress={() => setTarget(null)} disabled={busy} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { paddingHorizontal: 24, gap: 12 },
  sub: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  search: { height: 48, borderRadius: radius.field, borderWidth: 1, paddingHorizontal: 16, fontSize: 16, fontFamily: Fonts.lexend.regular },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  mark: { height: 44, paddingHorizontal: 18, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  empty: { textAlign: 'center', paddingVertical: 32, fontSize: 15, fontFamily: Fonts.lexend.regular },
  note: { marginTop: 16, fontSize: 13, lineHeight: 20, fontFamily: Fonts.lexend.regular },
});
