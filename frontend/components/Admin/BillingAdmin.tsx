import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Pencil, Plus, RefreshCw } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { billingApi } from '../../services/api/billing';
import { SEO } from '../SEO';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, StatCards, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';
import { PlanDialog } from './PlanDialog';

interface BillingStats {
  active_subscriptions: number;
  total_revenue_formatted: string;
  subscriptions_by_plan: { plan__code: string; plan__name: string; count: number }[];
  subscriptions_by_status: { status: string; count: number }[];
  revenue_by_month: { month: string | null; total_kobo: number }[];
  total_plans: number;
  active_plans: number;
  successful_payments: number;
  total_department_seats: number;
  active_department_seats: number;
  users_with_seats: number;
}

export interface Plan {
  id: number;
  code: string;
  name: string;
  billing_owner_type: string;
  price_kobo: number;
  interval: string;
  seat_limit: number | null;
  course_limit: number | null;
  features: Record<string, unknown>;
  is_active: boolean;
}

const statuses = ['TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED', 'EXPIRED'];
const tabs = ['overview', 'plans', 'subscriptions', 'payments', 'seats', 'credits'];

export const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
export const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;
const day = (value?: string | null) => value?.slice(0, 10) ?? '—';

const statusVariant = (status: string) =>
  status === 'ACTIVE' || status === 'SUCCESS'
    ? 'default'
    : status === 'CANCELED' || status === 'FAILED'
      ? 'destructive'
      : 'secondary';

const ownerName = (owner: any) =>
  owner?.owner_user?.email || owner?.owner_department_name || owner?.owner_institution_name || '—';

