import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Department } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { LoadError } from './AdminPage';
import { EntityForm, FormValues, SectionConfig } from './EntityForm';

const between = (min: number, max: number) => (value: string) =>
  value.length < min || value.length > max ? `Must be ${min} to ${max} characters` : undefined;

const sections: SectionConfig[] = [
  {
    title: 'Department details',
    fields: [
      { name: 'name', label: 'Department name', required: true, wide: true, validate: between(3, 200), placeholder: 'e.g. Computer Science' },
      {
        name: 'code',
        label: 'Department code',
        required: true,
        uppercase: true,
        placeholder: 'e.g. CSC',
        hint: '2 to 10 uppercase letters or numbers',
        validate: (value) => (/^[A-Z0-9]{2,10}$/.test(value) ? undefined : 'Code must be 2 to 10 uppercase letters or numbers'),
      },
      { name: 'abbreviation', label: 'Abbreviation', required: true, validate: between(2, 20), placeholder: 'e.g. COMP SCI' },
      { name: 'description', label: 'Description', type: 'textarea', wide: true },
      { name: 'established_year', label: 'Established year', type: 'number' },
      {
        name: 'accreditation_status',
        label: 'Accreditation status',
        type: 'select',
        options: [
          { value: 'ACCREDITED', label: 'Fully accredited' },
          { value: 'PROVISIONAL', label: 'Provisional' },
          { value: 'PENDING', label: 'Pending review' },
        ],
      },
    ],
  },
  {
    title: 'Leadership and contact',
    fields: [
      { name: 'head_of_department_name', label: 'HOD name' },
      { name: 'head_of_department_email', label: 'HOD email', type: 'email' },
      { name: 'contact_email', label: 'Official email', type: 'email' },
      { name: 'contact_phone', label: 'Contact phone', type: 'tel', placeholder: '+234...' },
      { name: 'office_location', label: 'Office location', wide: true },
      { name: 'website_url', label: 'Website URL', type: 'url', wide: true, placeholder: 'https://' },
    ],
  },
  {
    title: 'Status',
    fields: [{ name: 'is_active', label: 'Active', type: 'switch', hint: 'Inactive departments are hidden from non-admin users.' }],
  },
];

const emptyValues: FormValues = {
  name: '',
  code: '',
  abbreviation: '',
  established_year: new Date().getFullYear(),
  accreditation_status: 'PENDING',
  is_active: true,
};

export const DepartmentFormPage: React.FC = () => {
  const { id, collegeId, deptId } = useParams<{ id: string; collegeId: string; deptId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editing = !!deptId && deptId !== 'new';
  const college = useQuery({
    queryKey: ['org', 'college', Number(collegeId)],
    queryFn: () => institutionsApi.getCollegeById(Number(collegeId)),
  });
  const department = useQuery({
    queryKey: ['org', 'department', Number(deptId)],
    queryFn: () => institutionsApi.getDepartmentById(Number(deptId)),
    enabled: editing,
    gcTime: 0,
  });

  if (editing && department.isError) {
    return <LoadError message="Failed to load department." onRetry={() => department.refetch()} />;
  }
  if (editing && !department.data) return <Skeleton className="h-96 w-full" />;

  const back = () => navigate(`/dashboard/institutions/${id}/colleges/${collegeId}`);
  const save = async (values: FormValues) => {
    if (editing) await institutionsApi.updateDepartment(Number(deptId), values as Partial<Department>);
    else {
      await institutionsApi.createDepartment({
        ...values,
        institution: Number(id),
        college: Number(collegeId),
      } as Omit<Department, 'id'>);
    }
    await queryClient.invalidateQueries({ queryKey: ['org'] });
    toast.success(editing ? 'Department updated' : 'Department created');
    back();
  };

  return (
    <EntityForm
      title={editing ? 'Edit department' : 'New department'}
      description={college.data?.name}
      backLabel="Back to departments"
      onBack={back}
      sections={sections}
      initialValues={department.data ?? emptyValues}
      submitLabel={editing ? 'Save changes' : 'Create department'}
      onSubmit={save}
    />
  );
};

export default DepartmentFormPage;
