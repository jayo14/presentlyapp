import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, Check, Plus } from 'lucide-react-native';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const rowsOf = (d: any): any[] => d?.results ?? (Array.isArray(d) ? d : []);

export default function RegisterCoursesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { refreshData } = useAttendance();

  const [courses, setCourses] = useState<any[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: number; failed: string[]; added: any[] } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const mine = rowsOf(await api.courses.getMyCourses());
        setEnrolledIds(new Set(mine.map((c) => String(c.id))));

        let list: any[] = [];
        const depts = rowsOf(await api.departments.list());
        const dept = depts.find((d: any) => d.name === user?.department);
        if (dept) list = rowsOf(await api.courses.list({ department: dept.id }));
        setCourses(list);
      } catch {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.department]);

  const runSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    try {
      setCourses(rowsOf(await api.courses.list({ search: q })));
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => `${c.code} ${c.title ?? c.name ?? ''}`.toLowerCase().includes(q));
  }, [courses, query]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const chosen = courses.filter((c) => selected.has(String(c.id)));
  const units = chosen.reduce((n, c) => n + (Number(c.credit_units) || 0), 0);

  const register = async () => {
    setSaving(true);
    const failed: string[] = [];
    const added: any[] = [];
    for (const c of chosen) {
      try {
        await api.courses.register(String(c.id));
        added.push(c);
      } catch {
        failed.push(c.code);
      }
    }
    setSaving(false);
    setConfirm(false);
    if (added.length > 0) {
      await refreshData();
      setEnrolledIds((prev) => new Set([...prev, ...added.map((c) => String(c.id))]));
    }
    setSelected(new Set());
    setResult({ ok: added.length, failed, added });
  };

  if (result) {
    const allFailed = result.ok === 0;
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.resultBody}>
          <View style={[styles.badge, { backgroundColor: allFailed ? colors.errorBg : colors.success }]}>
            {allFailed ? null : <Check size={40} color="#FFFFFF" strokeWidth={3} />}
          </View>
          <Text style={[styles.resultTitle, { color: colors.text }]}>
            {allFailed ? 'Registration failed' : `${result.ok} course${result.ok > 1 ? 's' : ''} registered`}
          </Text>
          <Text style={[styles.resultText, { color: colors.textSecondary }]}>
            {result.failed.length > 0
              ? `Could not register ${result.failed.join(', ')}. Try again in a moment.`
              : 'They are on your timetable now.'}
          </Text>
          {result.added.map((c) => (
            <View key={c.id} style={[styles.row, styles.added, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.name, { color: colors.text, flex: 1 }]} numberOfLines={1}>{c.title || c.name}</Text>
              <Text style={[styles.code, { color: colors.goldInk }]}>{c.code}</Text>
            </View>
          ))}
        </View>
        <View style={styles.footer}>
          {allFailed ? (
            <Button title="Try again" onPress={() => setResult(null)} />
          ) : (
            <>
              <Button title="Go to home" onPress={() => router.replace('/(student)')} />
              <Button title="Add more courses" variant="ghost" size="sm" onPress={() => setResult(null)} />
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <ScreenHeader title="" fallback="/(student)/courses" />
        <Text style={[styles.title, { color: colors.text }]}>Register courses</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {user?.department ? `Courses in ${user.department}` : 'Search for a course'}
        </Text>
        <View style={[styles.search, { backgroundColor: colors.input, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by code or title"
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            onSubmitEditing={() => shown.length === 0 && runSearch()}
            autoCapitalize="characters"
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 140, gap: 10, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <EmptyState
              title={loadError ? 'Could not load courses' : 'No courses found'}
              message={
                loadError
                  ? 'Check your connection and try again.'
                  : query.trim()
                    ? 'Press search on your keyboard to look across all departments.'
                    : 'Search by course code to find yours.'
              }
            />
          }
          renderItem={({ item }) => {
            const id = String(item.id);
            const already = enrolledIds.has(id) || item.is_enrolled;
            const on = selected.has(id);
            return (
              <View style={[styles.row, { backgroundColor: colors.surface, borderColor: on ? colors.primary : colors.border, borderWidth: on ? 2 : 1 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.code, { color: colors.goldInk }]}>
                    {item.code}
                    {item.credit_units ? ` · ${item.credit_units} units` : ''}
                  </Text>
                  <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                    {item.title || item.name}
                  </Text>
                </View>
                {already ? (
                  <Text style={[styles.registered, { color: colors.success }]}>Registered</Text>
                ) : (
                  <TouchableOpacity
                    onPress={() => toggle(id)}
                    style={[styles.addBtn, on ? { backgroundColor: colors.primary } : { borderColor: colors.borderStrong, borderWidth: 1.5 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`${on ? 'Remove' : 'Add'} ${item.code}`}
                  >
                    {on ? <Check size={18} color={colors.onPrimary} strokeWidth={3} /> : <Plus size={18} color={colors.text} />}
                    <Text style={[styles.addText, { color: on ? colors.onPrimary : colors.text }]}>{on ? 'Added' : 'Add'}</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}

      {chosen.length > 0 ? (
        <View style={[styles.sticky, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Button title={`Review ${chosen.length} course${chosen.length > 1 ? 's' : ''}`} onPress={() => setConfirm(true)} />
        </View>
      ) : null}

      <Sheet visible={confirm} title={`Register ${chosen.length} course${chosen.length > 1 ? 's' : ''}?`} onClose={() => !saving && setConfirm(false)}>
        <View style={{ gap: 10, marginVertical: 8 }}>
          {chosen.map((c) => (
            <View key={c.id} style={styles.confirmRow}>
              <Text style={[styles.confirmCode, { color: colors.text }]}>{c.code}</Text>
              <Text style={[styles.confirmName, { color: colors.textSecondary }]} numberOfLines={1}>
                {c.title || c.name}
              </Text>
            </View>
          ))}
          {units > 0 ? <Text style={[styles.confirmName, { color: colors.textMuted }]}>{units} units in total</Text> : null}
        </View>
        <Button title="Confirm registration" onPress={register} loading={saving} />
        <Button title="Cancel" variant="ghost" size="sm" onPress={() => setConfirm(false)} disabled={saving} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 24, gap: 6, paddingBottom: 12 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold },
  sub: { fontSize: 15, fontFamily: Fonts.lexend.regular },
  search: { marginTop: 12, height: 52, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  searchInput: { flex: 1, fontSize: 16, fontFamily: Fonts.lexend.regular },
  row: { borderRadius: radius.card, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  code: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 16, fontFamily: Fonts.lexend.semiBold, marginTop: 2 },
  registered: { fontSize: 13, fontFamily: Fonts.lexend.semiBold },
  addBtn: { minWidth: 84, height: 44, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14 },
  addText: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  sticky: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingTop: 12, borderTopWidth: 1 },
  confirmRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  confirmCode: { fontSize: 15, fontFamily: Fonts.lexend.bold, width: 84 },
  confirmName: { flex: 1, fontSize: 14, fontFamily: Fonts.lexend.regular },
  resultBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  resultTitle: { fontSize: 26, letterSpacing: -0.4, fontFamily: Fonts.lexend.extraBold, textAlign: 'center' },
  resultText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, textAlign: 'center' },
  added: { alignSelf: 'stretch', borderWidth: 1 },
  footer: { paddingHorizontal: 24, paddingBottom: 16 },
});
