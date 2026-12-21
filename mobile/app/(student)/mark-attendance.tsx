import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Linking, ScrollView, Pressable } from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as Clipboard from 'expo-clipboard';
import { MapPin, ShieldCheck, Check, AlertCircle, X } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useAttendanceSession } from '@/hooks/useAttendanceSession';
import { api } from '@/services/api';
import { enrollmentsService } from '@/services/enrollments';
import type { SessionConfig } from '@/utils/attendanceScoring';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Chip';
import { ScreenHeader, goBackOr } from '@/components/ScreenHeader';
import { ManualCheckinHelp } from '@/components/ManualCheckinHelp';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const CODE_LENGTH = 8;
const CAMERA_BG = '#12110D';
const CORNERS = [
  { left: 0, top: 0, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 20 },
  { right: 0, top: 0, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 20 },
  { left: 0, bottom: 0, borderLeftWidth: 4, borderBottomWidth: 4, borderBottomLeftRadius: 20 },
  { right: 0, bottom: 0, borderRightWidth: 4, borderBottomWidth: 4, borderBottomRightRadius: 20 },
];

const friendlyError = (e: any): string => {
  const raw: string = e?.response?.data?.detail || e?.response?.data?.reason || e?.response?.data?.error || '';
  const lower = raw.toLowerCase();
  if (e?.response?.status === 429) return 'Too many attempts. Wait a moment and try again.';
  if (e?.response?.status === 404) return 'That code was not found. Check it and try again.';
  if (/closed|expired|ended|no longer active/.test(lower)) return 'This attendance session has closed. Ask your lecturer if you think this is a mistake.';
  if (/distance|radius|far from venue|geofence|outside area/.test(lower)) return 'You seem to be outside the lecture hall. Move closer and try again.';
  return raw || 'Could not start check-in. Check your connection and try again.';
};

