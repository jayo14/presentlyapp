import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { College, Department, Institution } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { SEO } from '../SEO';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';
import { RowActions } from './RowActions';

interface DepartmentManagementProps {
  institution?: Institution;
  college?: College;
  onBack?: () => void;
}

export const DepartmentManagement: React.FC<DepartmentManagementProps> = ({ institution, college, onBack }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [institutionChoice, setInstitutionChoice] = useState<number>();
  const [collegeChoice, setCollegeChoice] = useState<number>();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const institutions = useQuery({
    queryKey: ['org', 'institutions'],
    queryFn: institutionsApi.getAllInstitutions,
    enabled: !institution,
  });
  const institutionId = institution?.id ?? institutionChoice ?? institutions.data?.[0]?.id;
  const colleges = useQuery({
    queryKey: ['org', 'colleges', institutionId],
    queryFn: () => institutionsApi.getCollegesByInstitution(institutionId!),
    enabled: !college && !!institutionId,
  });
  const collegeId = college?.id ?? collegeChoice ?? colleges.data?.[0]?.id;
  const filter = collegeId ? { college: collegeId } : { institution: institutionId };
  const departments = useQuery({
    queryKey: ['org', 'departments', filter],
    queryFn: () => institutionsApi.getDepartmentsByFilter(filter),
    enabled: !!(collegeId || institutionId),
  });

  const term = search.trim().toLowerCase();
  const rows = (departments.data ?? []).filter((item) =>
    `${item.name} ${item.code} ${item.abbreviation}`.toLowerCase().includes(term)
  );
  const base = `/dashboard/institutions/${institutionId}/colleges/${collegeId}/departments`;

  const remove = (department: Department) =>
    setConfirmation({
      title: `Delete ${department.name}?`,
      description: 'This cannot be undone.',
      action: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await institutionsApi.deleteDepartment(department.id);
          await queryClient.invalidateQueries({ queryKey: ['org'] });
          toast.success('Department deleted');
        } catch (error) {
          toast.error(apiErrorMessage(error, 'Failed to delete department'));
        }
      },
    });

  return (
    <AdminPage
      title={college?.name ?? institution?.full_name ?? 'Departments'}
      description={college ? 'Departments in this college' : 'Academic departments'}
      actions={
        <Button disabled={!institutionId || !collegeId} onClick={() => navigate(`${base}/new`)}>
          <Plus className="size-4" />
          Add department
        </Button>
      }
    >
      <SEO title="Departments | Admin | Presently" description="Manage academic departments across institutions and colleges." />
      {onBack && (
        <Button variant="ghost" size="sm" className="-mt-2 w-fit" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Back to colleges
        </Button>
      )}
      {departments.isError && <LoadError message="Failed to load departments." onRetry={() => departments.refetch()} />}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-2 md:flex-row">
            {!institution && (
              <Select
                value={institutionId ? String(institutionId) : ''}
                onValueChange={(value) => {
                  setInstitutionChoice(Number(value));
                  setCollegeChoice(undefined);
                }}
              >
                <SelectTrigger className="md:w-64" aria-label="Institution">
                  <SelectValue placeholder="Select institution" />
                </SelectTrigger>
                <SelectContent>
                  {institutions.data?.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {!college && (
              <Select
                value={collegeId ? String(collegeId) : ''}
                onValueChange={(value) => setCollegeChoice(Number(value))}
                disabled={!colleges.data?.length}
              >
                <SelectTrigger className="md:w-64" aria-label="College">
                  <SelectValue placeholder="Select college" />
                </SelectTrigger>
                <SelectContent>
                  {colleges.data?.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search departments..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Head</TableHead>
                  <TableHead>Office</TableHead>
                  <TableHead>Accreditation</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={6} loading={departments.isLoading} empty={rows.length === 0} message="No departments found" />
                {rows.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="min-w-48">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.code} · {item.abbreviation}
                      </p>
                    </TableCell>
                    <TableCell>{item.head_of_department_name || '—'}</TableCell>
                    <TableCell>{item.office_location || '—'}</TableCell>
                    <TableCell className="capitalize">{item.accreditation_status?.toLowerCase() ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>
                    </TableCell>
                    <TableCell>
                      <RowActions
                        label={item.name}
                        onEdit={() =>
                          navigate(`/dashboard/institutions/${item.institution}/colleges/${item.college}/departments/${item.id}/edit`)
                        }
                        onDelete={() => remove(item)}
                      />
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

export default DepartmentManagement;
