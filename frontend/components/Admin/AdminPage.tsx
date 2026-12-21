import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableRow } from '@/components/ui/table';

interface AdminPageProps {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminPage: React.FC<AdminPageProps> = ({ title, description, actions, children }) => (
  <div className="flex w-full min-w-0 flex-col gap-4 md:gap-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
    {children}
  </div>
);

export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <Alert variant="destructive">
    <AlertCircle className="size-4" />
    <AlertTitle>Could not load data</AlertTitle>
    <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
      {message}
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </AlertDescription>
  </Alert>
);

export const StatCards: React.FC<{ stats: { label: string; value: React.ReactNode }[] }> = ({ stats }) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    {stats.map(({ label, value }) => (
      <Card key={label} className="bg-gradient-to-t from-primary/5 to-card">
        <CardHeader className="p-4">
          <CardDescription>{label}</CardDescription>
          <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        </CardHeader>
      </Card>
    ))}
  </div>
);

export const TableState: React.FC<{ columns: number; loading: boolean; empty: boolean; message: string }> = ({
  columns,
  loading,
  empty,
  message,
}) => {
  if (loading) {
    return (
      <>
        {Array.from({ length: 5 }, (_, i) => (
          <TableRow key={i}>
            <TableCell colSpan={columns}>
              <Skeleton className="h-5 w-full" />
            </TableCell>
          </TableRow>
        ))}
      </>
    );
  }
  if (!empty) return null;
  return (
    <TableRow>
      <TableCell colSpan={columns} className="h-24 text-center text-muted-foreground">
        {message}
      </TableCell>
    </TableRow>
  );
};

export const Pager: React.FC<{
  summary: React.ReactNode;
  page: number;
  pages: number;
  disabled?: boolean;
  onChange: (page: number) => void;
}> = ({ summary, page, pages, disabled, onChange }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
    <span>{summary}</span>
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="tabular-nums">
        {page} / {pages}
      </span>
      <Button variant="outline" size="sm" disabled={disabled || page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </div>
  </div>
);

export interface Confirmation {
  title: string;
  description: string;
  action: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export const ConfirmDialog: React.FC<{ confirmation: Confirmation | null; onClose: () => void }> = ({
  confirmation,
  onClose,
}) => (
  <AlertDialog open={!!confirmation} onOpenChange={(open) => !open && onClose()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{confirmation?.title}</AlertDialogTitle>
        <AlertDialogDescription>{confirmation?.description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction
          className={confirmation?.destructive ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : undefined}
          onClick={confirmation?.onConfirm}
        >
          {confirmation?.action}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
