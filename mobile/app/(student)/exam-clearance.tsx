import { View, Text, ScrollView, ActivityIndicator, Linking, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/services/api';
import { useTheme } from '@/hooks/useTheme';
import { Ring, ProgressBar, ATTENDANCE_LIMIT } from '@/components/Meter';
import { StatusPill } from '@/components/Chip';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

export default function ExamClearanceScreen() {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [rows, setRows] = useState<any[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data: any = await api.examClearance.list();
        setRows(Array.isArray(data) ? data : data.results || []);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const certificate = async (id: string) => {
    setBusyId(id);
    setMessage(null);
    try {
      const resp: any = await api.examClearance.getCertificate(id);
      if (resp?.url) Linking.openURL(resp.url);
      else setMessage('Your certificate is still being prepared. Check back shortly.');
    } catch {
      setMessage('Could not get the certificate. Try again.');
    } finally {
      setBusyId(null);
    }
  };

  const average = rows.length ? rows.reduce((n, c) => n + (c.attendance_percentage || 0), 0) / rows.length : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title="" fallback="/(student)/analytics" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32, gap: 16 }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.text }]}>Exam clearance</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          You need at least {ATTENDANCE_LIMIT}% attendance in a course to sit its exam.
        </Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
        ) : failed ? (
          <EmptyState title="Could not load clearance" message="Check your connection and try again." />
        ) : rows.length === 0 ? (
          <EmptyState title="Nothing to show yet" message="Clearance appears once you have registered courses and attended classes." />
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
              <Ring percent={average} size={88} />
              <Text style={[styles.cardTitle, { color: colors.text, flex: 1 }]}>Average across {rows.length} courses</Text>
            </View>
            {message ? <Text style={[styles.message, { color: colors.warning }]}>{message}</Text> : null}
            {rows.map((c, i) => {
              const pct = Math.round(c.attendance_percentage || 0);
              const cleared = c.status === 'CLEARED' || pct >= ATTENDANCE_LIMIT;
              return (
                <View key={c.id ?? i} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 12 }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.code, { color: colors.text }]}>{c.course_code}</Text>
                      <Text style={[styles.name, { color: colors.textSecondary }]} numberOfLines={1}>
                        {c.course_name}
                      </Text>
                    </View>
                    <StatusPill label={cleared ? 'Cleared' : 'Not cleared'} tone={cleared ? 'success' : 'warning'} />
                  </View>
                  <ProgressBar percent={pct} warn={!cleared} />
                  <Text style={[styles.name, { color: colors.textMuted }]}>{pct}% attendance</Text>
                  {cleared && c.id ? (
                    <Button title="Get certificate" variant="outline" size="sm" onPress={() => certificate(String(c.id))} loading={busyId === String(c.id)} />
                  ) : null}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold },
  sub: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16 },
  cardTitle: { fontSize: 16, fontFamily: Fonts.lexend.bold },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  code: { fontSize: 16, fontFamily: Fonts.lexend.bold },
  name: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  message: { fontSize: 14, fontFamily: Fonts.lexend.medium },
});
