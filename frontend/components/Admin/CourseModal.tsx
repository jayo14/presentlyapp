import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Course, Department, Institution } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { apiErrorMessage } from './EntityForm';

interface CourseModalProps {
  course?: Course;
  departments: Department[];
  institutions: Institution[];
  onSave: (data: Partial<Course>) => Promise<void>;
  onClose: () => void;
}

export const CourseModal: React.FC<CourseModalProps> = ({ course, departments, institutions, onSave, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [institutionChoice, setInstitutionChoice] = useState<number>();
  const [collegeId, setCollegeId] = useState<number>();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Partial<Course>>({
    department: course?.department ?? [],
    code: course?.code ?? '',
    title: course?.title ?? '',
    description: course?.description ?? '',
    credit_units: course?.credit_units ?? 3,
    semester: course?.semester ?? '',
    level: course?.level ?? '',
    is_active: course?.is_active ?? true,
  });

  const selected = form.department ?? [];
  const institutionId = institutionChoice ?? departments.find((item) => selected.includes(item.id))?.institution;
  const colleges = useQuery({
    queryKey: ['org', 'colleges', institutionId],
    queryFn: () => institutionsApi.getCollegesByInstitution(institutionId!),
    enabled: !!institutionId,
  });
  const term = search.trim().toLowerCase();
  const options = departments.filter(
    (item) =>
      item.institution === institutionId &&
      (!collegeId || item.college === collegeId) &&
      `${item.name} ${item.code}`.toLowerCase().includes(term)
  );

  const set = <K extends keyof Course>(field: K, value: Course[K]) => setForm((current) => ({ ...current, [field]: value }));
  const toggle = (id: number) =>
    set('department', selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.code?.trim()) return setError('Course code is required');
    if (!form.title?.trim()) return setError('Course title is required');
    if (!selected.length) return setError('Select at least one department');
    if (!form.credit_units || form.credit_units < 1) return setError('Credit units must be at least 1');
    setLoading(true);
    setError(null);
    try {
      await onSave(form);
    } catch (failure) {
      setError(apiErrorMessage(failure, 'Failed to save course'));
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{course ? 'Edit course' : 'New course'}</DialogTitle>
          <DialogDescription>Assign the course to one or more departments.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="course-institution">Institution</Label>
              <Select
                value={institutionId ? String(institutionId) : ''}
                onValueChange={(value) => {
                  setInstitutionChoice(Number(value));
                  setCollegeId(undefined);
                }}
              >
                <SelectTrigger id="course-institution">
                  <SelectValue placeholder="Select institution" />
                </SelectTrigger>
                <SelectContent>
                  {institutions.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-college">College</Label>
              <Select
                value={collegeId ? String(collegeId) : 'all'}
                onValueChange={(value) => setCollegeId(value === 'all' ? undefined : Number(value))}
                disabled={!institutionId}
              >
                <SelectTrigger id="course-college">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All colleges</SelectItem>
                  {colleges.data?.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="course-department-search">Departments ({selected.length} selected)</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="course-department-search"
                className="pl-9"
                placeholder="Search departments..."
                value={search}
                disabled={!institutionId}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <ScrollArea className="h-36 rounded-md border">
              <div className="grid gap-3 p-3 sm:grid-cols-2">
                {options.map((item) => (
                  <Label key={item.id} className="flex items-center gap-2 font-normal">
                    <Checkbox checked={selected.includes(item.id)} onCheckedChange={() => toggle(item.id)} />
                    {item.name} ({item.code})
                  </Label>
                ))}
                {!options.length && (
                  <p className="text-sm text-muted-foreground">
                    {institutionId ? 'No departments found' : 'Select an institution first'}
                  </p>
                )}
              </div>
            </ScrollArea>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="course-code">Course code</Label>
              <Input id="course-code" placeholder="e.g. CSC 301" value={form.code} onChange={(event) => set('code', event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-units">Credit units</Label>
              <Input
                id="course-units"
                type="number"
                min={1}
                value={form.credit_units || ''}
                onChange={(event) => set('credit_units', Number(event.target.value))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="course-title">Course title</Label>
            <Input id="course-title" placeholder="e.g. Data Structures" value={form.title} onChange={(event) => set('title', event.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="course-level">Level</Label>
              <Select value={form.level || undefined} onValueChange={(value) => set('level', value)}>
                <SelectTrigger id="course-level">
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  {['100', '200', '300', '400', '500'].map((level) => (
                    <SelectItem key={level} value={level}>
                      {level} Level
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-semester">Semester</Label>
              <Select value={form.semester || undefined} onValueChange={(value) => set('semester', value)}>
                <SelectTrigger id="course-semester">
                  <SelectValue placeholder="Select semester" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FIRST">First semester</SelectItem>
                  <SelectItem value="SECOND">Second semester</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="course-description">Description</Label>
            <Textarea id="course-description" rows={3} value={form.description} onChange={(event) => set('description', event.target.value)} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <Label htmlFor="course-active">Active</Label>
              <p className="text-sm text-muted-foreground">Inactive courses no longer appear in this list.</p>
            </div>
            <Switch id="course-active" checked={form.is_active} onCheckedChange={(value) => set('is_active', value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {course ? 'Save changes' : 'Create course'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CourseModal;
