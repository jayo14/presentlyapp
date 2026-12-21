import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Eye, MoreHorizontal, Pencil, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { adminGetAllPosts, deletePost, updatePost } from '../../../src/lib/blog';
import { ConfirmDialog, Confirmation, LoadError, Pager, TableState } from '../AdminPage';
import { apiErrorMessage } from '../EntityForm';

const PAGE_SIZE = 30;

export const PostList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [ordering, setOrdering] = useState('newest');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const filters = {
    search: search.trim(),
    status: status === 'all' ? '' : status,
    ordering: ordering === 'views' ? '-views' : '',
    page,
  };
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['blog', 'posts', filters],
    queryFn: () => adminGetAllPosts(filters),
    placeholderData: keepPreviousData,
  });
  const rows = data?.results ?? [];
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));

  const reset = (apply: () => void) => {
    apply();
    setPage(1);
    setSelected([]);
  };
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast.success(done);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Action failed'));
    }
    setSelected([]);
    await queryClient.invalidateQueries({ queryKey: ['blog'] });
  };
  const remove = (slugs: string[], title: string) =>
    setConfirmation({
      title,
      description: 'This cannot be undone.',
      action: 'Delete',
      destructive: true,
      onConfirm: () => {
        if (rows.length === slugs.length && page > 1) setPage(page - 1);
        run(() => Promise.all(slugs.map(deletePost)), 'Deleted');
      },
    });
  const setStatusFor = (next: 'draft' | 'published') =>
    run(() => Promise.all(selected.map((slug) => updatePost(slug, { status: next }))), next === 'draft' ? 'Unpublished' : 'Published');

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-4">
        {isError && <LoadError message="Failed to load posts." onRetry={() => refetch()} />}
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search posts..."
              value={search}
              onChange={(event) => reset(() => setSearch(event.target.value))}
            />
          </div>
          <Select value={status} onValueChange={(value) => reset(() => setStatus(value))}>
            <SelectTrigger className="sm:w-40" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Drafts</SelectItem>
            </SelectContent>
          </Select>
          <Select value={ordering} onValueChange={(value) => reset(() => setOrdering(value))}>
            <SelectTrigger className="sm:w-40" aria-label="Sort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="views">Most viewed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted p-2 text-sm">
            <span className="mr-auto">{selected.length} selected</span>
            <Button size="sm" variant="outline" onClick={() => setStatusFor('published')}>
              Publish
            </Button>
            <Button size="sm" variant="outline" onClick={() => setStatusFor('draft')}>
              Unpublish
            </Button>
            <Button size="sm" variant="destructive" onClick={() => remove(selected, `Delete ${selected.length} posts?`)}>
              Delete
            </Button>
          </div>
        )}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all"
                    checked={rows.length > 0 && selected.length === rows.length}
                    onCheckedChange={(checked) => setSelected(checked ? rows.map((post) => post.slug) : [])}
                  />
                </TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState columns={8} loading={isLoading} empty={rows.length === 0} message="No posts found" />
              {rows.map((post) => (
                <TableRow key={post.slug}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Select ${post.title}`}
                      checked={selected.includes(post.slug)}
                      onCheckedChange={(checked) =>
                        setSelected(checked ? [...selected, post.slug] : selected.filter((slug) => slug !== post.slug))
                      }
                    />
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="truncate font-medium">{post.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{post.excerpt}</p>
                  </TableCell>
                  <TableCell>{post.author_name}</TableCell>
                  <TableCell>{post.category?.name ?? 'Uncategorized'}</TableCell>
                  <TableCell>
                    <Badge variant={post.status === 'published' ? 'default' : 'secondary'} className="capitalize">
                      {post.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{post.views ?? 0}</TableCell>
                  <TableCell>{post.published_at ? new Date(post.published_at).toLocaleDateString() : '—'}</TableCell>
                  <TableCell>
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Actions for ${post.title}`}>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => navigate(`/dashboard/blog/new?slug=${post.slug}`)}>
                          <Pencil className="size-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={post.status !== 'published'}
                          onSelect={() => window.open(`/blog/${post.slug}`, '_blank')}
                        >
                          <Eye className="size-4" />
                          Preview
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => navigate(`/dashboard/blog/new?copy=${post.slug}`)}>
                          <Copy className="size-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => remove([post.slug], `Delete "${post.title}"?`)}
                        >
                          <Trash2 className="size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pager summary={`${data?.count ?? 0} posts`} page={page} pages={pages} onChange={(next) => {
            setSelected([]);
            setPage(next);
          }} />
      </CardContent>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </Card>
  );
};
