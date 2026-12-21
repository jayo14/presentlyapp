import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getAllCategories, getAllTags } from '../../src/lib/blog';
import { SEO } from '../SEO';
import { AdminPage, LoadError } from './AdminPage';
import { BlogOverview } from './blog/BlogOverview';
import { PostList } from './blog/PostList';
import { PostEditor } from './blog/PostEditor';
import { CategoryManager } from './blog/CategoryManager';
import { TagManager } from './blog/TagManager';
import { SubscriberManager } from './blog/SubscriberManager';

const views = ['overview', 'posts', 'categories', 'tags', 'subscribers'];
const base = '/dashboard/blog';

export const BlogManagement: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const segment = pathname.split('/').filter(Boolean)[2] ?? 'overview';
  const categories = useQuery({ queryKey: ['blog', 'categories'], queryFn: getAllCategories });
  const tags = useQuery({ queryKey: ['blog', 'tags'], queryFn: getAllTags });

  if (segment === 'new') {
    return <PostEditor categories={categories.data ?? []} tags={tags.data ?? []} />;
  }
  const view = views.includes(segment) ? segment : 'overview';

  return (
    <AdminPage
      title="Blog"
      description="Publish and organize editorial content"
      actions={
        <Button onClick={() => navigate(`${base}/new`)}>
          <Plus className="size-4" />
          New post
        </Button>
      }
    >
      <SEO title="Blog | Admin | Presently" description="Manage blog posts, categories, tags and subscribers." />
      <Tabs value={view} onValueChange={(value) => navigate(value === 'overview' ? base : `${base}/${value}`)}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {views.map((item) => (
            <TabsTrigger key={item} value={item} className="capitalize">
              {item}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {(categories.isError || tags.isError) && (
        <LoadError
          message="Failed to load categories and tags."
          onRetry={() => {
            categories.refetch();
            tags.refetch();
          }}
        />
      )}
      {view === 'overview' && <BlogOverview categories={categories.data?.length} tags={tags.data?.length} />}
      {view === 'posts' && <PostList />}
      {view === 'categories' && <CategoryManager categories={categories.data ?? []} loading={categories.isLoading} />}
      {view === 'tags' && <TagManager tags={tags.data ?? []} loading={tags.isLoading} />}
      {view === 'subscribers' && <SubscriberManager />}
    </AdminPage>
  );
};
