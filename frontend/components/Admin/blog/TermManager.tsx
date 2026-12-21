import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog, Confirmation, TableState } from '../AdminPage';
import { apiErrorMessage } from '../EntityForm';
import { RowActions } from '../RowActions';
import { slugify } from './slugify';

interface Term {
  id?: number;
  name: string;
  slug: string;
  description?: string;
}

interface TermManagerProps {
  noun: 'category' | 'tag';
  items: Term[];
  loading: boolean;
  withDescription?: boolean;
  create: (data: Partial<Term>) => Promise<unknown>;
  update: (slug: string, data: Partial<Term>) => Promise<unknown>;
  remove: (slug: string) => Promise<unknown>;
}

export const TermManager: React.FC<TermManagerProps> = ({ noun, items, loading, withDescription, create, update, remove }) => {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Term | 'new' | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '' });
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const columns = withDescription ? 4 : 3;

  const open = (term: Term | 'new') => {
    setEditing(term);
    setForm(
      term === 'new'
        ? { name: '', slug: '', description: '' }
        : { name: term.name, slug: term.slug, description: term.description ?? '' }
    );
  };

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ['blog'] });
      toast.success(done);
      return true;
    } catch (error) {
      toast.error(apiErrorMessage(error, `Failed to save ${noun}`));
      return false;
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('Name and slug are required');
      return;
    }
    const data = withDescription ? form : { name: form.name, slug: form.slug };
    const saved = await run(
      () => (editing && editing !== 'new' ? update(editing.slug, data) : create(data)),
      editing === 'new' ? `Created ${noun}` : `Updated ${noun}`
    );
    if (saved) setEditing(null);
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-4">
        <Button className="w-fit self-end" variant="outline" onClick={() => open('new')}>
          <Plus className="size-4" />
          Add {noun}
        </Button>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                {withDescription && <TableHead>Description</TableHead>}
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState columns={columns} loading={loading} empty={items.length === 0} message="Nothing here yet" />
              {items.map((item) => (
                <TableRow key={item.slug}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-muted-foreground">{item.slug}</TableCell>
                  {withDescription && <TableCell className="max-w-sm truncate">{item.description || '—'}</TableCell>}
                  <TableCell>
                    <RowActions
                      label={item.name}
                      onEdit={() => open(item)}
                      onDelete={() =>
                        setConfirmation({
                          title: `Delete ${item.name}?`,
                          description: 'This cannot be undone.',
                          action: 'Delete',
                          destructive: true,
                          onConfirm: () => run(() => remove(item.slug), `Deleted ${noun}`),
                        })
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <Dialog open={editing !== null} onOpenChange={(value) => !value && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? `New ${noun}` : `Edit ${noun}`}</DialogTitle>
            <DialogDescription>The slug is used in blog URLs.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="term-name">Name</Label>
              <Input
                id="term-name"
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                    slug: editing === 'new' ? slugify(event.target.value) : form.slug,
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="term-slug">Slug</Label>
              <Input id="term-slug" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
            </div>
            {withDescription && (
              <div className="space-y-2">
                <Label htmlFor="term-description">Description</Label>
                <Textarea
                  id="term-description"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </Card>
  );
};
