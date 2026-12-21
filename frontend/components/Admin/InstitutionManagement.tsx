import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Institution } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { SEO } from '../SEO';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, Pager, StatCards, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';
import { RowActions } from './RowActions';
import CollegeManagement from './CollegeManagement';

const PAGE_SIZE = 15;

const InstitutionList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['org', 'institutions'],
    queryFn: institutionsApi.getAllInstitutions,
  });

  const term = search.trim().toLowerCase();
  const filtered = data.filter(
    (item) =>
      (type === 'all' || item.institution_type === type) &&
      `${item.full_name} ${item.short_name}`.toLowerCase().includes(term)
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const remove = (institution: Institution) =>
    setConfirmation({
      title: `Delete ${institution.short_name}?`,
      description: 'This also deletes all of its colleges and departments. This cannot be undone.',
      action: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await institutionsApi.deleteInstitution(institution.id);
          await queryClient.invalidateQueries({ queryKey: ['org'] });
          toast.success('Institution deleted');
        } catch (error) {
          toast.error(apiErrorMessage(error, 'Failed to delete institution'));
        }
      },
    });

  return (
    <AdminPage
      title="Institutions"
      description="Educational organizations and their hierarchy"
      actions={
        <Button onClick={() => navigate('/dashboard/institutions/new')}>
          <Plus className="size-4" />
          Add institution
        </Button>
      }
    >
      <SEO title="Institutions | Admin | Presently" description="Manage educational institutions and their colleges and departments." />
      {isError && <LoadError message="Failed to load institutions." onRetry={() => refetch()} />}
      <StatCards
        stats={[
          { label: 'Total institutions', value: isLoading ? '—' : data.length },
          { label: 'Active institutions', value: isLoading ? '—' : data.filter((item) => item.is_active).length },
        ]}
      />
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search institutions..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select
              value={type}
              onValueChange={(value) => {
                setType(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="sm:w-48" aria-label="Institution type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="UNIVERSITY">Universities</SelectItem>
                <SelectItem value="POLYTECHNIC">Polytechnics</SelectItem>
                <SelectItem value="COLLEGE">Colleges</SelectItem>
                <SelectItem value="INSTITUTE">Institutes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Institution</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Accreditation</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={6} loading={isLoading} empty={rows.length === 0} message="No institutions found" />
                {rows.map((item) => (
                  <TableRow key={item.id} className="cursor-pointer" onClick={() => navigate(`/dashboard/institutions/${item.id}`)}>
                    <TableCell>
                      <div className="flex min-w-56 items-center gap-3">
                        <Avatar className="size-9 rounded-md">
                          <AvatarImage src={item.logo_url || undefined} alt="" />
                          <AvatarFallback className="rounded-md">
                            <Building2 className="size-4" />
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <Button variant="link" className="h-auto p-0 text-left text-foreground">
                            {item.full_name}
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            {item.short_name} · {item.abbreviation}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{item.institution_type?.toLowerCase() ?? '—'}</TableCell>
                    <TableCell>{[item.city, item.state_province || item.country].filter(Boolean).join(', ')}</TableCell>
                    <TableCell className="capitalize">{item.accreditation_status?.toLowerCase() ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>
                    </TableCell>
                    <TableCell>
                      <RowActions
                        label={item.short_name}
                        onEdit={() => navigate(`/dashboard/institutions/${item.id}/edit`)}
                        onDelete={() => remove(item)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager summary={`${filtered.length} institutions`} page={current} pages={pages} onChange={setPage} />
        </CardContent>
      </Card>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};

export const InstitutionManagement: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isError, refetch } = useQuery({
    queryKey: ['org', 'institution', Number(id)],
    queryFn: () => institutionsApi.getInstitutionById(Number(id)),
    enabled: !!id,
  });

  if (!id) return <InstitutionList />;
  if (isError) return <LoadError message="Failed to load institution." onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-96 w-full" />;
  return <CollegeManagement institution={data} onBack={() => navigate('/dashboard/institutions')} />;
};
