import React, { useState } from 'react';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { AdminPage } from './AdminPage';

export interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'url' | 'tel' | 'number' | 'textarea' | 'select' | 'switch';
  required?: boolean;
  placeholder?: string;
  hint?: string;
  wide?: boolean;
  uppercase?: boolean;
  options?: { value: string; label: string }[];
  validate?: (value: string) => string | undefined;
}

export interface SectionConfig {
  title: string;
  description?: string;
  fields: FieldConfig[];
}

export type FormValues = Record<string, any>;

export const apiErrorMessage = (error: any, fallback: string): string => {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object') return fallback;
  const source = data.errors && typeof data.errors === 'object' ? data.errors : data;
  if (typeof source.detail === 'string') return source.detail;
  const [key, value] = Object.entries(source).find(([, item]) => Array.isArray(item)) ?? [];
  if (key) {
    const text = (value as string[]).join(' ');
    return key === 'non_field_errors' ? text : `${key.replace(/_/g, ' ')}: ${text}`;
  }
  return typeof data.message === 'string' ? data.message : fallback;
};

const checkField = (field: FieldConfig, raw: unknown): string | undefined => {
  if (field.type === 'switch') return undefined;
  const value = String(raw ?? '').trim();
  if (!value) return field.required ? `${field.label} is required` : undefined;
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address';
  if (field.type === 'url') {
    try {
      new URL(value);
    } catch {
      return 'Enter a valid URL, including https://';
    }
  }
  if (field.type === 'tel' && (!/^[\d\s\-+()]+$/.test(value) || value.replace(/\D/g, '').length < 10)) {
    return 'Enter a phone number with at least 10 digits';
  }
  return field.validate?.(value);
};

interface EntityFormProps {
  title: string;
  description?: string;
  backLabel: string;
  onBack: () => void;
  sections: SectionConfig[];
  initialValues: FormValues;
  submitLabel: string;
  onSubmit: (values: FormValues) => Promise<void>;
}

export const EntityForm: React.FC<EntityFormProps> = ({
  title,
  description,
  backLabel,
  onBack,
  sections,
  initialValues,
  submitLabel,
  onSubmit,
}) => {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fields = sections.flatMap((section) => section.fields);

  const setValue = (field: FieldConfig, value: unknown) => {
    setValues((current) => ({ ...current, [field.name]: value }));
    if (errors[field.name]) setErrors((current) => ({ ...current, [field.name]: checkField(field, value) }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = Object.fromEntries(fields.map((field) => [field.name, checkField(field, values[field.name])]));
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      toast.error('Fix the highlighted fields');
      return;
    }
    const payload = { ...values };
    fields
      .filter((field) => field.type === 'number')
      .forEach((field) => {
        payload[field.name] = values[field.name] ? Number(values[field.name]) : null;
      });
    setSaving(true);
    setFailure(null);
    try {
      await onSubmit(payload);
    } catch (error) {
      const message = apiErrorMessage(error, 'Failed to save. Please try again.');
      setFailure(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const renderControl = (field: FieldConfig) => {
    const common = {
      id: field.name,
      placeholder: field.placeholder,
      'aria-invalid': !!errors[field.name],
      className: errors[field.name] ? 'border-destructive' : undefined,
    };
    if (field.type === 'select') {
      return (
        <Select value={values[field.name] || undefined} onValueChange={(value) => setValue(field, value)}>
          <SelectTrigger id={field.name}>
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValue(field, field.uppercase ? event.target.value.toUpperCase() : event.target.value);
    const handleBlur = () => setErrors((current) => ({ ...current, [field.name]: checkField(field, values[field.name]) }));
    if (field.type === 'textarea') {
      return <Textarea {...common} rows={3} value={values[field.name] ?? ''} onChange={handleChange} onBlur={handleBlur} />;
    }
    return (
      <Input
        {...common}
        type={field.type ?? 'text'}
        value={values[field.name] ?? ''}
        onChange={handleChange}
        onBlur={handleBlur}
      />
    );
  };

  const actions = (
    <>
      <Button type="button" variant="outline" onClick={onBack}>
        Cancel
      </Button>
      <Button type="submit" form="entity-form" disabled={saving}>
        {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        {submitLabel}
      </Button>
    </>
  );

  return (
    <AdminPage title={title} description={description} actions={actions}>
      <Button variant="ghost" size="sm" className="-mt-2 w-fit" onClick={onBack}>
        <ArrowLeft className="size-4" />
        {backLabel}
      </Button>
      {failure && (
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
      <form id="entity-form" noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 md:gap-6">
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader>
              <CardTitle className="text-base">{section.title}</CardTitle>
              {section.description && <CardDescription>{section.description}</CardDescription>}
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {section.fields.map((field) =>
                field.type === 'switch' ? (
                  <div key={field.name} className="flex items-center justify-between gap-4 md:col-span-2">
                    <div className="space-y-1">
                      <Label htmlFor={field.name}>{field.label}</Label>
                      {field.hint && <p className="text-sm text-muted-foreground">{field.hint}</p>}
                    </div>
                    <Switch
                      id={field.name}
                      checked={!!values[field.name]}
                      onCheckedChange={(checked) => setValue(field, checked)}
                    />
                  </div>
                ) : (
                  <div key={field.name} className={field.wide ? 'space-y-2 md:col-span-2' : 'space-y-2'}>
                    <Label htmlFor={field.name}>
                      {field.label}
                      {field.required && <span className="text-destructive"> *</span>}
                    </Label>
                    {renderControl(field)}
                    {errors[field.name] ? (
                      <p className="text-sm text-destructive">{errors[field.name]}</p>
                    ) : (
                      field.hint && <p className="text-sm text-muted-foreground">{field.hint}</p>
                    )}
                  </div>
                )
              )}
            </CardContent>
          </Card>
        ))}
        <div className="flex justify-end gap-2">{actions}</div>
      </form>
    </AdminPage>
  );
};
