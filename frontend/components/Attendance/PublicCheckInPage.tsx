import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { MapPin, CheckCircle2, AlertCircle, Clock, Loader2, ArrowRight, UserPlus } from 'lucide-react';
import { Button } from '../Button';
import { useCurrentUser } from '../../hooks/useAuth';
import { sessionApi, courseApi, type CheckInData } from '../../services/api/attendance';
import CourseIcon from '../Course/CourseIcon';
import { toast } from 'sonner';
import { geolocationService, getAttendancePayload } from '../../services/geolocation';
import { SEO } from '../SEO';
import { ensureAccessToken } from '../../services/api/client';

const CHECKIN_INTENT_KEY = 'pending_checkin_intent';
const AUTO_CHECKIN_KEY = 'pending_auto_checkin';

type CheckInIntent = {
  sessionCode: string;
  courseId?: number;
  autoCheckIn?: boolean;
  createdAt: number;
};

export const PublicCheckInPage: React.FC = () => {
  const { sessionCode } = useParams<{ sessionCode: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: user, isLoading: authLoading } = useCurrentUser();

  // Normalize API URL (remove trailing slash)
  const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '');

  // State
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEnrolled, setIsEnrolled] = useState<boolean | null>(null);

  // Registration Timer State
  const [showEnrollPrompt, setShowEnrollPrompt] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [autoEnrolling, setAutoEnrolling] = useState(false);
  const [autoCheckInTriggered, setAutoCheckInTriggered] = useState(false);

  const readIntent = (): CheckInIntent | null => {
    try {
      const raw = localStorage.getItem(CHECKIN_INTENT_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as CheckInIntent;
    } catch {
      return null;
    }
  };

  const saveIntent = (payload: CheckInIntent) => {
    localStorage.setItem(CHECKIN_INTENT_KEY, JSON.stringify(payload));
  };

  const clearIntent = () => {
    localStorage.removeItem(CHECKIN_INTENT_KEY);
    localStorage.removeItem(AUTO_CHECKIN_KEY);
  };

  // 1. Fetch Session Details & Check Enrollment
  const fetchSessionData = useCallback(async () => {
    if (!sessionCode) return;

    // Check if user is logged in
    if (!user && !authLoading) {
      localStorage.setItem('pending_checkin', sessionCode);
      saveIntent({ sessionCode, autoCheckIn: true, createdAt: Date.now() });

      const loginUrl = `/login?redirect_to=${encodeURIComponent(`/check-in/${sessionCode}`)}&message=${encodeURIComponent('Please log in to mark attendance.')}`;
      navigate(loginUrl, { replace: true });
      return;
    }

    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Using the public endpoint which returns session details
      const accessToken = await ensureAccessToken();
      const response = await fetch(`${API_URL}/check-in/${sessionCode}/`, {
        headers: accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}
      });

      if (response.status === 401) {
        localStorage.setItem('pending_checkin', sessionCode);
        saveIntent({ sessionCode, autoCheckIn: true, createdAt: Date.now() });
        const loginUrl = `/login?redirect_to=${encodeURIComponent(`/check-in/${sessionCode}`)}&message=${encodeURIComponent('Your session has expired. Please log in again.')}`;
        navigate(loginUrl, { replace: true });
        return;
      }

      if (response.status === 403) {
        setError('You are not authorized to view this session. Check if you are logged in with the correct account.');
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to fetch session');

      setSession(data.session);
      saveIntent({
        sessionCode,
        courseId: data.session.course,
        autoCheckIn: true,
        createdAt: Date.now(),
      });

      // Clear pending checkin if we've successfully reached the intended session
      if (localStorage.getItem('pending_checkin') === sessionCode) {
        localStorage.removeItem('pending_checkin');
      }

      // Check if user is a student
      if (user.role !== 'STUDENT' && user.role !== 'CLASS_REP') {
        setError('Only students can mark attendance. You are logged in as a ' + user.role.toLowerCase() + '.');
        return;
      }

      // Check if user is enrolled in the course
      try {
        const enrollments = await courseApi.getAllEnrollments({
          student: user.id,
          course: data.session.course
        });
        const enrolled = enrollments.length > 0 && enrollments[0].is_active;
        setIsEnrolled(enrolled);

        if (!enrolled) {
          setShowEnrollPrompt(true);
          setError('You are not enrolled in this course, so you cannot check in yet. Enroll first to continue.');
        }
      } catch (err) {
        console.error('Error checking enrollment:', err);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sessionCode, user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading) {
      fetchSessionData();
    }
  }, [authLoading, fetchSessionData]);

  // 2. Handle 10s Countdown for Enrollment
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (showEnrollPrompt && countdown > 0 && !autoEnrolling) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (showEnrollPrompt && countdown === 0 && !autoEnrolling) {
      handleEnroll();
    }
    return () => clearInterval(timer);
  }, [showEnrollPrompt, countdown, autoEnrolling]);

  const handleEnroll = async () => {
    if (!session || autoEnrolling) return;

    try {
      setAutoEnrolling(true);
      toast.info('Automatically enrolling you in the course...');

      const accessToken = await ensureAccessToken();
      const response = await fetch(`${API_URL}/course-enrollments/enroll/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {})
        },
        body: JSON.stringify({ course_id: session.course })
      });

      if (!response.ok) throw new Error('Enrollment failed');

      setIsEnrolled(true);
      setShowEnrollPrompt(false);
      setError(null);
      toast.success('Successfully enrolled in the course');

      // Proceed to check-in automatically
      performCheckIn();
    } catch (err) {
      toast.error('Failed to auto-enroll. Please try again.');
      setAutoEnrolling(false);
    }
  };

  const openCourseRegistration = () => {
    if (!session || !sessionCode) return;

    saveIntent({
      sessionCode,
      courseId: session.course,
      autoCheckIn: true,
      createdAt: Date.now(),
    });
    localStorage.setItem(AUTO_CHECKIN_KEY, sessionCode);

    const params = new URLSearchParams({
      source: 'checkin',
      sessionCode,
      auto_checkin: '1',
      courseId: String(session.course),
      courseCode: session.course_code || '',
    });
    navigate(`/dashboard/courses?${params.toString()}`);
  };

  // 3. Perform Check-in (with Location Verification)
  const performCheckIn = async () => {
    if (!session || !sessionCode) return;

    try {
      console.info('[attendance] check-in start', { sessionId: session.id, sessionCode, userId: user?.id });
      setCheckingIn(true);
      setError(null);

      // Collect full anti-cheat payload; fall back to basic position if pipeline fails
      let checkInData: CheckInData;
      try {
        const payload = await getAttendancePayload();
        checkInData = {
          latitude: payload.latitude,
          longitude: payload.longitude,
          accuracy: payload.accuracy,
          visitorId: payload.visitorId,
          webglRenderer: payload.webglRenderer,
          ipCity: payload.ipCity,
          ipLocation: payload.ipLocation,
          motionDetected: payload.motionDetected,
          sampleCount: payload.sampleCount,
          isStaticGPS: payload.isStaticGPS,
          isDesktop: payload.isDesktop,
        };
      } catch {
        // Full pipeline failed (e.g. GPS timeout) — fall back to basic position
        const position = await geolocationService.getCurrentPosition();
        checkInData = {
          latitude: position.latitude,
          longitude: position.longitude,
          accuracy: position.accuracy,
          samples: [{
            latitude: position.latitude,
            longitude: position.longitude,
            accuracy: position.accuracy,
            timestamp: position.timestamp,
          }],
        };
      }

      const result = await sessionApi.checkIn(session.id, checkInData);
      console.info('[attendance] check-in success', { sessionId: session.id, status: result.status });

      toast.success('Attendance marked successfully!', {
        description: `Status: ${result.status}`
      });
      clearIntent();

      // Success - redirect to dashboard after a short delay
      setTimeout(() => navigate('/dashboard'), 2000);

    } catch (err: any) {
      console.error('[attendance] check-in failed', {
        sessionId: session?.id,
        sessionCode,
        status: err?.response?.status,
        payload: err?.response?.data,
        message: err?.message,
      });
      const rawMsg = err.response?.data?.error || err.message || 'Check-in failed';
      const status = err.response?.status;
      let userFriendlyMsg = rawMsg;

      // Specialized messaging per requirements
      if (status === 429) {
        userFriendlyMsg = 'Too many check-in attempts. Please wait a moment and try again.';
      } else if (rawMsg.toLowerCase().includes('distance') || rawMsg.toLowerCase().includes('radius') || rawMsg.toLowerCase().includes('far from venue') || rawMsg.toLowerCase().includes('outside geofence') || rawMsg.toLowerCase().includes('outside area')) {
        userFriendlyMsg = 'Be in class and try again';
      } else if (rawMsg.toLowerCase().includes('closed') || rawMsg.toLowerCase().includes('expired') || rawMsg.toLowerCase().includes('ended') || rawMsg.toLowerCase().includes('no longer active')) {
        userFriendlyMsg = 'Attendance session has closed, ask your lecturer for more information';
      }

      if (status === 403 || rawMsg.toLowerCase().includes('not enrolled')) {
        setIsEnrolled(false);
        setShowEnrollPrompt(true);
        setError('Enrollment Required: You must be registered for this course to check in.');
      } else if (status === 401) {
        localStorage.setItem('pending_checkin', sessionCode);
        navigate(`/login?redirect_to=${encodeURIComponent(`/check-in/${sessionCode}`)}&message=Session expired. Please log in.`);
      } else {
        setError(userFriendlyMsg);
        toast.error('Check-in Failed', { description: userFriendlyMsg });
      }
    } finally {
      setCheckingIn(false);
    }
  };

  useEffect(() => {
    if (!sessionCode || !session || !user || !isEnrolled || checkingIn || autoCheckInTriggered) return;

    const query = new URLSearchParams(location.search);
    const shouldAutoFromQuery = query.get('auto_checkin') === '1';
    const shouldAutoFromStorage = localStorage.getItem(AUTO_CHECKIN_KEY) === sessionCode;
    const intent = readIntent();
    const matchesIntent = intent?.sessionCode === sessionCode && intent?.autoCheckIn;

    if (sessionCode && (shouldAutoFromQuery || shouldAutoFromStorage || matchesIntent)) {
      setAutoCheckInTriggered(true);
      setError(null);
      void performCheckIn();
    }
  }, [sessionCode, session, user, isEnrolled, checkingIn, autoCheckInTriggered, location.search]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-textMuted font-medium">Preparing attendance check-in...</p>
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-red-500/10 p-6 rounded-full text-red-500 mb-6">
          <AlertCircle size={48} />
        </div>
        <h2 className="font-headline text-2xl font-bold text-text mb-2">Invalid Session</h2>
        <p className="text-textMuted mb-8 max-w-md">{error}</p>
        <Button onClick={() => navigate('/dashboard')} variant="secondary">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  // If loading failed but we don't have error, show generic error
  if (!loading && !session && !authLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-red-500/10 p-6 rounded-full text-red-500 mb-6">
          <AlertCircle size={48} />
        </div>
        <h2 className="font-headline text-2xl font-bold text-text mb-2">Session Not Found</h2>
        <p className="text-textMuted mb-8 max-w-md">
          The attendance session you're trying to access could not be found or is no longer available.
        </p>
        <div className="flex gap-3">
          <Button onClick={() => navigate('/dashboard')} variant="secondary">
            Back to Dashboard
          </Button>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const sessionTitle = session
    ? `${session.course_code} – ${session.course_name} | Attendance Check-In`
    : 'Attendance Check-In | Presently';
  const sessionDescription = session
    ? `Mark your attendance for ${session.course_name} (${session.course_code})${session.lecturer_name ? ` — ${session.lecturer_name}` : ''}${session.venue_name ? ` at ${session.venue_name}` : ''}. Powered by Presently.`
    : 'Mark your attendance for this session. Powered by Presently.';
  const sessionUrl = `https://www.getpresently.com.ng/check-in/${sessionCode ?? ''}`;

  return (
    <>
      <SEO
        title={sessionTitle}
        description={sessionDescription}
        url={sessionUrl}
        noIndex
      />
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

        <div className="w-full max-w-lg bg-background border border-outline rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-500">
          {/* Course Header */}
          <div className="p-8 border-b border-outline bg-surface/30">
            <div className="flex items-center gap-4 mb-4">
              <CourseIcon
                title={session?.course_name || ''}
                code={session?.course_code || ''}
                className="w-14 h-14"
              />
              <div>
                <div className="text-xs font-bold text-primary uppercase tracking-widest mb-1">{session?.course_code}</div>
                <h1 className="font-headline text-xl font-bold text-text">{session?.course_name}</h1>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="flex items-center gap-2 text-sm text-textMuted">
                <Clock size={16} className="text-textMuted" />
                <span>Ends at {session && new Date(session.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-textMuted justify-end">
                <MapPin size={16} className="text-textMuted" />
                <span>{session?.venue_name}</span>
              </div>
            </div>
          </div>

          <div className="p-8 space-y-6">
            {showEnrollPrompt ? (
              <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 text-center space-y-4 animate-in slide-in-from-bottom-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary relative">
                    <UserPlus size={32} />
                    <div className="absolute -top-1 -right-1 bg-primary text-black text-xs font-black w-6 h-6 rounded-full flex items-center justify-center border-outline border-black">
                      {countdown}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="font-headline font-bold text-text text-lg">Not Registered for Course</h3>
                  <p className="text-textMuted text-sm">You are not enrolled in this course, so check-in is blocked until you enroll.</p>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <Button className="w-full h-12" onClick={handleEnroll} isLoading={autoEnrolling}>
                    Register & Continue
                  </Button>
                  <Button className="w-full h-12" onClick={openCourseRegistration} variant="secondary" disabled={autoEnrolling}>
                    Open Course Registration
                  </Button>
                  <p className="text-[10px] text-textMuted uppercase font-bold tracking-widest">
                    Auto-registering in {countdown} seconds...
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-surface/50 border border-outline flex items-start gap-4">
                    <div className={`p-2 rounded-lg ${checkingIn ? 'bg-surfaceHigh' : 'bg-green-500/10 text-green-500'}`}>
                      <MapPin size={20} />
                    </div>
                    <div>
                      <h4 className="font-headline text-sm font-bold text-text">Location Verification</h4>
                      <p className="text-xs text-textMuted mt-1">We'll verify you are within {session?.location_radius}m of the venue.</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-surface/50 border border-outline flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h4 className="font-headline text-sm font-bold text-text">Identity Verified</h4>
                      <p className="text-xs text-textMuted mt-1">Marking attendance as <span className="text-textMuted font-medium">{user?.full_name}</span></p>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm">
                    <AlertCircle size={18} className="flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button
                  className="w-full h-14 text-lg font-bold rounded-2xl shadow-xl shadow-primary/10"
                  onClick={performCheckIn}
                  isLoading={checkingIn}
                  disabled={!isEnrolled || checkingIn}
                >
                  Mark Attendance <ArrowRight className="ml-2" />
                </Button>
              </>
            )}
          </div>
        </div>

        <p className="mt-8 text-textMuted text-sm font-medium">
          Powered by <span className="text-textMuted">Presently Smart Attendance</span>
        </p>
      </div>
    </>
  );
};
