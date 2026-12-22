import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Modal, RefreshControl, Share } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { QrCode, Copy } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useSessionRoster } from '@/hooks/useSessionRoster';
import { api } from '@/services/api';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CheckInList, initialsOf } from '@/components/CheckInList';
import { EmptyState } from '@/components/EmptyState';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';
import { isLive, timeOf } from '@/utils/sessions';

export default function SessionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const client = useQueryClient();
  const { session, checkIns, absent, presentCount, totalCount } = useSessionRoster(String(id));
  const [qrOpen, setQrOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const courseId = session.data?.course;
  const report = useQuery({
    queryKey: ['lecturer', 'report', String(courseId)],
    queryFn: () => api.analytics.getCourseAttendance(String(courseId)) as Promise<any>,
    enabled: !!courseId && !session.data?.is_active,
  });

  const data = session.data;

  if (!data) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.pad}>
          <ScreenHeader title="Session" fallback="/(lecturer)" />
        </View>
        {session.isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 64 }} />
        ) : (
          <EmptyState
            title="Could not load this session"
            message="Check your connection and try again."
            action={<Button title="Retry" onPress={() => session.refetch()} fullWidth={false} />}
          />
        )}
      </SafeAreaView>
    );
  }

  const code: string = data.session_code || '';
  const spaced = code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
  const live = isLive(data);
  const scheduled = !!data.is_active && new Date(data.start_time) > new Date();
  const title = [data.course_code, data.venue_name].filter(Boolean).join(' · ');
  const rate = totalCount ? Math.round((presentCount / totalCount) * 100) : 0;
  const rows: any[] = checkIns.data ?? [];
  const flagged = rows.filter((r) => r.status === 'FLAGGED').length;
  const byHand = rows.filter((r) => r.verification_metadata?.source === 'manual').length;
  const methods = [
    { label: 'In app', value: rows.length - byHand, color: colors.primary },
    { label: 'Manual', value: byHand, color: colors.text },
    { label: 'Absent', value: absent.length, color: colors.surfaceMuted },
  ];
  const rateOf = new Map<string, number>((report.data?.students ?? []).map((s: any) => [String(s.id), s.attendance_rate]));

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const end = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.sessions.end(String(id));
      await session.refetch();
      client.invalidateQueries({ queryKey: ['lecturer'] });
      setEndOpen(false);
    } catch {
      setError('Could not end the session. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const manual = () => router.push(`/(lecturer)/session/override/${id}`);

  const exportCsv = async () => {
    const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['Name', 'Matric number', 'Status', 'Time'],
      ...rows.map((r) => [r.student_name || r.student_name_manual, r.student_matric || r.matric_number, r.status, timeOf(r.checked_in_at)]),
      ...absent.map((s: any) => [s.name, s.matric_number, 'ABSENT', '']),
    ];
    await Share.share({ title: `${title} attendance`, message: lines.map((l) => l.map(cell).join(',')).join('\n') });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.pad}>
        <ScreenHeader title={data.is_active ? title || 'Session' : 'Session report'} fallback="/(lecturer)" />
      </View>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl
            refreshing={session.isRefetching && !data.is_active}
            onRefresh={() => Promise.all([session.refetch(), checkIns.refetch()])}
            tintColor={colors.primary}
          />
        }
      >
        {data.is_active ? (
          <>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              {scheduled ? `Starts ${timeOf(data.start_time)}` : 'Say this code aloud or show the QR'}
            </Text>
            <View style={styles.codeRow} accessible accessibilityLabel={`Session code ${code.split('').join(' ')}`}>
              {code.split('').map((ch, i) => (
                <View
                  key={i}
                  style={[styles.box, i === 4 && { marginLeft: 8 }, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Text style={[styles.boxText, { color: colors.text }]}>{ch}</Text>
                </View>
              ))}
            </View>
            <View style={styles.actions}>
              <View style={{ flex: 1 }}>
                <Button title="Show QR" variant="dark" size="sm" icon={<QrCode size={18} color={colors.background} />} onPress={() => setQrOpen(true)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title={copied ? 'Copied' : 'Copy code'} variant="secondary" size="sm" icon={<Copy size={18} color={colors.text} />} onPress={copy} />
              </View>
            </View>
          </>
        ) : null}

        {data.is_active ? (
          <>
          <View style={styles.actions}>
            <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Checked in</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{presentCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>of {totalCount}</Text>
            </View>
            <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Ends</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{timeOf(data.end_time)}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {live ? 'Live' : scheduled ? 'Scheduled' : 'Time is up'}
              </Text>
            </View>
          </View>

          <View style={styles.sectionRow}>
            <Text style={[styles.section, { color: colors.text }]}>Latest</Text>
            <TouchableOpacity style={styles.link} onPress={manual} accessibilityRole="button">
              <Text style={[styles.linkText, { color: colors.goldInk }]}>Manual check-in</Text>
            </TouchableOpacity>
          </View>
          <CheckInList rows={rows.slice(0, 5)} />
          </>
        ) : (
          <>
          <View style={styles.summary}>
            <Text style={[styles.rate, { color: colors.text }]}>{rate}%</Text>
            <Text style={[styles.absentName, { color: colors.text }]}>{[data.course_code, data.course_name].filter(Boolean).join(' · ')}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              {[new Date(data.start_time).toDateString().slice(0, 10), timeOf(data.start_time), data.venue_name].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <View style={styles.actions}>
            {[['Present', presentCount], ['Absent', absent.length], ['Flagged', flagged]].map(([label, value]) => (
              <View key={label} style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.absentName, { color: colors.text }]}>How they checked in</Text>
            <View style={styles.bar}>
              {methods.map((m) => (m.value > 0 ? <View key={m.label} style={{ flex: m.value, backgroundColor: m.color }} /> : null))}
            </View>
            <View style={styles.legend}>
              {methods.map((m) => (
                <Text key={m.label} style={[styles.statLabel, { color: colors.textMuted }]}>{m.label} {m.value}</Text>
              ))}
            </View>
          </View>

          {absent.length > 0 ? (
            <>
              <Text style={[styles.section, { color: colors.text }]}>Absent</Text>
              <View>
                {absent.map((s: any) => (
                  <View key={s.id} style={[styles.absent, { borderBottomColor: colors.border }]}>
                    <View style={[styles.avatar, { backgroundColor: colors.goldSoft }]}>
                      <Text style={[styles.initials, { color: colors.goldInk }]}>{initialsOf(s.name || '')}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.absentName, { color: colors.text }]}>{s.name}</Text>
                      <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                        {rateOf.has(String(s.id)) ? `${data.course_code} · ${Math.round(rateOf.get(String(s.id))!)}% overall` : s.matric_number}
                      </Text>
                    </View>
                    <Button title="Mark" variant="secondary" size="sm" fullWidth={false} onPress={manual} accessibilityLabel={`Mark ${s.name}`} />
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <Text style={[styles.section, { color: colors.text }]}>Checked in</Text>
          <CheckInList rows={rows} />
          <Button title="Export CSV" onPress={exportCsv} />
          <Button title="Mark late arrivals" variant="secondary" onPress={manual} />

          </>
        )}

        {data.is_active ? (
          <TouchableOpacity style={styles.end} onPress={() => setEndOpen(true)} accessibilityRole="button">
            <Text style={[styles.endText, { color: colors.error }]}>End session</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      <Modal visible={qrOpen} animationType="slide" onRequestClose={() => setQrOpen(false)}>
        <SafeAreaView style={[styles.container, styles.qr, { backgroundColor: colors.background }]}>
          <Text style={[styles.section, { color: colors.text }]}>Scan to check in</Text>
          <View style={styles.qrCard}>
            <QRCode value={data.qr_code_url || code || ' '} size={260} color="#1B1811" backgroundColor="#FFFFFF" />
          </View>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>Or enter the code</Text>
          <Text style={[styles.qrCode, { color: colors.text }]}>{spaced}</Text>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            {presentCount} of {totalCount} checked in
          </Text>
          <View style={styles.qrDone}>
            <Button title="Done" onPress={() => setQrOpen(false)} />
          </View>
        </SafeAreaView>
      </Modal>

      <Sheet visible={endOpen} title="End this session?" onClose={() => !busy && setEndOpen(false)}>
        <Text style={[styles.sheetText, { color: colors.textSecondary }]}>
          {presentCount} of {totalCount} students are marked present. Nobody can check in after this.
        </Text>
        <View style={[styles.actions, { marginBottom: 16 }]}>
          {[['Present', presentCount], ['Absent', absent.length]].map(([label, value]) => (
            <View key={label} style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>
        {error ? <Text style={[styles.sheetText, { color: colors.error }]} accessibilityRole="alert">{error}</Text> : null}
        <View style={{ gap: 8 }}>
          <Button title="End session" variant="danger" onPress={end} loading={busy} />
          <Button title="Keep open" variant="ghost" size="sm" onPress={() => setEndOpen(false)} disabled={busy} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { paddingHorizontal: 24 },
  body: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 110, gap: 12 },
  hint: { fontSize: 14, textAlign: 'center', fontFamily: Fonts.lexend.regular },
  codeRow: { flexDirection: 'row', gap: 4, justifyContent: 'center', marginVertical: 8 },
  box: { flex: 1, maxWidth: 40, height: 56, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  boxText: { fontSize: 26, fontFamily: Fonts.lexend.extraBold },
  actions: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderWidth: 1, borderRadius: radius.card, padding: 16, alignItems: 'center' },
  statLabel: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  statValue: { fontSize: 28, fontFamily: Fonts.lexend.extraBold },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  section: { fontSize: 18, fontFamily: Fonts.lexend.bold },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 14, fontFamily: Fonts.lexend.semiBold },
  absent: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 13, fontFamily: Fonts.lexend.bold },
  summary: { alignItems: 'center', gap: 2 },
  rate: { fontSize: 48, fontFamily: Fonts.lexend.extraBold },
  card: { borderWidth: 1, borderRadius: radius.card, padding: 16, gap: 10 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' },
  legend: { flexDirection: 'row', justifyContent: 'space-between' },
  absentName: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  end: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  endText: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  qr: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  qrCard: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: radius.hero, marginVertical: 12 },
  qrCode: { fontSize: 34, letterSpacing: 2, fontFamily: Fonts.lexend.extraBold },
  qrDone: { alignSelf: 'stretch', marginTop: 24 },
  sheetText: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, marginBottom: 16 },
});