function DataTable<T extends { id: number }>({
  head,
  rows,
  loading,
  message,
  render,
}: {
  head: string[];
  rows: T[];
  loading: boolean;
  message: string;
  render: (row: T) => React.ReactNode[];
}) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            {head.map((title) => (
              <TableHead key={title}>{title}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableState columns={head.length} loading={loading} empty={rows.length === 0} message={message} />
          {rows.map((row) => (
            <TableRow key={row.id}>
              {render(row).map((cell, index) => (
                <TableCell key={head[index]}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const Breakdown: React.FC<{ title: string; rows: [string, number][] }> = ({ title, rows }) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="text-base">{title}</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2 p-4 pt-0 text-sm">
      {rows.length === 0 && <p className="text-muted-foreground">No subscriptions</p>}
      {rows.map(([name, count]) => (
        <div key={name} className="flex justify-between">
          <span>{name}</span>
          <span className="font-medium tabular-nums">{count}</span>
        </div>
      ))}
    </CardContent>
  </Card>
);

export const BillingAdmin: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState<Plan | 'new' | null>(null);
  const [planFilter, setPlanFilter] = useState('');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const stats = useQuery<BillingStats>({ queryKey: ['billing', 'stats'], queryFn: billingApi.adminGetStats });
  const plans = useQuery<Plan[]>({ queryKey: ['billing', 'plans'], queryFn: billingApi.adminListPlans });
  const subscriptions = useQuery<any[]>({ queryKey: ['billing', 'subscriptions'], queryFn: () => billingApi.adminListSubscriptions() });
  const payments = useQuery<any[]>({ queryKey: ['billing', 'payments'], queryFn: () => billingApi.adminListPayments() });
  const seats = useQuery<any[]>({ queryKey: ['billing', 'seats'], queryFn: () => billingApi.adminListSeats() });
  const credits = useQuery<any[]>({ queryKey: ['billing', 'credits'], queryFn: billingApi.adminListCredits });
  const queries = [stats, plans, subscriptions, payments, seats, credits];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['billing'] });
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast.success(done);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Action failed'));
    }
    await refresh();
  };

  const data = stats.data;
  const filtered = (subscriptions.data ?? []).filter((item) =>
    item.plan?.code?.toLowerCase().includes(planFilter.trim().toLowerCase())
  );

  return (
    <AdminPage
      title="Billing"
      description="Plans, subscriptions, payments, seats and credits"
      actions={
        <>
          <Button variant="outline" onClick={refresh}>
            <RefreshCw className={queries.some((query) => query.isFetching) ? 'size-4 animate-spin' : 'size-4'} />
            Refresh
          </Button>
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" />
            New plan
          </Button>
        </>
      }
    >
      <SEO title="Billing | Admin | Presently" description="Manage plans, subscriptions and payments." />
      {queries.some((query) => query.isError) && <LoadError message="Failed to load billing data." onRetry={refresh} />}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {tabs.map((item) => (
            <TabsTrigger key={item} value={item} className="capitalize">
              {item}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <StatCards
            stats={[
              { label: 'Active subscriptions', value: data?.active_subscriptions ?? '—' },
              { label: 'Total revenue', value: data ? `₦${data.total_revenue_formatted}` : '—' },
              { label: 'Successful payments', value: data?.successful_payments ?? '—' },
              { label: 'Active plans', value: data ? `${data.active_plans}/${data.total_plans}` : '—' },
              { label: 'Active seats', value: data ? `${data.active_department_seats}/${data.total_department_seats}` : '—' },
              { label: 'Users seated', value: data?.users_with_seats ?? '—' },
            ]}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <Breakdown title="Subscriptions by plan" rows={(data?.subscriptions_by_plan ?? []).map((item) => [item.plan__name, item.count])} />
            <Breakdown title="Subscriptions by status" rows={(data?.subscriptions_by_status ?? []).map((item) => [label(item.status), item.count])} />
          </div>
          {!!data?.revenue_by_month.length && (
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-base">Revenue by month (₦)</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <ChartContainer config={{ revenue: { label: 'Revenue (₦)', color: 'rgb(var(--chart-1))' } }} className="aspect-auto h-64 w-full">
                  <BarChart data={data.revenue_by_month.map((item) => ({ month: item.month ?? 'Unknown', revenue: item.total_kobo / 100 }))}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} maxBarSize={64} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="plans">
          <DataTable<Plan>
            head={['Code', 'Name', 'Type', 'Price', 'Interval', 'Limits', 'Status', 'Actions']}
            rows={plans.data ?? []}
            loading={plans.isLoading}
            message="No plans yet"
            render={(plan) => [
              <span className="font-mono text-xs">{plan.code}</span>,
              <span className="font-medium">{plan.name}</span>,
              label(plan.billing_owner_type),
              naira(plan.price_kobo),
              label(plan.interval),
              `${plan.course_limit ?? '∞'} courses${plan.seat_limit != null ? `, ${plan.seat_limit} seats` : ''}`,
              <Badge variant={plan.is_active ? 'default' : 'secondary'}>{plan.is_active ? 'Active' : 'Inactive'}</Badge>,
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" aria-label={`Edit ${plan.name}`} onClick={() => setEditing(plan)}>
                  <Pencil className="size-4" />
                </Button>
                {plan.is_active && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Deactivate ${plan.name}`}
                    onClick={() =>
                      setConfirmation({
                        title: `Deactivate ${plan.name}?`,
                        description: "Existing subscriptions won't be affected, but no new subscriptions can use this plan.",
                        action: 'Deactivate',
                        destructive: true,
                        onConfirm: () => run(() => billingApi.adminDeactivatePlan(plan.id), 'Plan deactivated'),
                      })
                    }
                  >
                    <Ban className="size-4" />
                  </Button>
                )}
              </div>,
            ]}
          />
        </TabsContent>

        <TabsContent value="subscriptions" className="space-y-4">
          <Input
            className="max-w-xs"
            placeholder="Filter by plan code..."
            value={planFilter}
            onChange={(event) => setPlanFilter(event.target.value)}
          />
          <DataTable<any>
            head={['Owner', 'Plan', 'Status', 'Period', 'Created', 'Override']}
            rows={filtered}
            loading={subscriptions.isLoading}
            message="No subscriptions found"
            render={(item) => [
              ownerName(item.billing_owner),
              item.plan?.name,
              <Badge variant={statusVariant(item.status)}>{label(item.status)}</Badge>,
              `${day(item.current_period_start)} – ${day(item.current_period_end)}`,
              day(item.created_at),
              <Select
                value={item.status}
                onValueChange={(next) =>
                  setTimeout(() =>
                    setConfirmation({
                      title: `Change status to ${label(next)}?`,
                      description: `${ownerName(item.billing_owner)} on ${item.plan?.name}`,
                      action: 'Change status',
                      onConfirm: () => run(() => billingApi.adminOverrideSubscription(item.id, next), 'Subscription updated'),
                    })
                  )
                }
              >
                <SelectTrigger className="w-36" aria-label={`Status for ${ownerName(item.billing_owner)}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {label(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            ]}
          />
        </TabsContent>

        <TabsContent value="payments">
          <DataTable<any>
            head={['Reference', 'Payer', 'Amount', 'Status', 'Paid', 'Created']}
            rows={payments.data ?? []}
            loading={payments.isLoading}
            message="No payments yet"
            render={(item) => [
              <span className="font-mono text-xs">{item.paystack_reference}</span>,
              ownerName(item.billing_owner),
              `${naira(item.amount_kobo)} ${item.currency}`,
              <Badge variant={statusVariant(item.status)}>{label(item.status)}</Badge>,
              day(item.paid_at),
              day(item.created_at),
            ]}
          />
        </TabsContent>

        <TabsContent value="seats">
          <DataTable<any>
            head={['User', 'Plan', 'Status', 'Assigned']}
            rows={seats.data ?? []}
            loading={seats.isLoading}
            message="No seats assigned"
            render={(item) => [
              item.user?.email,
              item.plan_name ?? '—',
              <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Revoked'}</Badge>,
              day(item.assigned_at),
            ]}
          />
        </TabsContent>

        <TabsContent value="credits">
          <DataTable<any>
            head={['User', 'Amount', 'Reason', 'State', 'Created']}
            rows={credits.data ?? []}
            loading={credits.isLoading}
            message="No credits issued"
            render={(item) => [
              item.user?.email,
              naira(item.amount_kobo),
              item.reason,
              <Badge variant={item.consumed ? 'secondary' : 'default'}>{item.consumed ? 'Used' : 'Available'}</Badge>,
              day(item.created_at),
            ]}
          />
        </TabsContent>
      </Tabs>
      {editing && <PlanDialog plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};
