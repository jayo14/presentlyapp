import React from 'react';
import { Link } from 'react-router-dom';
import {
  Settings, Bell, HelpCircle, LogOut, ChevronRight, Loader, BookOpen, Calendar, Mail, Phone,
  Building2, Layers, GraduationCap, Camera, FileText, Upload, Hash, Clock, TrendingUp, Award, Users,
} from 'lucide-react';
import { dashboardApi } from '../../services/api/dashboard';
import { useCurrentUser, useLogout } from '../../hooks/useAuth';
import { useAvatarUpload } from '../../hooks/useAvatarUpload';
import { UserRole } from '../../types';
import { SEO } from '../SEO';
import { toast } from 'sonner';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../services/api/queryClient';
import { studentApi } from '../../services/api/student';

interface ProfilePageProps {
  userRole?: UserRole;
  userName?: string;
  onLogout?: () => void;
}

const fontDisplay = "font-['Fraunces']";
const card = 'rounded-[1.75rem] border border-outline bg-surface';
const eyebrow = 'text-[12px] font-extrabold uppercase tracking-[0.1em] text-textMuted';

const roleLabel = (role: UserRole) => {
  switch (role) {
    case UserRole.LECTURER:
      return 'Lecturer';
    case UserRole.STUDENT:
      return 'Student';
    default:
      return String(role).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  }
};

interface DetailRowProps {
  icon: React.ElementType;
  label: string;
  value?: string | null;
}

const DetailRow: React.FC<DetailRowProps> = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-4 py-4">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black/[0.05] dark:bg-white/[0.08]" aria-hidden="true">
      <Icon size={19} />
    </span>
    <div className="min-w-0 flex-1">
      <dt className={eyebrow}>{label}</dt>
      <dd className={`truncate text-[15px] font-semibold ${value ? '' : 'text-textMuted'}`}>{value || 'Not added'}</dd>
    </div>
  </div>
);

