import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Linking, ScrollView, Pressable } from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as Clipboard from 'expo-clipboard';
import { MapPin, ShieldCheck, Check, AlertCircle, Clipboard as PasteIcon } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAttendance } from '@/contexts/AttendanceContext';
import { useAttendanceSession } from '@/hooks/useAttendanceSession';
import { api } from '@/services/api';
import { enrollmentsService } from '@/services/enrollments';
import type { SessionConfig } from '@/utils/attendanceScoring';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const CODE_LENGTH = 8;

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

  if (locationGranted === false) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ScreenHeader title="" fallback="/(student)" />
        <View style={styles.centerBody}>
          <View style={[styles.iconCircle, { backgroundColor: colors.goldSoft }]}>
            <MapPin size={32} color={colors.goldInk} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Allow location to check in</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            We confirm you are in the lecture hall for a few seconds when you check in. We never track you in the background.
          </Text>
          <View style={styles.bullets}>
            <View style={styles.bullet}>
              <ShieldCheck size={18} color={colors.success} />
              <Text style={[styles.bulletText, { color: colors.text }]}>Only while you check in</Text>
            </View>
            <View style={styles.bullet}>
              <ShieldCheck size={18} color={colors.success} />
              <Text style={[styles.bulletText, { color: colors.text }]}>Used only for attendance</Text>
            </View>
          </View>
        </View>
        <View style={styles.footer}>
          {locationBlocked ? (
            <Button title="Open settings" onPress={() => (Platform.OS === 'ios' ? Linking.openURL('app-settings:') : Linking.openSettings())} />
          ) : (
            <Button title="Allow location" onPress={requestLocation} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (verifying || fetching || (config && status === 'idle' && !failed)) {
    const steps = [
      { label: 'Code accepted', done: true },
      { label: 'Checking your location', done: status === 'processing' },
      { label: 'Recording attendance', done: false },
    ];
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerBody}>
          <Text style={[styles.codeTag, { color: colors.goldInk }]}>{info?.course_code}</Text>
          <Text style={[styles.title, { color: colors.text }]}>Stay where you are</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {status === 'collecting'
              ? `Verifying your location, ${Math.round(windowProgress)}% done.`
              : 'Almost done.'}
          </Text>
          <View style={[styles.track, { backgroundColor: colors.border }]}>
            <View style={[styles.trackFill, { backgroundColor: colors.primary, width: `${Math.max(4, Math.round(windowProgress))}%` }]} />
          </View>
          <View style={styles.steps}>
            {steps.map((s, i) => {
              const current = !s.done && (i === 0 || steps[i - 1].done);
              return (
                <View key={s.label} style={styles.step}>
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
          <Button title="Cancel" variant="outline" onPress={reset} />
        </View>
      </SafeAreaView>
    );
  }

  if (failed) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerBody}>
          <View style={[styles.iconCircle, { backgroundColor: colors.errorBg }]}>
            <AlertCircle size={32} color={colors.error} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Could not verify you</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {error || 'We could not confirm you are in the lecture hall. Move closer to the front, keep the app open, and try again.'}
          </Text>
        </View>
        <View style={styles.footer}>
          <Button title="Try again" onPress={reset} />
          <Button title="Back to home" variant="ghost" size="sm" onPress={() => router.replace('/(student)')} />
        </View>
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

  const grouped = (i: number) => (i === 4 ? { marginLeft: 12 } : null);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Check in" fallback="/(student)" />
      <View style={styles.toggle}>
        <Segmented
          options={[
            { value: 'code', label: 'Enter code' },
            { value: 'qr', label: 'Scan QR' },
          ]}
          value={mode}
          onChange={switchMode}
        />
      </View>

      {mode === 'code' ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.codeBody} keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: colors.text }]}>Enter the 8-character code</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>Your lecturer shows it on the board or shares it in class.</Text>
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
              autoFocus={mode === 'code'}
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
                  <TouchableOpacity style={styles.problemLink} onPress={() => router.push('/(student)/courses/register')} accessibilityRole="button">
                    <Text style={[styles.problemLinkText, { color: colors.error }]}>Register courses</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
            <TouchableOpacity
              style={styles.paste}
              onPress={async () => onCodeChange(await Clipboard.getStringAsync())}
              accessibilityRole="button"
            >
              <PasteIcon size={18} color={colors.goldInk} />
              <Text style={[styles.pasteText, { color: colors.goldInk }]}>Paste code</Text>
            </TouchableOpacity>
          </ScrollView>
          <View style={styles.footer}>
            <Button title="Check in" onPress={() => begin(code)} disabled={code.length < 6} loading={fetching} />
          </View>
        </KeyboardAvoidingView>
      ) : (
        <View style={styles.scanBody}>
          {cameraPermission?.granted ? (
            <View style={styles.cameraWrap}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={onScanned}
              />
              <View style={[styles.frame, { borderColor: colors.primary }]} />
            </View>
          ) : (
            <View style={styles.centerBody}>
              <Text style={[styles.title, { color: colors.text }]}>Camera access needed</Text>
              <Text style={[styles.body, { color: colors.textSecondary }]}>Allow the camera to scan the QR code, or enter the code instead.</Text>
              <Button title="Allow camera" onPress={requestCameraPermission} />
            </View>
          )}
          {problem ? (
            <View style={[styles.problem, { backgroundColor: colors.errorBg, marginHorizontal: 24 }]} accessibilityRole="alert">
              <Text style={[styles.problemText, { color: colors.error }]}>{problem}</Text>
            </View>
          ) : (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>Point the camera at the QR code on your lecturer's screen.</Text>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toggle: { paddingHorizontal: 24, paddingBottom: 8 },
  centerBody: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, gap: 12 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 24, lineHeight: 30, letterSpacing: -0.4, fontFamily: Fonts.lexend.extraBold, textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular, textAlign: 'center' },
  codeTag: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  bullets: { gap: 10, marginTop: 8 },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bulletText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
  track: { height: 8, borderRadius: radius.pill, alignSelf: 'stretch', overflow: 'hidden', marginTop: 16 },
  trackFill: { height: 8, borderRadius: radius.pill },
  steps: { alignSelf: 'stretch', gap: 14, marginTop: 24 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 15, fontFamily: Fonts.lexend.medium },
  codeBody: { paddingHorizontal: 24, paddingTop: 16, gap: 12, alignItems: 'center' },
  codeRow: { flexDirection: 'row', gap: 6, marginTop: 20 },
  box: { width: 38, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  boxText: { fontSize: 22, fontFamily: Fonts.lexend.bold },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  problem: { alignSelf: 'stretch', padding: 12, borderRadius: 12, gap: 4 },
  problemText: { fontSize: 14, lineHeight: 20, fontFamily: Fonts.lexend.medium },
  problemLink: { minHeight: 44, justifyContent: 'center' },
  problemLinkText: { fontSize: 14, fontFamily: Fonts.lexend.bold, textDecorationLine: 'underline' },
  paste: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  pasteText: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  scanBody: { flex: 1, gap: 16, paddingBottom: 24 },
  cameraWrap: { flex: 1, marginHorizontal: 24, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' },
  frame: { width: 220, height: 220, borderRadius: 24, borderWidth: 3 },
  hint: { textAlign: 'center', fontSize: 14, paddingHorizontal: 32, fontFamily: Fonts.lexend.regular },
});
