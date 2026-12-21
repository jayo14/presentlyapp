import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Course } from '../../types';
import { coursesApi } from '../../services/api/courses';
import { institutionsApi } from '../../services/api/institutions';
import { SEO } from '../SEO';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, Pager, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';
import { RowActions } from './RowActions';
import CourseModal from './CourseModal';

const PAGE_SIZE = 15;

const Filter: React.FC<{
  label: string;
  all: string;
  value?: number;
  disabled?: boolean;
  options: { id: number; name: string }[];
  onChange: (value?: number) => void;
}> = ({ label, all, value, disabled, options, onChange }) => (
  <Select
    value={value ? String(value) : 'all'}
    disabled={disabled}
    onValueChange={(next) => onChange(next === 'all' ? undefined : Number(next))}
  >
    <SelectTrigger aria-label={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">{all}</SelectItem>
      {options.map((option) => (
        <SelectItem key={option.id} value={String(option.id)}>
          {option.name}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

export const CourseManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [institutionId, setInstitutionId] = useState<number>();
  const [collegeId, setCollegeId] = useState<number>();
  const [departmentId, setDepartmentId] = useState<number>();
  const [editing, setEditing] = useState<Course | 'new' | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const courses = useQuery({ queryKey: ['org', 'courses'], queryFn: coursesApi.getAllCourses });
  const institutions = useQuery({ queryKey: ['org', 'institutions'], queryFn: institutionsApi.getAllInstitutions });
  const departments = useQuery({ queryKey: ['org', 'departments', {}], queryFn: institutionsApi.getAllDepartments });
  const colleges = useQuery({
    queryKey: ['org', 'colleges', institutionId],
    queryFn: () => institutionsApi.getCollegesByInstitution(institutionId!),
    enabled: !!institutionId,
  });

  const highlighted = courses.data?.find((item) => item.id === Number(params.get('highlight')));
  const current = editing ?? highlighted ?? null;
  const close = () => {
    setEditing(null);
    if (params.has('highlight')) setParams({}, { replace: true });
  };

  const scope = (departments.data ?? []).filter(
    (item) =>
      (!institutionId || item.institution === institutionId) &&
      (!collegeId || item.college === collegeId) &&
      (!departmentId || item.id === departmentId)
  );
  const scopeIds = new Set(scope.map((item) => item.id));
  const term = search.trim().toLowerCase();
  const filtered = (courses.data ?? []).filter(
    (item) =>
      (!(institutionId || collegeId || departmentId) || item.department.some((id) => scopeIds.has(id))) &&
      `${item.title} ${item.code} ${item.department_name ?? ''}`.toLowerCase().includes(term)
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const save = async (data: Partial<Course>) => {
    const payload = { ...data, level: data.level || null, semester: data.semester || null } as Partial<Course>;
    if (current && current !== 'new') await coursesApi.updateCourse(current.id, payload);
    else await coursesApi.createCourse(payload as Parameters<typeof coursesApi.createCourse>[0]);
    await queryClient.invalidateQueries({ queryKey: ['org', 'courses'] });
    toast.success(current === 'new' ? 'Course created' : 'Course updated');
    close();
  };

  const remove = (course: Course) =>
    setConfirmation({
      title: `Delete ${course.code}?`,
      description: `${course.title} will be permanently deleted.`,
      action: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await coursesApi.deleteCourse(course.id);
          await queryClient.invalidateQueries({ queryKey: ['org', 'courses'] });
          toast.success('Course deleted');
        } catch (error) {
          toast.error(apiErrorMessage(error, 'Failed to delete course'));
        }
      },
    });

  return (
    <AdminPage
      title="Courses"
      description="Manage courses across institutions"
      actions={
        <Button onClick={() => setEditing('new')}>
          <Plus className="size-4" />
          Add course
        </Button>
      }
    >
      <SEO title="Courses | Admin | Presently" description="Manage courses offered across departments and institutions." />
      {courses.isError && <LoadError message="Failed to load courses." onRetry={() => courses.refetch()} />}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="grid gap-2 md:grid-cols-3">
            <Filter
              label="Institution"
              all="All institutions"
              value={institutionId}
              options={(institutions.data ?? []).map((item) => ({ id: item.id, name: item.short_name }))}
              onChange={(value) => {
                setInstitutionId(value);
                setCollegeId(undefined);
                setDepartmentId(undefined);
                setPage(1);
              }}
            />
            <Filter
              label="College"
              all="All colleges"
              value={collegeId}
              disabled={!institutionId}
              options={colleges.data ?? []}
              onChange={(value) => {
                setCollegeId(value);
                setDepartmentId(undefined);
                setPage(1);
              }}
            />
            <Filter
              label="Department"
              all="All departments"
              value={departmentId}
              disabled={!collegeId}
              options={(departments.data ?? []).filter((item) => item.college === collegeId)}
              onChange={(value) => {
                setDepartmentId(value);
                setPage(1);
              }}
            />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search courses by title, code, or department..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Lecturer</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={8} loading={courses.isLoading} empty={rows.length === 0} message="No courses found" />
                {rows.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="min-w-48">
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.code}</p>
                    </TableCell>
                    <TableCell>{item.department_name || '—'}</TableCell>
                    <TableCell>{item.lecturer_name || '—'}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {[item.level, item.semester?.toLowerCase()].filter(Boolean).join(' · ') || '—'}
                    </TableCell>
                    <TableCell className="tabular-nums">{item.credit_units}</TableCell>
                    <TableCell className="tabular-nums">{item.enrolled_students_count ?? 0}</TableCell>
                    <TableCell>
                      <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>
                    </TableCell>
                    <TableCell>
                      <RowActions label={item.code} onEdit={() => setEditing(item)} onDelete={() => remove(item)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager summary={`${filtered.length} courses`} page={currentPage} pages={pages} onChange={setPage} />
        </CardContent>
      </Card>
      {current && (
        <CourseModal
          course={current === 'new' ? undefined : current}
          departments={departments.data ?? []}
          institutions={institutions.data ?? []}
          onSave={save}
          onClose={close}
        />
      )}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};

export default CourseManagement;
