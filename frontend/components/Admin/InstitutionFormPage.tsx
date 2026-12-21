import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Institution } from '../../types';
import { institutionsApi } from '../../services/api/institutions';
import { LoadError } from './AdminPage';
import { EntityForm, FormValues, SectionConfig } from './EntityForm';

const minLength = (length: number) => (value: string) =>
  value.length < length ? `Must be at least ${length} characters` : undefined;

const sections: SectionConfig[] = [
  {
    title: 'Basic profile',
    fields: [
      { name: 'full_name', label: 'Full legal name', required: true, wide: true, validate: minLength(3), placeholder: 'e.g. Lagos State University of Science and Technology' },
      { name: 'short_name', label: 'Display name', required: true, validate: minLength(2), placeholder: 'e.g. LASUSTECH' },
      { name: 'abbreviation', label: 'Short code', required: true, placeholder: 'e.g. LST' },
      {
        name: 'institution_type',
        label: 'Institution type',
        type: 'select',
        options: [
          { value: 'UNIVERSITY', label: 'University' },
          { value: 'POLYTECHNIC', label: 'Polytechnic' },
          { value: 'COLLEGE', label: 'College' },
          { value: 'INSTITUTE', label: 'Institute' },
        ],
      },
      { name: 'established_year', label: 'Established year', type: 'number' },
      { name: 'description', label: 'Description', type: 'textarea', wide: true },
    ],
  },
  {
    title: 'Location and contact',
    fields: [
      { name: 'country', label: 'Country', required: true, placeholder: 'e.g. Nigeria' },
      { name: 'state_province', label: 'State / province', required: true, placeholder: 'e.g. Lagos' },
      { name: 'city', label: 'City', required: true, placeholder: 'e.g. Ikorodu' },
      { name: 'postal_code', label: 'Postal code' },
      { name: 'address', label: 'Street address', type: 'textarea', required: true, wide: true, validate: minLength(5) },
      { name: 'website_url', label: 'Website URL', type: 'url', placeholder: 'https://' },
      { name: 'contact_email', label: 'Official email', type: 'email' },
      { name: 'contact_phone', label: 'Contact phone', type: 'tel', placeholder: '+234...' },
    ],
  },
  {
    title: 'Accreditation and status',
    fields: [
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
      { name: 'is_active', label: 'Active', type: 'switch', hint: 'Inactive institutions are hidden from non-admin users.' },
    ],
  },
];

const emptyValues: FormValues = {
  full_name: '',
  short_name: '',
  abbreviation: '',
  institution_type: 'UNIVERSITY',
  established_year: new Date().getFullYear(),
  country: '',
  state_province: '',
  city: '',
  address: '',
  accreditation_status: 'ACCREDITED',
  is_active: true,
};

export const InstitutionFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editing = !!id && id !== 'new';
  const { data, isError, refetch } = useQuery({
    queryKey: ['org', 'institution', Number(id)],
    queryFn: () => institutionsApi.getInstitutionById(Number(id)),
    enabled: editing,
    gcTime: 0,
  });

  if (editing && isError) return <LoadError message="Failed to load institution." onRetry={() => refetch()} />;
  if (editing && !data) return <Skeleton className="h-96 w-full" />;

  const back = () => navigate('/dashboard/institutions');
  const save = async (values: FormValues) => {
    if (editing) await institutionsApi.updateInstitution(Number(id), values as Partial<Institution>);
    else await institutionsApi.createInstitution(values as Omit<Institution, 'id'>);
    await queryClient.invalidateQueries({ queryKey: ['org'] });
    toast.success(editing ? 'Institution updated' : 'Institution created');
    back();
  };

  return (
    <EntityForm
      title={editing ? 'Edit institution' : 'New institution'}
      description="Institution profile and settings"
      backLabel="Back to institutions"
      onBack={back}
      sections={sections}
      initialValues={data ?? emptyValues}
      submitLabel={editing ? 'Save changes' : 'Create institution'}
      onSubmit={save}
    />
  );
};

export default InstitutionFormPage;
