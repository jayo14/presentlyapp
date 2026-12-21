import React, { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SEO } from '../SEO';
import { staffApi } from '../../services/api/staff';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, Pager, TableState } from './AdminPage';
import { InviteStaffDialog } from './InviteStaffDialog';

const STATUS_VARIANT: Record<string, 'outline' | 'secondary' | 'destructive'> = {
  ACTIVE: 'outline',
  ACCEPTED: 'outline',
  PENDING: 'secondary',
  EXPIRED: 'secondary',
  SUSPENDED: 'destructive',
  REVOKED: 'destructive',
};

export const StaffManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const catalog = useQuery({ queryKey: ['admin', 'staff', 'catalog'], queryFn: staffApi.getPermissionsCatalog });
  const staff = useQuery({
    queryKey: ['admin', 'staff', 'profiles', page],
    queryFn: () => staffApi.getStaffProfiles({ page }),
    placeholderData: keepPreviousData,
  });
  const invites = useQuery({ queryKey: ['admin', 'staff', 'invitations'], queryFn: () => staffApi.getStaffInvitations() });

  const profiles = staff.data?.results ?? [];
  const invitations = invites.data?.results ?? [];
  const failed = catalog.isError || staff.isError || invites.isError;
  const fetching = catalog.isFetching || staff.isFetching || invites.isFetching;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });

  const run = async (action: () => Promise<unknown>, done: string, failure: string) => {
    try {
      await action();
      toast.success(done);
      refresh();
    } catch (error: any) {
      toast.error(failure, { description: error?.response?.data?.error || 'Please try again.' });
    }
  };

  return (
    <AdminPage
      title="Staff"
      description="Invite staff, assign role presets, and override permissions."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={refresh} disabled={fetching}>
            <RefreshCw className={fetching ? 'animate-spin' : ''} /> Refresh
          </Button>
          <InviteStaffDialog roles={catalog.data?.roles ?? []} groups={catalog.data?.groups ?? {}} onInvited={refresh} />
        </>
      }
    >
      <SEO title="Staff Management | Admin | Presently" description="Invite and manage staff roles and permissions." />

      {failed && <LoadError message="Failed to load staff data." onRetry={refresh} />}

      <Tabs defaultValue="staff">
        <TabsList>
          <TabsTrigger value="staff">Staff ({staff.data?.count ?? 0})</TabsTrigger>
          <TabsTrigger value="invitations">Invitations ({invitations.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="staff">
          <Card>
            <CardContent className="space-y-4 p-4">
              <div className="rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableState columns={4} loading={staff.isLoading} empty={profiles.length === 0} message="No staff members yet." />
                    {profiles.map((profile) => (
                      <TableRow key={profile.id}>
                        <TableCell className="whitespace-nowrap font-medium">{profile.full_name}</TableCell>
                        <TableCell className="text-muted-foreground">{profile.email}</TableCell>
                        <TableCell>{profile.role_name ?? <span className="text-muted-foreground">No role</span>}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANT[profile.status] ?? 'secondary'}>{profile.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager
                summary={`${staff.data?.count ?? 0} staff`}
                page={page}
                pages={staff.data?.total_pages || 1}
                disabled={staff.isFetching}
                onChange={setPage}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invitations">
          <Card>
            <CardContent className="p-4">
              <div className="rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableState columns={5} loading={invites.isLoading} empty={invitations.length === 0} message="No invitations found." />
                    {invitations.map((invitation) => (
                      <TableRow key={invitation.id}>
                        <TableCell className="whitespace-nowrap font-medium">{invitation.full_name}</TableCell>
                        <TableCell className="text-muted-foreground">{invitation.email}</TableCell>
                        <TableCell>{invitation.role_name ?? <span className="text-muted-foreground">Custom</span>}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANT[invitation.status] ?? 'secondary'}>{invitation.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={invitation.status !== 'PENDING'}
                              onClick={() => run(() => staffApi.resendInvitation(invitation.id), 'Invitation resent', 'Failed to resend invitation')}
                            >
                              Resend
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={invitation.status !== 'PENDING'}
                              onClick={() =>
                                setConfirmation({
                                  title: 'Revoke invitation?',
                                  description: `${invitation.email} will no longer be able to accept it.`,
                                  action: 'Revoke',
                                  destructive: true,
                                  onConfirm: () => run(() => staffApi.revokeInvitation(invitation.id), 'Invitation revoked', 'Failed to revoke invitation'),
                                })
                              }
                            >
                              Revoke
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};
