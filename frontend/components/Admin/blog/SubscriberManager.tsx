import React, { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getAllSubscribers, unsubscribeUser } from '../../../src/lib/blog';
import { ConfirmDialog, Confirmation, LoadError, Pager, TableState } from '../AdminPage';
import { apiErrorMessage } from '../EntityForm';

const PAGE_SIZE = 30;

const cell = (value: unknown) => {
  const text = String(value);
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export const SubscriberManager: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const term = search.trim();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['blog', 'subscribers', page, term],
    queryFn: () => getAllSubscribers(page, term),
    placeholderData: keepPreviousData,
  });
  const rows = data?.results ?? [];

  const exportCsv = async () => {
    try {
      const all = [];
      for (let next = 1; ; next += 1) {
        const batch = await getAllSubscribers(next, term);
        all.push(...batch.results);
        if (!batch.next) break;
      }
      const lines = [
        ['Email', 'Source', 'Active', 'Subscribed at'],
        ...all.map((item) => [item.email, item.source, item.is_active, item.subscribed_at]),
      ];
      const url = URL.createObjectURL(new Blob([lines.map((line) => line.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'subscribers.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Export failed'));
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-4">
        {isError && <LoadError message="Failed to load subscribers." onRetry={() => refetch()} />}
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by email..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
            <Download className="size-4" />
            Export CSV
          </Button>
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Subscribed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState columns={5} loading={isLoading} empty={rows.length === 0} message="No subscribers found" />
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.email}</TableCell>
                  <TableCell>{item.source}</TableCell>
                  <TableCell>{new Date(item.subscribed_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Unsubscribed'}</Badge>
                  </TableCell>
                  <TableCell>
                    {item.is_active && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setConfirmation({
                            title: 'Unsubscribe this address?',
                            description: item.email,
                            action: 'Unsubscribe',
                            destructive: true,
                            onConfirm: async () => {
                              try {
                                await unsubscribeUser(item.id);
                                await queryClient.invalidateQueries({ queryKey: ['blog', 'subscribers'] });
                                toast.success('Unsubscribed');
                              } catch (error) {
                                toast.error(apiErrorMessage(error, 'Failed to unsubscribe'));
                              }
                            },
                          })
                        }
                      >
                        Unsubscribe
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pager
          summary={`${data?.count ?? 0} subscribers`}
          page={page}
          pages={Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE))}
          onChange={setPage}
        />
      </CardContent>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </Card>
  );
};
