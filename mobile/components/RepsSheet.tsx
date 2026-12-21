import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useTheme } from '@/hooks/useTheme';
import { Sheet } from '@/components/Sheet';
import { Button } from '@/components/Button';
import { initialsOf } from '@/components/CheckInList';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

export function useReps(courseId: string) {
  return useQuery({
    queryKey: ['lecturer', 'reps', courseId],
    queryFn: async () =>
      (((await api.courses.getMemberships(courseId)) as any)?.memberships ?? []).filter((m: any) => m.role === 'CLASS_REP'),
  });
}

export function RepsList({ courseId, students }: { courseId: string; students: any[] }) {
  const { colors } = useTheme();
  const reps = useReps(courseId);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const repIds = new Set((reps.data ?? []).map((r: any) => String(r.user)));
  const q = query.trim().toLowerCase();
  const matches = q
    ? students
        .filter((s) => !repIds.has(String(s.id)) && `${s.name} ${s.matric_number}`.toLowerCase().includes(q))
        .slice(0, 6)
    : [];

  const run = async (action: () => Promise<any>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reps.refetch();
      setQuery('');
    } catch {
      setError('Could not update class reps. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const row = (name: string, detail: string, action: React.ReactNode, key: string) => (
    <View key={key} style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={[styles.avatar, { backgroundColor: colors.goldSoft }]}>
        <Text style={[styles.initials, { color: colors.goldInk }]}>{initialsOf(name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.detail, { color: colors.textMuted }]}>{detail}</Text>
      </View>
      {action}
    </View>
  );

  return (
    <View style={{ gap: 12 }}>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        A class rep can mark students present or late while your session is live. They cannot excuse or flag.
      </Text>
      <View>
        {(reps.data ?? []).map((r: any) => {
          const student = students.find((s) => String(s.id) === String(r.user));
          return row(
            r.user_name,
            ['Class rep', student?.matric_number].filter(Boolean).join(' · '),
            <TouchableOpacity
              style={styles.link}
              disabled={busy}
              onPress={() => run(() => api.courses.removeRep(courseId, String(r.user)))}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${r.user_name}`}
            >
              <Text style={[styles.linkText, { color: colors.error }]}>Remove</Text>
            </TouchableOpacity>,
            String(r.id)
          );
        })}
        {!reps.isLoading && (reps.data ?? []).length === 0 ? (
          <Text style={[styles.body, { color: colors.textMuted }]}>No class reps yet.</Text>
        ) : null}
      </View>
      {error ? <Text style={[styles.body, { color: colors.error }]} accessibilityRole="alert">{error}</Text> : null}
      <Button title="Add a class rep" variant="secondary" size="sm" onPress={() => setOpen(true)} />

      <Sheet visible={open} title="Add a class rep" onClose={() => setOpen(false)}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Name or matric number"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Name or matric number"
          style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        />
        <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
          {matches.map((s) =>
            row(
              s.name,
              s.matric_number || s.email,
              <TouchableOpacity
                style={styles.link}
                disabled={busy}
                onPress={async () => {
                  await run(() => api.courses.addRep(courseId, String(s.id)));
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Add ${s.name}`}
              >
                <Text style={[styles.linkText, { color: colors.goldInk }]}>Add</Text>
              </TouchableOpacity>,
              String(s.id)
            )
          )}
          {q && matches.length === 0 ? (
            <Text style={[styles.body, { color: colors.textMuted }]}>No registered student matches.</Text>
          ) : null}
        </ScrollView>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 21, fontFamily: Fonts.lexend.regular, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  detail: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  linkText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  search: { height: 48, borderRadius: radius.field, borderWidth: 1, paddingHorizontal: 16, fontSize: 16, fontFamily: Fonts.lexend.regular, marginVertical: 8 },
});
