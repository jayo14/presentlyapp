import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { User } from '../../types';

const RESTRICTION_REASONS = [
  { value: 'SUSPICIOUS_ACTIVITY', label: 'Suspicious activity or anomalous behavior detected' },
  { value: 'SECURITY_FLAG', label: 'Security verification flag / Identity discrepancy' },
  { value: 'POTENTIAL_FRAUD', label: 'Potential fraudulent activity or policy violation' },
  { value: 'ACADEMIC_MISCONDUCT', label: 'Academic integrity investigation or policy breach' },
  { value: 'ADMINISTRATIVE_HOLD', label: 'Administrative hold / Pending review by institution' },
  { value: 'OTHER', label: 'Other administrative reason' },
];

export type AdminUser = User & {
  avatar_url?: string;
  institution_name?: string;
  college_name?: string;
  department_name?: string;
};

export const userName = (user: AdminUser) => user.full_name || user.name || 'No name';

export const UserAvatar: React.FC<{ user: AdminUser; className?: string }> = ({ user, className }) => (
  <Avatar className={className}>
    <AvatarImage src={user.avatar_url} alt="" className="object-cover" />
    <AvatarFallback>{(user.full_name || user.email || 'U').charAt(0).toUpperCase()}</AvatarFallback>
  </Avatar>
);

export const UserDetailsDialog: React.FC<{
  user: AdminUser | null;
  onClose: () => void;
  onResetPassword: (user: AdminUser) => void;
}> = ({ user, onClose, onResetPassword }) => (
  <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>User details</DialogTitle>
        <DialogDescription>Account and academic information.</DialogDescription>
      </DialogHeader>
      {user && (
        <>
          <div className="flex items-center gap-4">
            <UserAvatar user={user} className="size-14" />
            <div className="min-w-0">
              <p className="font-semibold">{userName(user)}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              <Badge variant="outline" className="mt-1">{user.role}</Badge>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Status', user.is_active === false ? 'Suspended' : user.is_restricted ? 'Restricted' : 'Active'],
              ['Onboarding', user.onboarding_complete ? 'Complete' : 'Pending'],
              ['Matric number', user.matric_number],
              ['Level', user.level],
              ['Institution', user.institution_name],
              ['College', user.college_name],
              ['Department', user.department_name],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
          </dl>
          <DialogFooter className="gap-2">
            <Button variant="outline" asChild>
              <a href={`mailto:${user.email}`}>Send email</a>
            </Button>
            <Button onClick={() => onResetPassword(user)}>Reset password</Button>
          </DialogFooter>
        </>
      )}
    </DialogContent>
  </Dialog>
);

export const RestrictionDialog: React.FC<{
  user: AdminUser | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (user: AdminUser, reason: string, note: string) => void;
}> = ({ user, submitting, onClose, onSubmit }) => {
  const [reason, setReason] = useState('SUSPICIOUS_ACTIVITY');
  const [note, setNote] = useState('');
  const lifting = !!user?.is_restricted;

  useEffect(() => {
    setReason(user?.restriction_reason || 'SUSPICIOUS_ACTIVITY');
    setNote(user?.restriction_note || '');
  }, [user]);

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{lifting ? 'Lift user restriction' : 'Restrict account access'}</DialogTitle>
          <DialogDescription>
            {lifting
              ? `${user?.email} will regain full dashboard access.`
              : `${user?.email} will be blocked from the dashboard and shown contact instructions.`}
          </DialogDescription>
        </DialogHeader>
        {!lifting && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="restriction-reason">Reason</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger id="restriction-reason">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RESTRICTION_REASONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="restriction-note">Admin note (optional)</Label>
              <Textarea id="restriction-note" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button variant={lifting ? 'default' : 'destructive'} disabled={submitting} onClick={() => user && onSubmit(user, reason, note)}>
            {submitting && <Loader2 className="animate-spin" />}
            {lifting ? 'Lift restriction' : 'Apply restriction'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
