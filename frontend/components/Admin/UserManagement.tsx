import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, KeyRound, Mail, MoreHorizontal, Search, ShieldAlert, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserRole } from '../../types';
import apiClient from '../../services/api/client';
import { SEO } from '../SEO';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, Pager, StatCards, TableState } from './AdminPage';
import { AdminUser, RestrictionDialog, UserAvatar, UserDetailsDialog, userName } from './UserDialogs';

const PAGE_SIZE = 30;

const ROLES = [
  { value: UserRole.STUDENT, label: 'Student' },
  { value: UserRole.LECTURER, label: 'Lecturer' },
  { value: UserRole.ADMIN, label: 'Admin' },
  { value: UserRole.CLASS_REP, label: 'Class Rep' },
];

const FILTERS = {
  role: [{ value: 'all', label: 'Any role' }, ...ROLES],
  active: [{ value: 'all', label: 'Any status' }, { value: 'true', label: 'Active only' }, { value: 'false', label: 'Suspended only' }],
  onboarding: [{ value: 'all', label: 'Any onboarding' }, { value: 'true', label: 'Completed' }, { value: 'false', label: 'Pending' }],
};

const NO_FILTERS = { role: 'all', active: 'all', onboarding: 'all' };

const csvCell = (value: unknown) => {
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const errorText = (error: any, fallback: string) => error?.response?.data?.error || error?.response?.data?.detail || fallback;

export const UserManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const highlight = searchParams.get('highlight');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<AdminUser | null>(null);
  const [restricting, setRestricting] = useState<AdminUser | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    if (!highlight) return;
    apiClient
      .get(`/users/${highlight}/`)
      .then((res) => setViewing(res.data))
      .catch(() => toast.error('User not found'));
    setSearchParams({}, { replace: true });
  }, [highlight, setSearchParams]);

  const params = {
    search: search || undefined,
    role: filters.role === 'all' ? undefined : filters.role,
    active: filters.active === 'all' ? undefined : filters.active,
    onboarding: filters.onboarding === 'all' ? undefined : filters.onboarding,
  };

  const users = useQuery({
    queryKey: ['admin', 'users', params, page],
    queryFn: async () => (await apiClient.get('/users/', { params: { ...params, page } })).data,
    placeholderData: keepPreviousData,
  });
  const stats = useQuery({
    queryKey: ['admin', 'users', 'stats'],
    queryFn: async () => (await apiClient.get('/users/stats/')).data.data,
  });

  const rows: AdminUser[] = users.data?.results ?? [];
  const count: number = users.data?.count ?? 0;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
  const filtered = !!input || Object.values(filters).some((value) => value !== 'all');

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown>; done: string }) => apiClient.patch(`/users/${id}/`, data),
    onSuccess: (_res, { done }) => {
      toast.success(done);
      refresh();
    },
    onError: (error) => toast.error(errorText(error, 'Failed to update user')),
  });

  const restrict = useMutation({
    mutationFn: ({ user, reason, note }: { user: AdminUser; reason: string; note: string }) =>
      apiClient.post(`/users/${user.id}/toggle-restriction/`, {
        restrict: !user.is_restricted,
        reason: user.is_restricted ? undefined : reason,
        note: user.is_restricted ? undefined : note,
      }),
    onSuccess: (res) => {
      toast.success(res.data.message);
      setRestricting(null);
      refresh();
    },
    onError: (error) => toast.error(errorText(error, 'Failed to update restriction')),
  });

  const remove = async (id: string) => {
    try {
      await apiClient.delete(`/users/${id}/`);
      toast.success('User deleted');
      refresh();
    } catch (error) {
      toast.error(errorText(error, 'Failed to delete user'));
    }
  };

  const sendReset = async (email: string) => {
    try {
      await apiClient.post('/auth/password-reset/request/', { email });
      toast.success('Password reset email requested');
    } catch (error) {
      toast.error(errorText(error, 'Failed to send reset email'));
    }
  };

  const confirmReset = (user: AdminUser) =>
    setConfirmation({
      title: 'Reset password?',
      description: `Password reset instructions will be emailed to ${user.email}.`,
      action: 'Send email',
      onConfirm: () => sendReset(user.email),
    });

  const confirmDelete = (user: AdminUser) =>
    setConfirmation({
      title: `Delete ${userName(user)}?`,
      description: 'This permanently deletes the account and cannot be undone.',
      action: 'Delete user',
      destructive: true,
      onConfirm: () => remove(user.id),
    });

  const exportUsers = async () => {
    try {
      const { data } = await apiClient.get('/users/', { params: { ...params, nopagination: 'true' } });
      const lines = [
        ['Name', 'Email', 'Role', 'Institution', 'College', 'Onboarding Complete'],
        ...(data as AdminUser[]).map((u) => [userName(u), u.email, u.role, u.institution_name, u.college_name, u.onboarding_complete ? 'Yes' : 'No']),
      ].map((line) => line.map(csvCell).join(','));
      const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(errorText(error, 'Export failed'));
    }
  };

  return (
    <AdminPage
      title="Users"
      description="Manage system users and permissions."
      actions={
        <Button variant="outline" size="sm" onClick={exportUsers}>
          <Download /> Export CSV
        </Button>
      }
    >
      <SEO title="Users | Admin | Presently" description="Manage system users and their roles and permissions." />

      {users.isError && <LoadError message="Failed to load users." onRetry={refresh} />}

      <StatCards
        stats={[
          { label: 'Total users', value: stats.data?.total_users ?? '—' },
          { label: 'Students', value: stats.data?.students ?? '—' },
          { label: 'Lecturers', value: stats.data?.lecturers ?? '—' },
          { label: 'Admins', value: stats.data?.admins ?? '—' },
        ]}
      />

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-2 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search users" placeholder="Search name, email, matric..." className="pl-9" value={input} onChange={(e) => setInput(e.target.value)} />
            </div>
            {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((key) => (
              <Select key={key} value={filters[key]} onValueChange={(value) => { setFilters({ ...filters, [key]: value }); setPage(1); }}>
                <SelectTrigger className="lg:w-44" aria-label={`Filter by ${key}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FILTERS[key].map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
            {filtered && (
              <Button variant="ghost" onClick={() => { setInput(''); setSearch(''); setFilters(NO_FILTERS); setPage(1); }}>
                <X /> Clear
              </Button>
            )}
          </div>

          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={4} loading={users.isLoading} empty={rows.length === 0} message="No users found." />
                {rows.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <UserAvatar user={user} />
                        <div>
                          <p className="whitespace-nowrap font-medium">{userName(user)}</p>
                          <p className="text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select value={user.role} onValueChange={(role) => update.mutate({ id: user.id, data: { role }, done: 'Role updated' })}>
                        <SelectTrigger className="h-8 w-32" aria-label={`Role for ${userName(user)}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((role) => (
                            <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.is_active === false ? (
                          <Badge variant="destructive">Suspended</Badge>
                        ) : (
                          <Badge variant={user.onboarding_complete ? 'outline' : 'secondary'}>
                            {user.onboarding_complete ? 'Active' : 'Pending'}
                          </Badge>
                        )}
                        {user.is_restricted && <Badge variant="destructive">Restricted</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Actions for ${userName(user)}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onSelect={() => setViewing(user)}><Eye /> View details</DropdownMenuItem>
                          <DropdownMenuItem asChild><a href={`mailto:${user.email}`}><Mail /> Send email</a></DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => confirmReset(user)}><KeyRound /> Reset password</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setRestricting(user)}>
                            <ShieldAlert /> {user.is_restricted ? 'Lift restriction' : 'Restrict access'}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() =>
                              update.mutate({
                                id: user.id,
                                data: { is_active: user.is_active === false },
                                done: user.is_active === false ? 'User activated' : 'User suspended',
                              })
                            }
                          >
                            {user.is_active === false ? <><UserCheck /> Activate user</> : <><UserX /> Suspend user</>}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => confirmDelete(user)}>
                            <Trash2 /> Delete user
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pager
            summary={`Showing ${rows.length} of ${count} users`}
            page={page}
            pages={Math.max(1, Math.ceil(count / PAGE_SIZE))}
            disabled={users.isFetching}
            onChange={setPage}
          />
        </CardContent>
      </Card>

      <UserDetailsDialog user={viewing} onClose={() => setViewing(null)} onResetPassword={(user) => { setViewing(null); confirmReset(user); }} />
      <RestrictionDialog
        user={restricting}
        submitting={restrict.isPending}
        onClose={() => setRestricting(null)}
        onSubmit={(user, reason, note) => restrict.mutate({ user, reason, note })}
      />
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};

export default UserManagement;
