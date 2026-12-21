import React, { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Download, Info, Loader2, RefreshCw, Search, TriangleAlert, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { systemApi } from '../../services/api/system';
import { SEO } from '../SEO';
import { AdminPage, LoadError } from './AdminPage';

const LEVELS = {
  info: { icon: Info, color: 'text-blue-500', label: 'Info' },
  success: { icon: CheckCircle2, color: 'text-emerald-500', label: 'Success' },
  warning: { icon: TriangleAlert, color: 'text-amber-500', label: 'Warning' },
  error: { icon: XCircle, color: 'text-red-500', label: 'Error' },
};

const EVENT_TYPES = [
  { value: 'all', label: 'All events' },
  { value: 'AUTH', label: 'Auth' },
  { value: 'SYSTEM', label: 'System' },
  { value: 'CONFIG', label: 'Config' },
  { value: 'SECURITY', label: 'Security' },
  { value: 'ERROR', label: 'Error' },
];

export const AuditLogs: React.FC = () => {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  const filters = { search: search || undefined, event_type: type === 'all' ? undefined : type };
  const logs = useQuery({
    queryKey: ['system', 'logs', filters, page],
    queryFn: () => systemApi.getLogs({ ...filters, page }),
    placeholderData: keepPreviousData,
  });
  const rows = logs.data?.results ?? [];

  const exportCsv = async () => {
    setExporting(true);
    try {
      const blob = await systemApi.exportLogs(filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'presently-audit-logs.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminPage
      title="Audit logs"
      description="Track system activities and security events."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => logs.refetch()} disabled={logs.isFetching}>
            <RefreshCw className={logs.isFetching ? 'animate-spin' : ''} /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={exporting}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />} Export CSV
          </Button>
        </>
      }
    >
      <SEO title="System Logs | Admin | Presently" description="View and audit system activity logs on Presently." />

      {logs.isError && <LoadError message="The log service did not respond." onRetry={() => logs.refetch()} />}

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search logs" placeholder="Search action, user or IP..." className="pl-9" value={input} onChange={(e) => setInput(e.target.value)} />
            </div>
            <Select value={type} onValueChange={(value) => { setType(value); setPage(1); }}>
              <SelectTrigger className="sm:w-44" aria-label="Event type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EVENT_TYPES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Level</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.isLoading ? (
                  Array.from({ length: 6 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}><Skeleton className="h-5 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No logs found.</TableCell>
                  </TableRow>
                ) : (
                  rows.map((log) => {
                    const { icon: Icon, color, label } = LEVELS[log.level] ?? LEVELS.info;
                    return (
                      <TableRow key={log.id}>
                        <TableCell>
                          <Badge variant="outline" className="gap-1 font-normal">
                            <Icon className={`size-3 ${color}`} /> {label}
                          </Badge>
                        </TableCell>
                        <TableCell className="min-w-52 font-medium">{log.action}</TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{log.user_name || log.ip_address || 'System'}</TableCell>
                        <TableCell>{log.user_role ? <Badge variant="secondary">{log.user_role}</Badge> : '—'}</TableCell>
                        <TableCell className="whitespace-nowrap text-right text-muted-foreground">
                          {new Date(log.timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>{logs.data?.count ?? 0} {logs.data?.count === 1 ? 'event' : 'events'} · page {page}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={!logs.data?.previous || logs.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={!logs.data?.next || logs.isFetching} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </AdminPage>
  );
};
