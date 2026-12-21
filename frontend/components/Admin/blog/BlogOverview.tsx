import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { adminGetAllPosts, getAllSubscribers } from '../../../src/lib/blog';
import { LoadError, StatCards, TableState } from '../AdminPage';

export const BlogOverview: React.FC<{ categories?: number; tags?: number }> = ({ categories, tags }) => {
  const navigate = useNavigate();
  const recent = useQuery({ queryKey: ['blog', 'posts', {}], queryFn: () => adminGetAllPosts() });
  const published = useQuery({
    queryKey: ['blog', 'posts', { status: 'published' }],
    queryFn: () => adminGetAllPosts({ status: 'published' }),
  });
  const drafts = useQuery({ queryKey: ['blog', 'posts', { status: 'draft' }], queryFn: () => adminGetAllPosts({ status: 'draft' }) });
  const subscribers = useQuery({ queryKey: ['blog', 'subscribers', 1, ''], queryFn: () => getAllSubscribers(1) });
  const rows = recent.data?.results.slice(0, 5) ?? [];

  return (
    <>
      {recent.isError && <LoadError message="Failed to load posts." onRetry={() => recent.refetch()} />}
      <StatCards
        stats={[
          { label: 'Total posts', value: recent.data?.count ?? '—' },
          { label: 'Published', value: published.data?.count ?? '—' },
          { label: 'Drafts', value: drafts.data?.count ?? '—' },
          { label: 'Subscribers', value: subscribers.data?.count ?? '—' },
          { label: 'Categories', value: categories ?? '—' },
          { label: 'Tags', value: tags ?? '—' },
        ]}
      />
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4">
          <CardTitle className="text-base">Recent posts</CardTitle>
          <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/blog/posts')}>
            View all
          </Button>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Views</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableState columns={4} loading={recent.isLoading} empty={rows.length === 0} message="No posts yet" />
                {rows.map((post) => (
                  <TableRow key={post.slug}>
                    <TableCell>
                      <Button
                        variant="link"
                        className="h-auto p-0 text-left text-foreground"
                        onClick={() => navigate(`/dashboard/blog/new?slug=${post.slug}`)}
                      >
                        {post.title}
                      </Button>
                    </TableCell>
                    <TableCell>{post.category?.name ?? 'Uncategorized'}</TableCell>
                    <TableCell>
                      <Badge variant={post.status === 'published' ? 'default' : 'secondary'} className="capitalize">
                        {post.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">{post.views ?? 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
};