export default function CheckInScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { refreshData } = useAttendance();

  const [mode, setMode] = useState<'code' | 'qr'>(tab === 'qr' ? 'qr' : 'code');
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [locationGranted, setLocationGranted] = useState<boolean | null>(null);
  const [locationBlocked, setLocationBlocked] = useState(false);

  const [code, setCode] = useState('');
  const [fetching, setFetching] = useState(false);
  const [info, setInfo] = useState<any>(null);
  const [config, setConfig] = useState<SessionConfig | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const startedFor = useRef<string | null>(null);
  const scanning = useRef(false);

  const { status, windowProgress, sampleCount, error, startSession, cancelSession } = useAttendanceSession(config);

  useEffect(() => {
    Location.getForegroundPermissionsAsync().then((r) => {
      setLocationGranted(r.granted);
      setLocationBlocked(!r.granted && !r.canAskAgain);
    });
  }, []);

  useEffect(() => {
    if (config && status === 'idle' && startedFor.current !== config.sessionCode) {
      startedFor.current = config.sessionCode;
      startSession();
    }
  }, [config, status, startSession]);

  useEffect(() => {
    if (status === 'submitted') {
      refreshData();
      router.replace({
        pathname: '/(student)/attendance-success',
        params: {
          courseCode: info?.course_code || '',
          courseName: info?.course_name || '',
          location: info?.venue_name || '',
          time: new Date().toISOString(),
        },
      });
    }
  }, [status, info, refreshData, router]);

  const reset = useCallback(() => {
    cancelSession();
    setConfig(null);
    setInfo(null);
    setProblem(null);
    setCode('');
    startedFor.current = null;
    scanning.current = false;
  }, [cancelSession]);

  const requestLocation = async () => {
    const r = await Location.requestForegroundPermissionsAsync();
    setLocationGranted(r.granted);
    setLocationBlocked(!r.granted && !r.canAskAgain);
  };

  const begin = useCallback(
    async (raw: string) => {
      const normalized = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (normalized.length < 6 || fetching) return;
      setFetching(true);
      setProblem(null);
      try {
        const session: any = await api.checkIn.get(normalized);
        try {
          const data: any = await enrollmentsService.list({ course: session.course_id });
          const rows: any[] = data.results ?? (Array.isArray(data) ? data : []);
          if (!rows.some((e) => e.is_active === true)) {
            setProblem(`You are not registered for ${session.course_code || 'this course'}. Register it first, then check in.`);
            setFetching(false);
            scanning.current = false;
            return;
          }
        } catch {
          // the server enforces enrollment on submit
        }
        setInfo(session);
        setConfig({
          sessionId: session.id || session.session_id,
          sessionCode: normalized,
          lecturerCoordinates: {
            lat: session.lecturer_latitude || session.latitude,
            lng: session.lecturer_longitude || session.longitude,
          },
          allowedRadiusMeters: session.allowed_radius || 100,
          requiredPresenceWindowMs: session.required_presence_window || 15000,
          minSamples: session.min_samples || 3,
          strictMode: session.strict_mode || false,
        });
      } catch (e) {
        setProblem(friendlyError(e));
        scanning.current = false;
      } finally {
        setFetching(false);
      }
    },
    [fetching]
  );

  const onCodeChange = (text: string) => {
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
    setCode(cleaned);
    if (problem) setProblem(null);
    if (cleaned.length === CODE_LENGTH) begin(cleaned);
  };

  const onScanned = ({ data }: { data?: string }) => {
    if (scanning.current || status !== 'idle' || fetching || !data) return;
    scanning.current = true;
    let value = data.trim();
    if (value.includes('/check-in/')) value = value.split('/check-in/')[1].split(/[?#/]/)[0];
    begin(value);
  };

  const switchMode = async (next: 'code' | 'qr') => {
    setMode(next);
    setProblem(null);
    if (next === 'qr' && !cameraPermission?.granted) await requestCameraPermission();
  };

  const verifying = status === 'collecting' || status === 'processing';
  const failed = status === 'rejected' || status === 'error';

  const helpSheet = <ManualCheckinHelp visible={help} onClose={() => setHelp(false)} />;

  if (locationGranted === false) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.headerPad}>
          <ScreenHeader title="Check in" fallback="/(student)" />
        </View>
        <View style={styles.centerBody}>
          <View style={[styles.iconCircle, { backgroundColor: colors.goldSoft }]}>
            <MapPin size={32} color={colors.goldInk} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Allow location to check in</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Presently confirms you are in the lecture hall when you check in.
          </Text>
          <View style={[styles.bullets, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {['Checked only when you tap check in', 'Never tracked in the background'].map((line) => (
              <View key={line} style={styles.bullet}>
                <ShieldCheck size={20} color={colors.success} />
                <Text style={[styles.bulletText, { color: colors.text }]}>{line}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.footer}>
          {locationBlocked ? (
            <Button title="Open settings" onPress={() => (Platform.OS === 'ios' ? Linking.openURL('app-settings:') : Linking.openSettings())} />
          ) : (
            <Button title="Allow location" onPress={requestLocation} />
          )}
          <Button title="Not now" variant="ghost" size="sm" onPress={() => router.replace('/(student)')} />
        </View>
      </SafeAreaView>
    );
  }

  if (verifying || fetching || (config && status === 'idle' && !failed)) {
    const steps = [
      { label: info?.course_code ? `Session found: ${info.course_code}` : 'Finding the session', done: !!info },
      { label: 'Location signal is good', done: status === 'processing' },
      { label: 'Confirming your check-in', done: false },
    ];
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerBody}>
          <View style={[styles.iconCircle, { backgroundColor: colors.goldSoft }]}>
            <MapPin size={32} color={colors.goldInk} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>
            Checking you are in {info?.venue_name || 'the hall'}
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>Keep the app open. This takes a few seconds.</Text>
          <View style={[styles.track, { backgroundColor: colors.border }]}>
            <View style={[styles.trackFill, { backgroundColor: colors.primary, width: `${Math.max(4, Math.round(windowProgress))}%` }]} />
          </View>
          <View style={styles.steps}>
            {steps.map((s, i) => {
              const current = !s.done && (i === 0 || steps[i - 1].done);
              return (
                <View key={i} style={styles.step}>
                  <View style={[styles.stepDot, { backgroundColor: s.done ? colors.success : current ? colors.primary : colors.border }]}>
                    {s.done ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                  <Text style={[styles.stepText, { color: s.done || current ? colors.text : colors.textMuted }]}>
                    {s.label}
                    {i === 1 && sampleCount > 0 ? ` (${sampleCount} readings)` : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
        <View style={styles.footer}>
          <Button title="Cancel" variant="secondary" onPress={reset} />
        </View>
      </SafeAreaView>
    );
  }

  if (failed) {
    const outOfRange = status === 'rejected' || /area|distance|outside|radius/i.test(error || '');
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.headerPad}>
          <ScreenHeader title="Check in" onBack={reset} />
        </View>
        <View style={styles.centerBody}>
          <View style={[styles.iconCircle, { backgroundColor: colors.warningBg }]}>
            <AlertCircle size={32} color={colors.warning} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>
            {outOfRange ? 'You are not in the hall yet' : 'Could not verify you'}
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {error || 'Move closer to the front, keep the app open, and try again.'}
          </Text>
          <Text style={[styles.tip, { color: colors.textMuted, backgroundColor: colors.surfaceMuted }]}>
            Weak GPS inside a building? Stand near a window or doorway for a few seconds, then retry.
          </Text>
        </View>
        <View style={styles.footer}>
          <Button title="Try again" onPress={reset} />
          <Button title="Ask lecturer for manual check-in" variant="ghost" size="sm" onPress={() => setHelp(true)} />
        </View>
        {helpSheet}
      </SafeAreaView>
    );
  }

  if (status === 'queued') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerBody}>
          <View style={[styles.iconCircle, { backgroundColor: colors.warningBg }]}>
            <Check size={32} color={colors.warning} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Saved for later</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            You are offline. Your check-in is saved and will be sent as soon as you are back online.
          </Text>
        </View>
        <View style={styles.footer}>
          <Button title="Done" onPress={() => router.replace('/(student)')} />
        </View>
      </SafeAreaView>
    );
  }

  const grouped = (i: number) => (i === 4 ? { marginLeft: 8 } : null);
  const dark = mode === 'qr';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: dark ? CAMERA_BG : colors.background }]}>
      <View style={styles.headerPad}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.close}
            onPress={() => goBackOr(router, '/(student)')}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <X size={22} color={dark ? '#FBF9F4' : colors.text} />
          </TouchableOpacity>
          <Text style={[styles.topTitle, { color: dark ? '#FBF9F4' : colors.text }]} accessibilityRole="header">
            Check in
          </Text>
          <View style={styles.close} />
        </View>
        <Segmented
          options={[
            { value: 'code', label: 'Code' },
            { value: 'qr', label: 'Scan QR' },
          ]}
          value={mode}
          onChange={switchMode}
        />
      </View>

      {mode === 'code' ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.codeBody} keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: colors.text }]}>Enter the {CODE_LENGTH}-character code</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>Your lecturer shows it on screen in class.</Text>
            <Pressable onPress={() => inputRef.current?.focus()} style={styles.codeRow} accessibilityLabel="Session code input">
              {Array.from({ length: CODE_LENGTH }).map((_, i) => {
                const active = i === Math.min(code.length, CODE_LENGTH - 1);
                return (
                  <View
                    key={i}
                    style={[
                      styles.box,
                      grouped(i),
                      {
                        backgroundColor: colors.surface,
                        borderColor: problem ? colors.error : active ? colors.primary : colors.border,
                        borderWidth: active || problem ? 2 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.boxText, { color: colors.text }]}>{code[i] ?? ''}</Text>
                  </View>
                );
              })}
            </Pressable>
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={onCodeChange}
              autoFocus
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={CODE_LENGTH}
              style={styles.hiddenInput}
              caretHidden
            />
            {problem ? (
              <View style={[styles.problem, { backgroundColor: colors.errorBg }]} accessibilityRole="alert">
                <Text style={[styles.problemText, { color: colors.error }]}>{problem}</Text>
                {problem.includes('not registered') ? (
                  <TouchableOpacity style={styles.textLink} onPress={() => router.push('/(student)/courses/register')} accessibilityRole="button">
                    <Text style={[styles.problemLinkText, { color: colors.error }]}>Register courses</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <Text style={[styles.hint, { color: colors.textMuted }]}>We check your location after the last character.</Text>
            )}
            <TouchableOpacity
              style={styles.textLink}
              onPress={async () => onCodeChange(await Clipboard.getStringAsync())}
              accessibilityRole="button"
            >
              <Text style={[styles.textLinkText, { color: colors.goldInk }]}>Paste code</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.textLink} onPress={() => setHelp(true)} accessibilityRole="button">
              <Text style={[styles.textLinkText, { color: colors.goldInk }]}>Code not working? Ask for manual check-in</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={styles.scanBody}>
          {cameraPermission?.granted ? (
            <View style={styles.frame}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={onScanned}
              />
              {CORNERS.map((corner, i) => (
                <View key={i} style={[styles.corner, corner, { borderColor: colors.primary }]} />
              ))}
            </View>
          ) : (
            <Button title="Allow camera" onPress={requestCameraPermission} fullWidth={false} />
          )}
          <Text style={[styles.scanHint, problem ? { color: '#FEE2E2' } : null]} accessibilityRole={problem ? 'alert' : 'text'}>
            {problem || "Point your camera at the QR code on your lecturer's screen."}
          </Text>
          <TouchableOpacity style={styles.codeInstead} onPress={() => switchMode('code')} accessibilityRole="button">
            <Text style={styles.codeInsteadText}>Enter code instead</Text>
          </TouchableOpacity>
        </View>
      )}
      {helpSheet}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerPad: { paddingHorizontal: 24, paddingBottom: 8 },
  topBar: { flexDirection: 'row', alignItems: 'center', height: 56 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: Fonts.lexend.bold },
  centerBody: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, gap: 12 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 22, lineHeight: 28, fontFamily: Fonts.lexend.bold, textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, textAlign: 'center' },
  tip: { alignSelf: 'stretch', marginTop: 12, padding: 14, borderRadius: radius.field, fontSize: 13, lineHeight: 20, fontFamily: Fonts.lexend.regular },
  bullets: { alignSelf: 'stretch', gap: 14, marginTop: 12, padding: 16, borderWidth: 1, borderRadius: radius.card },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bulletText: { flex: 1, fontSize: 14, fontFamily: Fonts.lexend.medium },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
  track: { height: 8, borderRadius: radius.pill, alignSelf: 'stretch', overflow: 'hidden', marginTop: 16 },
  trackFill: { height: 8, borderRadius: radius.pill },
  steps: { alignSelf: 'stretch', gap: 14, marginTop: 24 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  codeBody: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24, gap: 8, alignItems: 'center' },
  codeRow: { flexDirection: 'row', gap: 4, marginTop: 20, marginBottom: 8, alignSelf: 'stretch', justifyContent: 'center' },
  box: { flex: 1, maxWidth: 40, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  boxText: { fontSize: 22, fontFamily: Fonts.lexend.bold },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  hint: { fontSize: 13, textAlign: 'center', fontFamily: Fonts.lexend.regular },
  problem: { alignSelf: 'stretch', padding: 12, borderRadius: 12, gap: 4 },
  problemText: { fontSize: 14, lineHeight: 20, fontFamily: Fonts.lexend.medium },
  problemLinkText: { fontSize: 14, fontFamily: Fonts.lexend.bold, textDecorationLine: 'underline' },
  textLink: { minHeight: 44, justifyContent: 'center' },
  textLinkText: { fontSize: 14, textAlign: 'center', fontFamily: Fonts.lexend.semiBold },
  scanBody: { flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 48, paddingBottom: 24, gap: 36 },
  frame: { width: 252, height: 252, borderRadius: 20, overflow: 'hidden' },
  corner: { position: 'absolute', width: 52, height: 52 },
  scanHint: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: '#D9D2BD', fontFamily: Fonts.lexend.regular },
  codeInstead: { marginTop: 'auto', alignSelf: 'stretch', height: 56, borderRadius: radius.pill, borderWidth: 1, borderColor: '#363223', backgroundColor: '#26221A', alignItems: 'center', justifyContent: 'center' },
  codeInsteadText: { fontSize: 16, color: '#FBF9F4', fontFamily: Fonts.lexend.bold },
});
