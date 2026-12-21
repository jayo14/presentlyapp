import React, { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { billingApi } from '../../services/api/billing';
import { label, naira, Plan } from './BillingAdmin';
import { apiErrorMessage } from './EntityForm';

const types = ['SELF', 'DEPARTMENT', 'INSTITUTION'];
const intervals = ['MONTHLY', 'YEARLY', 'ONE_TIME', 'CUSTOM'];

interface PlanDialogProps {
  plan: Plan | null;
  onClose: () => void;
  onSaved: () => void;
}

export const PlanDialog: React.FC<PlanDialogProps> = ({ plan, onClose, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: plan?.code ?? '',
    name: plan?.name ?? '',
    billing_owner_type: plan?.billing_owner_type ?? 'SELF',
    price_kobo: String(plan?.price_kobo ?? 0),
    interval: plan?.interval ?? 'MONTHLY',
    seat_limit: plan?.seat_limit?.toString() ?? '',
    course_limit: plan?.course_limit?.toString() ?? '',
    features: JSON.stringify(plan?.features ?? {}, null, 2),
    is_active: plan?.is_active ?? true,
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.code.trim() || !form.name.trim() || form.price_kobo === '') {
      setFailure('Code, name and price are required');
      return;
    }
    let features: unknown;
    try {
      features = JSON.parse(form.features || '{}');
    } catch {
      setFailure('Invalid JSON in features field');
      return;
    }
    const payload = {
      ...form,
      features,
      price_kobo: Number(form.price_kobo),
      seat_limit: form.seat_limit ? Number(form.seat_limit) : null,
      course_limit: form.course_limit ? Number(form.course_limit) : null,
    };
    setSaving(true);
    setFailure(null);
    try {
      if (plan) await billingApi.adminUpdatePlan(plan.id, payload);
      else await billingApi.adminCreatePlan(payload);
      toast.success(plan ? 'Plan updated' : 'Plan created');
      onSaved();
      onClose();
    } catch (error) {
      setFailure(apiErrorMessage(error, 'Failed to save plan'));
      setSaving(false);
    }
  };

  const select = (id: string, title: string, key: 'billing_owner_type' | 'interval', options: string[]) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{title}</Label>
      <Select value={form[key]} onValueChange={(value) => set(key, value)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {label(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const input = (id: string, title: string, key: 'code' | 'name' | 'price_kobo' | 'course_limit' | 'seat_limit', extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{title}</Label>
      <Input id={id} value={form[key]} onChange={(event) => set(key, event.target.value)} {...extra} />
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan ? 'Edit plan' : 'New plan'}</DialogTitle>
          <DialogDescription>Prices are stored in kobo. Leave a limit empty for unlimited.</DialogDescription>
        </DialogHeader>
        {failure && (
          <Alert variant="destructive">
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {input('plan-code', 'Code', 'code')}
            {input('plan-name', 'Name', 'name')}
            {select('plan-type', 'Type', 'billing_owner_type', types)}
            {select('plan-interval', 'Interval', 'interval', intervals)}
          </div>
          {input('plan-price', `Price in kobo (${naira(Number(form.price_kobo))})`, 'price_kobo', { type: 'number', min: 0 })}
          <div className="grid gap-4 sm:grid-cols-2">
            {input('plan-courses', 'Course limit', 'course_limit', { type: 'number', min: 0, placeholder: 'Unlimited' })}
            {input('plan-seats', 'Seat limit', 'seat_limit', { type: 'number', min: 0, placeholder: 'Unlimited' })}
          </div>
          <div className="space-y-2">
            <Label htmlFor="plan-features">Features (JSON)</Label>
            <Textarea id="plan-features" className="font-mono" rows={4} value={form.features} onChange={(event) => set('features', event.target.value)} />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="plan-active">Active</Label>
            <Switch id="plan-active" checked={form.is_active} onCheckedChange={(value) => set('is_active', value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {plan ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
