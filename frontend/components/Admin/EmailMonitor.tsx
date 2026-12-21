import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, RefreshCw, Search, X } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { systemApi } from '../../services/api/system';
import { SEO } from '../SEO';
import { AdminPage, LoadError, Pager, StatCards, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';

const PAGE_SIZE = 30;
const empty = { search: '', provider: 'all', status: 'all', template_key: '', date_from: '', date_to: '' };

const config = {
  sent: { label: 'Sent', color: '#10b981' },
  failed: { label: 'Failed', color: '#ef4444' },
  quota_exhausted: { label: 'Quota exhausted', color: '#f59e0b' },
  throttled: { label: 'Throttled', color: '#64748b' },
} satisfies ChartConfig;

const series = Object.keys(config) as (keyof typeof config)[];

const ChartCard: React.FC<{ title: string; hasData: boolean; children: React.ReactElement }> = ({ title, hasData, children }) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="text-base">{title}</CardTitle>
    </CardHeader>
    <CardContent className="p-4 pt-0">
      {hasData ? (
        <ChartContainer config={config} className="aspect-auto h-72 w-full">
          {children}
        </ChartContainer>
      ) : (
        <p className="flex h-72 items-center justify-center text-sm text-muted-foreground">No data for these filters</p>
      )}
    </CardContent>
  </Card>
);

export const EmailMonitor: React.FC = () => {
  const [form, setForm] = useState(empty);
  const [page, setPage] = useState(1);
  const filters = {
    search: form.search.trim() || undefined,
    provider: form.provider === 'all' ? undefined : form.provider,
    status: form.status === 'all' ? undefined : form.status,
    template_key: form.template_key.trim() || undefined,
    date_from: form.date_from || undefined,
    date_to: form.date_to || undefined,
  };
  const overview = useQuery({
    queryKey: ['email', 'overview', filters],
    queryFn: () => systemApi.getEmailOverview(filters),
    placeholderData: keepPreviousData,
  });
  const providers = useQuery({ queryKey: ['email', 'overview', {}], queryFn: () => systemApi.getEmailOverview() });
  const logs = useQuery({
    queryKey: ['email', 'logs', filters, page],
    queryFn: () => systemApi.getEmailLogs({ ...filters, page }),
    placeholderData: keepPreviousData,
  });
  const rows = logs.data?.results ?? [];
  const count = logs.data?.count ?? 0;
  const summary = overview.data?.summary;

  const set = (key: keyof typeof empty, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setPage(1);
  };
  const refresh = () => {
    overview.refetch();
    providers.refetch();
    logs.refetch();
  };
  const exportCsv = async () => {
    try {
      const url = URL.createObjectURL(await systemApi.exportEmailLogs(filters));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'presently-email-delivery-logs.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Export failed'));
    }
  };

  return (
    <AdminPage
      title="Email Monitor"
      description="Delivery health, provider failover and quota tracking"
      actions={
        <>
          <Button variant="outline" onClick={refresh}>
            <RefreshCw className={overview.isFetching || logs.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportCsv}>
            <Download className="size-4" />
            Export CSV
          </Button>
        </>
      }
    >
      <SEO title="Email Monitor | Admin | Presently" description="Monitor email provider usage, failures, and quota failover." />
      {(overview.isError || logs.isError) && <LoadError message="Failed to load email data." onRetry={refresh} />}
      <StatCards
        stats={[
          { label: 'Total attempts', value: summary?.total_attempts ?? '—' },
          { label: 'Sent', value: summary?.sent_count ?? '—' },
          { label: 'Failed', value: summary?.failed_count ?? '—' },
          { label: 'Quota exhausted', value: summary?.quota_exhausted_count ?? '—' },
          { label: 'Throttled', value: summary?.throttled_count ?? '—' },
          { label: 'Success rate', value: summary ? `${summary.success_rate}%` : '—' },
        ]}
      />
      <Card>
        <CardContent className="grid gap-2 p-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search subject, provider, template, error"
              value={form.search}
              onChange={(event) => set('search', event.target.value)}
            />
          </div>
          <Select value={form.provider} onValueChange={(value) => set('provider', value)}>
            <SelectTrigger aria-label="Provider">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All providers</SelectItem>
              {(providers.data?.providers ?? []).map((item) => (
                <SelectItem key={item.provider} value={item.provider}>
                  {item.provider}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={form.status} onValueChange={(value) => set('status', value)}>
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {series.map((key) => (
                <SelectItem key={key} value={key}>
                  {config[key].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input placeholder="Template key" value={form.template_key} onChange={(event) => set('template_key', event.target.value)} />
          <Input type="date" aria-label="From date" value={form.date_from} onChange={(event) => set('date_from', event.target.value)} />
          <Input type="date" aria-label="To date" value={form.date_to} onChange={(event) => set('date_to', event.target.value)} />
          <Button
            variant="ghost"
            onClick={() => {
              setForm(empty);
              setPage(1);
            }}
          >
            <X className="size-4" />
            Reset filters
          </Button>
        </CardContent>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Daily delivery trend" hasData={!!overview.data?.daily_trends.length}>
          <AreaChart data={overview.data?.daily_trends}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} width={32} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {series.map((key) => (
              <Area key={key} dataKey={key} type="monotone" stroke={`var(--color-${key})`} fill={`var(--color-${key})`} fillOpacity={0.2} dot />
            ))}
          </AreaChart>
        </ChartCard>
        <ChartCard title="Provider performance" hasData={!!overview.data?.providers.length}>
          <BarChart data={overview.data?.providers}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="provider" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} width={32} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {series.map((key) => (
              <Bar key={key} dataKey={key} fill={`var(--color-${key})`} radius={4} />
            ))}
          </BarChart>
        </ChartCard>
      </div>
      <Card>
        <CardHeader className="p-4">
          <CardTitle className="text-base">Delivery logs</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4 pt-0">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Template</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Recipients</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={7} loading={logs.isLoading} empty={rows.length === 0} message="No email logs found" />
                {rows.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Badge variant={log.status === 'failed' ? 'destructive' : log.status === 'sent' ? 'default' : 'secondary'}>
                        {config[log.status]?.label ?? log.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{log.provider}</TableCell>
                    <TableCell>{log.template_key || '—'}</TableCell>
                    <TableCell className="max-w-xs">
                      <p className="truncate">{log.subject || '—'}</p>
                      {log.error_message && (
                        <p className="truncate text-xs text-destructive" title={log.error_message}>
                          {log.error_message}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">{log.recipient_count}</TableCell>
                    <TableCell className="tabular-nums">{log.duration_ms ? `${log.duration_ms}ms` : '—'}</TableCell>
                    <TableCell className="whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager summary={`${count} rows`} page={page} pages={Math.max(1, Math.ceil(count / PAGE_SIZE))} onChange={setPage} />
        </CardContent>
      </Card>
    </AdminPage>
  );
};
