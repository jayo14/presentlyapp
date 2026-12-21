import React, { useState } from 'react';
import { CheckCircle2, Info, TriangleAlert, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import type { AdminRecentActivity } from '../../services/api/system';

const TYPES = {
  success: { icon: CheckCircle2, color: 'text-emerald-500', label: 'Success' },
  info: { icon: Info, color: 'text-blue-500', label: 'Info' },
  warning: { icon: TriangleAlert, color: 'text-amber-500', label: 'Warning' },
  error: { icon: XCircle, color: 'text-red-500', label: 'Error' },
};

const PAGE_SIZE = 8;

function relative(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export const RecentActivity: React.FC<{ items?: AdminRecentActivity[]; loading: boolean }> = ({ items = [], loading }) => {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const rows = filter === 'all' ? items : items.filter((item) => item.type === filter);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Latest platform events</CardDescription>
        </div>
        <Tabs value={filter} onValueChange={(v) => { setFilter(v); setPage(0); }}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="warning">Warnings</TabsTrigger>
            <TabsTrigger value="error">Errors</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-28">Type</TableHead>
                <TableHead>Event</TableHead>
                <TableHead className="w-28 text-right">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={3}><Skeleton className="h-5 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">No events.</TableCell>
                </TableRow>
              ) : (
                rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE).map((item) => {
                  const { icon: Icon, color, label } = TYPES[item.type] ?? TYPES.info;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Badge variant="outline" className="gap-1 font-normal">
                          <Icon className={`size-3 ${color}`} /> {label}
                        </Badge>
                      </TableCell>
                      <TableCell className="min-w-48">{item.message}</TableCell>
                      <TableCell className="whitespace-nowrap text-right text-muted-foreground">{relative(item.timestamp)}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>Page {current + 1} of {pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
