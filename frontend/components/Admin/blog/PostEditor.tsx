import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bold, Code, Heading1, Heading2, Image as ImageIcon, Italic, Link as LinkIcon, List, Loader2, Quote, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { adminGetPostBySlug, createPost, updatePost, uploadBlogImage } from '../../../src/lib/blog';
import type { Category, Post, Tag } from '../../../src/types/blog';
import { AdminPage, LoadError } from '../AdminPage';
import { apiErrorMessage } from '../EntityForm';
import { slugify } from './slugify';

interface EditorProps {
  categories: Category[];
  tags: Tag[];
}

const tools = [
  { label: 'Bold', icon: Bold, before: '**', after: '**' },
  { label: 'Italic', icon: Italic, before: '*', after: '*' },
  { label: 'Heading 1', icon: Heading1, before: '# ', after: '' },
  { label: 'Heading 2', icon: Heading2, before: '## ', after: '' },
  { label: 'Link', icon: LinkIcon, before: '[', after: '](https://)' },
  { label: 'Image', icon: ImageIcon, before: '![alt](', after: ')' },
  { label: 'Code block', icon: Code, before: '```\n', after: '\n```' },
  { label: 'Quote', icon: Quote, before: '> ', after: '' },
  { label: 'List', icon: List, before: '- ', after: '' },
];

