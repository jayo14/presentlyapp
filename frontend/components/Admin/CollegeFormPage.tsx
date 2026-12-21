import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { College } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { LoadError } from './AdminPage';
import { EntityForm, FormValues, SectionConfig } from './EntityForm';

const sections: SectionConfig[] = [
  {
    title: 'College details',
    fields: [
      { name: 'name', label: 'College name', required: true, wide: true, placeholder: 'e.g. College of Engineering' },
      { name: 'code', label: 'College code', required: true, uppercase: true, placeholder: 'e.g. COE' },
      { name: 'abbreviation', label: 'Abbreviation', required: true },
      { name: 'description', label: 'Description', type: 'textarea', wide: true },
      { name: 'established_year', label: 'Established year', type: 'number' },
    ],
  },
  {
    title: 'Administration and contact',
    fields: [
      { name: 'dean_name', label: 'Dean name' },
      { name: 'dean_email', label: 'Dean email', type: 'email' },
      { name: 'contact_email', label: 'Official email', type: 'email' },
      { name: 'contact_phone', label: 'Contact phone', type: 'tel', placeholder: '+234...' },
      { name: 'website_url', label: 'Website URL', type: 'url', wide: true, placeholder: 'https://' },
    ],
  },
  {
    title: 'Location and status',
    fields: [
      { name: 'building_block', label: 'Building block', placeholder: 'e.g. Block G' },
      { name: 'office_location', label: 'Office location', placeholder: 'e.g. Room 302' },
      { name: 'is_active', label: 'Active', type: 'switch', hint: 'Inactive colleges are hidden from non-admin users.' },
    ],
  },
];

const emptyValues: FormValues = {
  name: '',
  code: '',
  abbreviation: '',
  established_year: new Date().getFullYear(),
  is_active: true,
};

export const CollegeFormPage: React.FC = () => {
  const { id, collegeId } = useParams<{ id: string; collegeId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editing = !!collegeId && collegeId !== 'new';
  const institution = useQuery({
    queryKey: ['org', 'institution', Number(id)],
    queryFn: () => institutionsApi.getInstitutionById(Number(id)),
  });
  const college = useQuery({
    queryKey: ['org', 'college', Number(collegeId)],
    queryFn: () => institutionsApi.getCollegeById(Number(collegeId)),
    enabled: editing,
    gcTime: 0,
  });

  if (editing && college.isError) return <LoadError message="Failed to load college." onRetry={() => college.refetch()} />;
  if (editing && !college.data) return <Skeleton className="h-96 w-full" />;

  const back = () => navigate(`/dashboard/institutions/${id}`);
  const save = async (values: FormValues) => {
    if (editing) await institutionsApi.updateCollege(Number(collegeId), values as Partial<College>);
    else await institutionsApi.createCollege({ ...values, institution: Number(id) } as Omit<College, 'id'>);
    await queryClient.invalidateQueries({ queryKey: ['org'] });
    toast.success(editing ? 'College updated' : 'College created');
    back();
  };

  return (
    <EntityForm
      title={editing ? 'Edit college' : 'New college'}
      description={institution.data?.full_name}
      backLabel="Back to colleges"
      onBack={back}
      sections={sections}
      initialValues={college.data ?? emptyValues}
      submitLabel={editing ? 'Save changes' : 'Create college'}
      onSubmit={save}
    />
  );
};

export default CollegeFormPage;
