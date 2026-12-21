import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity, ArrowUpRight, BellRing, BookOpenCheck, Building2, CheckCircle2, Database, FileText, Flag, Gauge, GraduationCap,
  HardDrive, Hourglass, Mail, MapPin, Navigation, RefreshCw, TrendingDown, TrendingUp, UserPlus, UserX, Video, XCircle, Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { systemApi } from '../../services/api/system';
import { useSystemHealth } from '../../hooks/useSystemHealth';
import { SEO } from '../SEO';
import { AdminPage, LoadError } from '../Admin/AdminPage';
import { OverviewChart } from '../Admin/OverviewChart';
import { RecentActivity } from '../Admin/RecentActivity';
import { AuditLogs } from '../Admin/AuditLogs';

interface AdminDashboardProps {
  userName: string;
  view?: string;
}

const HEALTH = {
  healthy: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-red-500',
};

const QUICK_ACTIONS = [
  { label: 'Create institution', icon: Building2, to: '/dashboard/institutions/new' },
  { label: 'Add venue', icon: MapPin, to: '/dashboard/venues' },
  { label: 'Register staff', icon: UserPlus, to: '/dashboard/staff' },
  { label: 'Create blog post', icon: FileText, to: '/dashboard/blog/new' },
  { label: 'Manage users', icon: UserX, to: '/dashboard/users' },
  { label: 'Export audit logs', icon: ArrowUpRight, to: '/dashboard/logs' },
];

const MetricList: React.FC<{
  title: string;
  loading: boolean;
  metrics: { label: string; value: string; icon: React.ElementType }[];
}> = ({ title, loading, metrics }) => (
  <Card>
    <CardHeader>
      <CardTitle>{title}</CardTitle>
    </CardHeader>
    <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {metrics.map(({ label, value, icon: Icon }) => (
        <div key={label} className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Icon className="size-3.5" /> {label}
          </div>
          {loading ? <Skeleton className="h-7 w-16" /> : <div className="text-xl font-semibold tabular-nums">{value}</div>}
        </div>
      ))}
    </CardContent>
  </Card>
);