const ImageField: React.FC<{ id: string; label: string; value: string; onChange: (value: string) => void }> = ({
  id,
  label,
  value,
  onChange,
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      toast.error('Choose an image smaller than 5MB');
      return;
    }
    setUploading(true);
    try {
      onChange(await uploadBlogImage(file));
    } catch (error: any) {
      toast.error(apiErrorMessage(error, error?.response?.data?.error || 'Image upload failed'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {value && <img src={value} alt="" className="max-h-40 rounded-md border object-cover" />}
      <div className="flex gap-2">
        <Input id={id} type="url" placeholder="https://..." value={value} onChange={(event) => onChange(event.target.value)} />
        <Button type="button" variant="outline" size="icon" aria-label={`Upload ${label}`} onClick={() => input.current?.click()}>
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
        </Button>
      </div>
      <Input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </div>
  );
};

const EditorForm: React.FC<EditorProps & { initial?: Post; editingSlug?: string }> = ({
  categories,
  tags,
  initial,
  editingSlug,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const content = useRef<HTMLTextAreaElement>(null);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    slug: initial ? (editingSlug ? initial.slug : `${initial.slug}-copy`) : '',
    excerpt: initial?.excerpt ?? '',
    content: initial?.content ?? '',
    cover_image: initial?.cover_image ?? '',
    author_name: initial?.author_name ?? '',
    author_avatar: initial?.author_avatar ?? '',
    category_id: initial?.category?.id ?? null,
    tag_ids: (initial?.tags ?? []).map((tag) => tag.id!),
    is_featured: initial?.is_featured ?? false,
    reading_time: initial?.reading_time ?? 5,
    seo_title: initial?.seo_title ?? '',
    seo_description: initial?.seo_description ?? '',
  });
  const published = !!editingSlug && initial?.status === 'published';
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));
  const back = () => navigate('/dashboard/blog/posts');

  const insert = (before: string, after: string) => {
    const area = content.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end, value } = area;
    set('content', value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end));
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + before.length, end + before.length);
    });
  };

  const save = async (status: 'draft' | 'published') => {
    const missing = (['title', 'slug', 'excerpt', 'content', 'author_name'] as const).find((key) => !form[key].trim());
    if (missing) {
      setFailure(`${missing.replace('_', ' ')} is required`);
      return;
    }
    setSaving(true);
    setFailure(null);
    const payload = { ...form, status } as unknown as Partial<Post>;
    try {
      if (editingSlug) await updatePost(editingSlug, payload);
      else await createPost(payload);
      await queryClient.invalidateQueries({ queryKey: ['blog'] });
      toast.success(status === 'published' ? 'Post published' : 'Draft saved');
      back();
    } catch (error) {
      setFailure(apiErrorMessage(error, 'Failed to save post'));
      setSaving(false);
    }
  };

  return (
    <AdminPage
      title={editingSlug ? 'Edit post' : 'New post'}
      description={`${form.content.split(/\s+/).filter(Boolean).length} words`}
      actions={
        <>
          <Button variant="ghost" onClick={back}>
            Cancel
          </Button>
          <Button variant="outline" disabled={saving} onClick={() => save('draft')}>
            {published ? 'Unpublish' : 'Save draft'}
          </Button>
          <Button disabled={saving} onClick={() => save('published')}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {published ? 'Update' : 'Publish'}
          </Button>
        </>
      }
    >
      {failure && (
        <Alert variant="destructive">
          <AlertDescription className="first-letter:uppercase">{failure}</AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="grid gap-4 p-4">
            <div className="space-y-2">
              <Label htmlFor="post-title">Title</Label>
              <Input
                id="post-title"
                maxLength={200}
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                    slug: initial ? current.slug : slugify(event.target.value).slice(0, 50),
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="post-slug">Slug</Label>
              <Input id="post-slug" maxLength={50} value={form.slug} onChange={(event) => set('slug', event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="post-excerpt">Excerpt</Label>
              <Textarea id="post-excerpt" maxLength={300} value={form.excerpt} onChange={(event) => set('excerpt', event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="post-content">Content (Markdown)</Label>
              <div className="flex flex-wrap gap-1">
                {tools.map(({ label, icon: Icon, before, after }) => (
                  <Button key={label} type="button" variant="ghost" size="icon" aria-label={label} title={label} onClick={() => insert(before, after)}>
                    <Icon className="size-4" />
                  </Button>
                ))}
              </div>
              <Textarea
                id="post-content"
                ref={content}
                className="min-h-96 font-mono"
                value={form.content}
                onChange={(event) => set('content', event.target.value)}
              />
            </div>
          </CardContent>
        </Card>
        <div className="grid gap-4">
          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 p-4 pt-0">
              <ImageField id="post-cover" label="Cover image" value={form.cover_image} onChange={(value) => set('cover_image', value)} />
              <div className="space-y-2">
                <Label htmlFor="post-author">Author name</Label>
                <Input id="post-author" value={form.author_name} onChange={(event) => set('author_name', event.target.value)} />
              </div>
              <ImageField id="post-avatar" label="Author avatar" value={form.author_avatar} onChange={(value) => set('author_avatar', value)} />
              <div className="space-y-2">
                <Label htmlFor="post-category">Category</Label>
                <Select
                  value={form.category_id ? String(form.category_id) : 'none'}
                  onValueChange={(value) => set('category_id', value === 'none' ? null : Number(value))}
                >
                  <SelectTrigger id="post-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Uncategorized</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tags</Label>
                {tags.length === 0 && <p className="text-sm text-muted-foreground">No tags yet</p>}
                <div className="flex flex-wrap gap-3">
                  {tags.map((tag) => (
                    <Label key={tag.id} className="flex items-center gap-2 font-normal">
                      <Checkbox
                        checked={form.tag_ids.includes(tag.id!)}
                        onCheckedChange={(checked) =>
                          set('tag_ids', checked ? [...form.tag_ids, tag.id!] : form.tag_ids.filter((id) => id !== tag.id))
                        }
                      />
                      {tag.name}
                    </Label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="post-reading">Reading time (minutes)</Label>
                <Input
                  id="post-reading"
                  type="number"
                  min={1}
                  value={form.reading_time || ''}
                  onChange={(event) => set('reading_time', Number(event.target.value))}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="post-featured">Featured</Label>
                <Switch id="post-featured" checked={form.is_featured} onCheckedChange={(value) => set('is_featured', value)} />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-base">SEO</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 p-4 pt-0">
              <div className="space-y-2">
                <Label htmlFor="post-seo-title">SEO title ({form.seo_title.length}/60)</Label>
                <Input id="post-seo-title" maxLength={60} value={form.seo_title} onChange={(event) => set('seo_title', event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="post-seo-description">Meta description ({form.seo_description.length}/160)</Label>
                <Textarea
                  id="post-seo-description"
                  maxLength={160}
                  value={form.seo_description}
                  onChange={(event) => set('seo_description', event.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminPage>
  );
};

export const PostEditor: React.FC<EditorProps> = (props) => {
  const [params] = useSearchParams();
  const editingSlug = params.get('slug') ?? undefined;
  const source = editingSlug ?? params.get('copy');
  const { data, isError, refetch } = useQuery({
    queryKey: ['blog', 'post', source],
    queryFn: () => adminGetPostBySlug(source!),
    enabled: !!source,
    gcTime: 0,
  });

  if (source && isError) return <LoadError message="Failed to load post." onRetry={() => refetch()} />;
  if (source && !data) return <Skeleton className="h-96 w-full" />;
  return <EditorForm key={params.toString()} {...props} initial={data} editingSlug={editingSlug} />;
};