export const ProfilePage: React.FC<ProfilePageProps> = ({
  userRole: propUserRole,
  userName: propUserName,
  onLogout: propOnLogout,
}) => {
  const signatureInputRef = React.useRef<HTMLInputElement>(null);
  const { data: user, isLoading } = useCurrentUser();
  const logoutMutation = useLogout();
  const queryClient = useQueryClient();
  const { uploadAvatar, isUploading: uploadingAvatar } = useAvatarUpload();
  const [uploadingSignature, setUploadingSignature] = React.useState(false);

  const userName = user?.full_name || propUserName || 'User';
  const userInitials =
    userName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'U';
  const userRole = user?.role || propUserRole || UserRole.STUDENT;
  const isLecturer = userRole === UserRole.LECTURER;
  const isStudent = userRole === UserRole.STUDENT;

  const { data: studentSummary, isLoading: studentLoading } = useQuery({
    queryKey: ['studentSummary', user?.id],
    queryFn: () => studentApi.getDashboard(),
    enabled: isStudent && !!user?.id,
  });

  const { data: lecturerSummary, isLoading: lecturerLoading } = useQuery({
    queryKey: ['lecturerSummary', user?.id],
    queryFn: () => dashboardApi.getLecturerSummary(),
    enabled: isLecturer && !!user?.id,
  });

  const statsLoading = (isStudent && studentLoading) || (isLecturer && lecturerLoading);
  const lecturerStats = lecturerSummary?.data?.stats;

  const statCards = isLecturer
    ? [
        { icon: BookOpen, val: lecturerStats?.total_courses || user?.active_courses_count || 0, label: 'Courses' },
        { icon: Calendar, val: lecturerStats?.active_sessions ?? 0, label: 'Active sessions' },
        { icon: Clock, val: lecturerStats?.todays_sessions ?? 0, label: "Today's sessions" },
        { icon: Users, val: lecturerStats?.total_students ?? 0, label: 'Students' },
      ]
    : [
        { icon: BookOpen, val: studentSummary?.enrolled_courses?.length || user?.active_courses_count || 0, label: 'Active courses' },
        { icon: Calendar, val: studentSummary?.attendance_stats?.total_sessions || user?.total_sessions_count || 0, label: 'Sessions' },
        {
          icon: TrendingUp,
          val: `${Math.round(studentSummary?.attendance_stats?.average_attendance || user?.attendance_rate || 0)}%`,
          label: 'Attendance',
        },
        { icon: Award, val: user?.completed_courses_count ?? 0, label: 'Completed' },
      ];

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;
  const affiliation = [user?.department_name, user?.college_name].filter(Boolean).join(' · ');
  const phone = user?.phone || user?.phone_number;

  const handleLogout = () => {
    if (propOnLogout) {
      propOnLogout();
    } else {
      logoutMutation.mutate();
    }
  };

  const handleSignatureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploadingSignature(true);
      await dashboardApi.uploadSignature(file);
      toast.success('Digital signature uploaded successfully');
      queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
    } catch (err) {
      console.error('Signature upload error:', err);
      toast.error('Failed to upload signature');
    } finally {
      setUploadingSignature(false);
      event.target.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex h-64 max-w-3xl items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const links = [
    { id: 'settings', icon: Settings, label: 'Settings', to: '/dashboard/settings' },
    { id: 'notifications', icon: Bell, label: 'Notifications', to: '/dashboard/notifications' },
  ];

  return (
    <>
      <SEO
        title={`${userName} | Profile | Presently`}
        description={`View ${userName}'s profile, courses, and attendance statistics on Presently`}
      />
      <div className="mx-auto w-full max-w-[1080px] animate-in fade-in px-4 pb-28 pt-4 duration-500 md:px-6 md:pb-10">
        <div className="h-28 rounded-[2rem] bg-primary sm:h-40" aria-hidden="true" />

        <header className="-mt-14 flex flex-col gap-5 px-2 sm:-mt-16 sm:px-8 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="relative h-28 w-28 shrink-0 sm:h-36 sm:w-36">
              <div className="h-full w-full overflow-hidden rounded-full bg-surface ring-8 ring-background">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={`${userName}'s profile photo`} className="h-full w-full object-cover" />
                ) : (
                  <div className={`${fontDisplay} flex h-full w-full items-center justify-center text-4xl font-semibold`}>
                    {userInitials}
                  </div>
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                    <Loader className="h-8 w-8 animate-spin text-white" />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => uploadAvatar()}
                disabled={uploadingAvatar}
                aria-label="Update profile picture"
                className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full bg-text text-background shadow-lg ring-4 ring-background transition hover:scale-105 disabled:opacity-50"
              >
                <Camera size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="min-w-0 sm:pt-[4.75rem]">
              <h1 className={`${fontDisplay} text-[34px] font-semibold leading-[1.05] tracking-[-0.02em] sm:text-[44px]`}>{userName}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-text px-3 py-1 text-[12px] font-extrabold uppercase tracking-[0.08em] text-background">
                  {roleLabel(userRole)}
                </span>
                {affiliation && <span className="text-[14px] font-medium text-textMuted">{affiliation}</span>}
              </div>
            </div>
          </div>

          <Link
            to="/dashboard/settings"
            className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-full border border-outline px-6 text-[15px] font-bold transition hover:bg-black/[0.05] dark:hover:bg-white/[0.08] md:mt-[4.75rem]"
          >
            <Settings size={17} aria-hidden="true" />
            Edit in settings
          </Link>
        </header>

        <section aria-label="Statistics" className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {statCards.map((item) => (
            <div key={item.label} className={`${card} p-5`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground" aria-hidden="true">
                <item.icon size={19} />
              </span>
              <p className={`${fontDisplay} mt-5 text-[40px] font-semibold leading-none tracking-[-0.02em]`}>
                {statsLoading ? <span className="inline-block h-9 w-14 animate-pulse rounded-lg bg-black/[0.08] dark:bg-white/[0.12]" aria-label="Loading" /> : item.val}
              </p>
              <p className="mt-2 text-[13px] font-semibold text-textMuted">{item.label}</p>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section aria-labelledby="details-heading" className={`${card} p-6 sm:p-8`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 id="details-heading" className={`${fontDisplay} text-[26px] font-semibold tracking-[-0.01em]`}>Details</h2>
              {memberSince && <p className="text-[13px] text-textMuted">Member since {memberSince}</p>}
            </div>
            <dl className="mt-2 divide-y divide-outline">
              <DetailRow icon={Mail} label="Email" value={user?.email} />
              <DetailRow icon={Phone} label="Phone" value={phone} />
              <DetailRow icon={Building2} label="Institution" value={user?.institution_name} />
              <DetailRow icon={Layers} label="Faculty" value={user?.college_name} />
              <DetailRow icon={GraduationCap} label="Department" value={user?.department_name} />
              {isStudent && <DetailRow icon={Hash} label="Matriculation number" value={user?.matric_number} />}
              {isStudent && <DetailRow icon={Award} label="Level" value={user?.level} />}
              {isLecturer && <DetailRow icon={Hash} label="Staff ID" value={user?.staff_id} />}
            </dl>
          </section>

          <div className="space-y-6">
            <section aria-label="Shortcuts" className={`${card} p-3`}>
              {links.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group flex items-center gap-4 rounded-2xl p-3 transition hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground" aria-hidden="true">
                    <item.icon size={19} />
                  </span>
                  <span className="flex-1 text-[15px] font-bold">{item.label}</span>
                  <ChevronRight size={18} className="text-textMuted transition group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ))}
              <a
                href="mailto:support@getpresently.com.ng"
                className="group flex items-center gap-4 rounded-2xl p-3 transition hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground" aria-hidden="true">
                  <HelpCircle size={19} />
                </span>
                <span className="flex-1 text-[15px] font-bold">Help and support</span>
                <ChevronRight size={18} className="text-textMuted transition group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </section>

            {isLecturer && (
              <section aria-labelledby="signature-heading" className={`${card} p-6`}>
                <h2 id="signature-heading" className={`${fontDisplay} text-[22px] font-semibold tracking-[-0.01em]`}>Digital signature</h2>
                <p className="mt-1 text-[13px] text-textMuted">Used for validating and signing attendance reports.</p>
                <div className="relative mt-4 flex h-32 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-outline bg-black/[0.03] dark:bg-white/[0.05]">
                  {user?.signature_url ? (
                    <img src={user.signature_url} alt="Your digital signature" className="max-h-[80%] object-contain dark:invert" />
                  ) : (
                    <div className="text-center text-textMuted">
                      <FileText size={30} className="mx-auto mb-1.5" aria-hidden="true" />
                      <p className="text-[13px] font-semibold">No signature uploaded</p>
                    </div>
                  )}
                  {uploadingSignature && (
                    <div className="absolute inset-0 flex items-center justify-center bg-surface/70 backdrop-blur-sm">
                      <Loader className="h-7 w-7 animate-spin text-primary" />
                    </div>
                  )}
                </div>
                <input type="file" ref={signatureInputRef} className="hidden" accept="image/*" onChange={handleSignatureUpload} aria-label="Upload signature image" />
                <button
                  type="button"
                  onClick={() => signatureInputRef.current?.click()}
                  disabled={uploadingSignature}
                  className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-outline text-[15px] font-bold transition hover:bg-black/[0.05] disabled:opacity-50 dark:hover:bg-white/[0.08]"
                >
                  <Upload size={17} aria-hidden="true" />
                  {user?.signature_url ? 'Change signature' : 'Upload signature'}
                </button>
                <p className="mt-3 text-center text-[12px] text-textMuted">A PNG with a transparent background works best.</p>
              </section>
            )}

            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
              className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border border-red-500/30 text-[15px] font-bold text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
            >
              <LogOut size={18} className="transition group-hover:translate-x-0.5" aria-hidden="true" />
              {logoutMutation.isPending ? 'Logging out...' : 'Log out'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