const Overview: React.FC<{ userName: string }> = ({ userName }) => {
  const navigate = useNavigate();
  const dashboard = useQuery({ queryKey: ['system', 'dashboard'], queryFn: systemApi.getDashboard });
  const activity = useQuery({ queryKey: ['system', 'activity'], queryFn: systemApi.getActivity });
  const { data: liveHealth } = useSystemHealth();

  const loading = dashboard.isLoading;
  const stats = dashboard.data?.attendance_stats;
  const sessions = dashboard.data?.live_sessions ?? [];
  const today = dashboard.data?.todays_numbers;
  const health = liveHealth ?? dashboard.data?.platform_health;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const num = (value?: number, suffix = '') => (value === undefined ? '—' : `${value.toLocaleString()}${suffix}`);
  const delta = stats?.today_attendance_delta ?? 0;
  const Trend = delta >= 0 ? TrendingUp : TrendingDown;

  const refresh = () => {
    dashboard.refetch();
    activity.refetch();
  };

  const cards = [
    { label: 'Registered students', value: num(stats?.registered_students), icon: GraduationCap, note: `${num(stats?.lecturers)} lecturers` },
    { label: "Today's attendance", value: num(stats?.today_attendance), icon: BookOpenCheck, note: 'Compared with yesterday', trend: true },
    { label: 'Live classes now', value: num(stats?.live_classes), icon: Video, note: `GPS success rate ${num(stats?.attendance_success_rate, '%')}` },
    { label: 'Institutions', value: num(stats?.institutions), icon: Building2, note: `${num(stats?.active_campuses)} active campuses` },
  ];

  return (
    <AdminPage
      title="Control center"
      description={`Good ${greeting}, ${userName.split(' ')[0]}. Here is the live state of your platform.`}
      actions={
        <>
          {stats && (
            <Badge variant="outline" className="gap-1.5 py-1 capitalize">
              <span className={`size-2 rounded-full ${HEALTH[stats.system_health]}`} />
              System {stats.system_health}
            </Badge>
          )}
          <Button variant="outline" size="sm" onClick={refresh} disabled={dashboard.isFetching}>
            <RefreshCw className={dashboard.isFetching ? 'animate-spin' : ''} /> Refresh
          </Button>
        </>
      }
    >
      <SEO title="Admin Dashboard | Presently" description="Live operations control center for Presently administrators." />

      {dashboard.isError && <LoadError message="The dashboard service did not respond." onRetry={refresh} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, note, trend }) => (
          <Card key={label} className="bg-gradient-to-t from-primary/5 to-card">
            <CardHeader className="relative">
              <CardDescription className="flex items-center gap-2">
                <Icon className="size-4" /> {label}
              </CardDescription>
              {loading ? <Skeleton className="h-9 w-20" /> : <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>}
              {trend && stats && (
                <Badge variant="outline" className="absolute right-4 top-4 gap-1">
                  <Trend className="size-3" /> {delta > 0 ? '+' : ''}{delta}%
                </Badge>
              )}
            </CardHeader>
            <CardFooter className="text-sm text-muted-foreground">{note}</CardFooter>
          </Card>
        ))}
      </div>

      <OverviewChart data={activity.data} loading={activity.isLoading} />
      {activity.isError && <LoadError message="Weekly activity is unavailable." onRetry={refresh} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Live campus activity</CardTitle>
            <Badge variant="secondary">{sessions.length} active</Badge>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {sessions.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground sm:col-span-2">No live sessions right now.</p>
            )}
            {sessions.map((session) => {
              const pct = session.total_enrolled ? Math.min(100, Math.round((session.checked_in / session.total_enrolled) * 100)) : 0;
              return (
                <div key={session.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={session.status === 'closing_soon' ? 'default' : 'outline'}>
                      {session.status === 'closing_soon' ? 'Closing soon' : 'Live'}
                    </Badge>
                    <span className="truncate text-xs text-muted-foreground">{session.institution}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{session.course_code}</p>
                    <p className="truncate text-xs text-muted-foreground">{session.course_name}</p>
                  </div>
                  <Progress value={pct} aria-label={`${pct}% checked in`} />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{session.checked_in} / {session.total_enrolled} checked in</span>
                    {session.closes_in_minutes !== null && <span>Closes in {session.closes_in_minutes}m</span>}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {QUICK_ACTIONS.map(({ label, icon: Icon, to }) => (
              <Button key={label} variant="ghost" className="justify-start" onClick={() => navigate(to)}>
                <Icon /> {label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <MetricList
          title="Today's numbers"
          loading={loading}
          metrics={[
            { label: 'Checked in', value: num(today?.total_checked_in), icon: CheckCircle2 },
            { label: 'Rejected', value: num(today?.rejected_checkins), icon: XCircle },
            { label: 'GPS failures', value: num(today?.gps_failures), icon: Navigation },
            { label: 'Late arrivals', value: num(today?.late_arrivals), icon: Hourglass },
            { label: 'Classes done', value: num(today?.classes_completed), icon: Flag },
            { label: 'Avg attendance', value: num(today?.average_attendance_pct, '%'), icon: Gauge },
          ]}
        />
        <MetricList
          title="Platform health"
          loading={loading}
          metrics={[
            { label: 'Server uptime', value: num(health?.server_uptime_pct, '%'), icon: Zap },
            { label: 'Live connections', value: num(health?.realtime_connections), icon: Activity },
            { label: 'Notification queue', value: num(health?.notification_queue), icon: BellRing },
            { label: 'Emails sent today', value: num(health?.emails_sent_today), icon: Mail },
            { label: 'DB latency', value: num(health?.db_latency_ms, ' ms'), icon: Database },
            { label: 'Storage used', value: num(health?.storage_used_pct, '%'), icon: HardDrive },
          ]}
        />
      </div>

      <RecentActivity items={dashboard.data?.recent_activity} loading={loading} />
    </AdminPage>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ userName, view = 'dashboard' }) =>
  view === 'logs' ? <AuditLogs /> : <Overview userName={userName} />;
