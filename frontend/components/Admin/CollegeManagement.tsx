import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { College, Institution } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, StatCards, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';
import { RowActions } from './RowActions';
import { DepartmentManagement } from './DepartmentManagement';

interface CollegeManagementProps {
  institution: Institution;
  onBack: () => void;
}

const CollegeList: React.FC<CollegeManagementProps> = ({ institution, onBack }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const base = `/dashboard/institutions/${institution.id}/colleges`;
  const colleges = useQuery({
    queryKey: ['org', 'colleges', institution.id],
    queryFn: () => institutionsApi.getCollegesByInstitution(institution.id),
  });
  const departments = useQuery({
    queryKey: ['org', 'departments', { institution: institution.id }],
    queryFn: () => institutionsApi.getDepartmentsByInstitution(institution.id),
  });

  const data = colleges.data ?? [];
  const term = search.trim().toLowerCase();
  const rows = data.filter((item) => `${item.name} ${item.code}`.toLowerCase().includes(term));
  const departmentCount = (collegeId: number) =>
    departments.data?.filter((item) => item.college === collegeId).length ?? '—';

  const remove = (college: College) =>
    setConfirmation({
      title: `Delete ${college.name}?`,
      description: 'This also deletes all departments within it. This cannot be undone.',
      action: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await institutionsApi.deleteCollege(college.id);
          await queryClient.invalidateQueries({ queryKey: ['org'] });
          toast.success('College deleted');
        } catch (error) {
          toast.error(apiErrorMessage(error, 'Failed to delete college'));
        }
      },
    });

  return (
    <AdminPage
      title={institution.full_name}
      description="Colleges and faculties"
      actions={
        <Button onClick={() => navigate(`${base}/new`)}>
          <Plus className="size-4" />
          Add college
        </Button>
      }
    >
      <Button variant="ghost" size="sm" className="-mt-2 w-fit" onClick={onBack}>
        <ArrowLeft className="size-4" />
        Back to institutions
      </Button>
      {colleges.isError && <LoadError message="Failed to load colleges." onRetry={() => colleges.refetch()} />}
      <StatCards
        stats={[
          { label: 'Total colleges', value: colleges.data?.length ?? '—' },
          { label: 'Total departments', value: departments.data?.length ?? '—' },
        ]}
      />
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search colleges by name or code..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>College</TableHead>
                  <TableHead>Dean</TableHead>
                  <TableHead>Office</TableHead>
                  <TableHead>Departments</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={6} loading={colleges.isLoading} empty={rows.length === 0} message="No colleges found" />
                {rows.map((item) => (
                  <TableRow key={item.id} className="cursor-pointer" onClick={() => navigate(`${base}/${item.id}`)}>
                    <TableCell className="min-w-48">
                      <Button variant="link" className="h-auto p-0 text-left text-foreground">
                        {item.name}
                      </Button>
                      <p className="text-xs text-muted-foreground">{item.code}</p>
                    </TableCell>
                    <TableCell>{item.dean_name || '—'}</TableCell>
                    <TableCell>{item.office_location || '—'}</TableCell>
                    <TableCell className="tabular-nums">{departmentCount(item.id)}</TableCell>
                    <TableCell>
                      <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>
                    </TableCell>
                    <TableCell>
                      <RowActions label={item.name} onEdit={() => navigate(`${base}/${item.id}/edit`)} onDelete={() => remove(item)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};

export const CollegeManagement: React.FC<CollegeManagementProps> = ({ institution, onBack }) => {
  const { collegeId } = useParams<{ collegeId: string }>();
  const navigate = useNavigate();
  const { data, isError, refetch } = useQuery({
    queryKey: ['org', 'college', Number(collegeId)],
    queryFn: () => institutionsApi.getCollegeById(Number(collegeId)),
    enabled: !!collegeId,
  });

  if (!collegeId) return <CollegeList institution={institution} onBack={onBack} />;
  if (isError) return <LoadError message="Failed to load college." onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-96 w-full" />;
  return (
    <DepartmentManagement
      institution={institution}
      college={data}
      onBack={() => navigate(`/dashboard/institutions/${institution.id}`)}
    />
  );
};

export default CollegeManagement;
