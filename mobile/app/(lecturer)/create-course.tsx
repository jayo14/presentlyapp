import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { toRows } from '@/utils/schedule';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

const LEVELS = ['100', '200', '300', '400', '500'];

export default function CreateCourseScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const client = useQueryClient();
  const departments = useQuery({
    queryKey: ['departments', user?.institutionId],
    queryFn: async () => toRows(await api.departments.list(user?.institutionId ? { institution: user.institutionId } : undefined)),
  });

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [units, setUnits] = useState('3');
  const [level, setLevel] = useState('100');
  const [semester, setSemester] = useState<'FIRST' | 'SECOND'>('FIRST');
  const [selected, setSelected] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const chosen = new Set(selected.map((d) => String(d.id)));
  const options = (departments.data ?? []).filter((d: any) => !q || d.name.toLowerCase().includes(q)).slice(0, 8);

  const toggle = (dept: any) =>
    setSelected((list) =>
      list.some((d) => d.id === dept.id) ? list.filter((d) => d.id !== dept.id) : [...list, dept]
    );

  const submit = async () => {
    const creditUnits = Number(units);
    if (!title.trim() || !code.trim()) return setError('Add a course title and code.');
    if (!Number.isInteger(creditUnits) || creditUnits < 1 || creditUnits > 12) return setError('Credit units must be from 1 to 12.');
    if (selected.length === 0) return setError('Choose at least one department.');
    setBusy(true);
    setError(null);
    try {
      const course: any = await api.courses.create({
        title: title.trim(),
        code: code.trim().toUpperCase(),
        credit_units: creditUnits,
        level,
        semester,
        department: selected.map((d) => d.id),
      });
      client.invalidateQueries({ queryKey: ['lecturer'] });
      router.replace({
        pathname: '/(lecturer)/courses/create-success',
        params: { id: String(course.id), code: course.code, departments: selected.map((d) => d.name).join(', ') },
      });
    } catch (err: any) {
      const limited = err?.response?.status === 402 && err.response.data?.error;
      setError(limited || 'Could not create the course. Check the details and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.pad}>
        <ScreenHeader title="New course" fallback="/(lecturer)/courses" />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: TAB_BAR_HEIGHT + 32, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          <Input label="Course title" value={title} onChangeText={setTitle} placeholder="Operating Systems" autoCapitalize="words" />
          <View style={styles.pair}>
            <Input label="Course code" value={code} onChangeText={setCode} placeholder="CSC 301" autoCapitalize="characters" containerStyle={{ flex: 2 }} />
            <Input label="Credit units" value={units} onChangeText={setUnits} keyboardType="numeric" maxLength={2} containerStyle={{ flex: 1 }} />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.text }]}>Level</Text>
            <Segmented options={LEVELS.map((l) => ({ value: l, label: l }))} value={level} onChange={setLevel} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.text }]}>Semester</Text>
            <Segmented
              options={[
                { value: 'FIRST', label: 'First' },
                { value: 'SECOND', label: 'Second' },
              ]}
              value={semester}
              onChange={(v) => setSemester(v)}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.text }]}>Departments offering it</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search departments"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Search departments"
              style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: colors.text }]}
            />
            <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {options.length === 0 ? (
                <Text style={[styles.note, { color: colors.textMuted, padding: 16 }]}>
                  {departments.isLoading ? 'Loading departments…' : 'No department matches.'}
                </Text>
              ) : (
                options.map((d: any, i: number) => (
                  <TouchableOpacity
                    key={d.id}
                    style={[styles.option, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
                    onPress={() => toggle(d)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: chosen.has(String(d.id)) }}
                  >
                    <Text style={[styles.optionText, { color: colors.text }]}>{d.name}</Text>
                    {chosen.has(String(d.id)) ? <Check size={20} color={colors.goldInk} /> : null}
                  </TouchableOpacity>
                ))
              )}
            </View>
            <Text style={[styles.note, { color: colors.textMuted }]}>
              {selected.length} selected · students in these departments can register it
            </Text>
          </View>

          {error ? <Text style={[styles.note, { color: colors.error }]} accessibilityRole="alert">{error}</Text> : null}
          <Button title="Create course" onPress={submit} loading={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { paddingHorizontal: 24 },
  pair: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 14, fontFamily: Fonts.lexend.medium },
  search: { height: 52, borderRadius: radius.field, borderWidth: 1, paddingHorizontal: 16, fontSize: 16, fontFamily: Fonts.lexend.regular },
  list: { borderWidth: 1, borderRadius: radius.card },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 16 },
  optionText: { flex: 1, fontSize: 15, fontFamily: Fonts.lexend.medium },
  note: { fontSize: 13, fontFamily: Fonts.lexend.regular },
});
