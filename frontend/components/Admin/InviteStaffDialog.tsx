import React, { useState } from 'react';
import { Loader2, TriangleAlert, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { staffApi, StaffRole } from '../../services/api/staff';

export type PermissionGroups = Record<string, { codename: string; name: string; dangerous: boolean }[]>;

const EMPTY = { email: '', full_name: '', role_id: 'custom', permissions: [] as string[] };

export const InviteStaffDialog: React.FC<{
  roles: StaffRole[];
  groups: PermissionGroups;
  onInvited: () => void;
}> = ({ roles, groups, onInvited }) => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const toggle = (code: string) =>
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(code) ? prev.permissions.filter((c) => c !== code) : [...prev.permissions, code],
    }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await staffApi.inviteStaff({
        email: form.email,
        full_name: form.full_name,
        role_id: form.role_id === 'custom' ? undefined : Number(form.role_id),
        permissions: form.permissions,
      });
      toast.success('Staff invitation sent');
      setForm(EMPTY);
      setOpen(false);
      onInvited();
    } catch (error: any) {
      toast.error('Failed to send invitation', {
        description: error?.response?.data?.error || 'Please check fields and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus /> Invite staff
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Invite new staff</DialogTitle>
          <DialogDescription>Assign a role preset, then add permission overrides if needed.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="staff-name">Full name</Label>
              <Input id="staff-name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="staff-email">Email address</Label>
              <Input id="staff-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-role">Role</Label>
            <Select value={form.role_id} onValueChange={(role_id) => setForm({ ...form, role_id })}>
              <SelectTrigger id="staff-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">Custom role (permissions only)</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={String(role.id)}>{role.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {Object.entries(groups).map(([group, permissions]) => (
            <fieldset key={group} className="rounded-lg border p-3">
              <legend className="px-1 text-xs font-medium uppercase text-muted-foreground">{group.replaceAll('_', ' ')}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {permissions.map((permission) => (
                  <div key={permission.codename} className="flex items-center gap-2">
                    <Checkbox
                      id={`perm-${permission.codename}`}
                      checked={form.permissions.includes(permission.codename)}
                      onCheckedChange={() => toggle(permission.codename)}
                    />
                    <Label htmlFor={`perm-${permission.codename}`} className="font-normal">{permission.name}</Label>
                    {permission.dangerous && <TriangleAlert className="size-3 text-amber-500" aria-label="Sensitive permission" />}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" />} Send invitation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
