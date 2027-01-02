import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useAuth';
import { notificationsApi } from '../../services/api/notifications';
import { UserRole } from '../../types';
import { LoadError, Loading, Page, card, clock, focusRing, longDay, quiet, tellProblem } from '../Lecturer/ui';

const small = `inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-[var(--line-strong)] px-5 text-lg font-semibold hover:bg-[var(--sand)] disabled:opacity-60 ${focusRing}`;

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const title = user?.role === UserRole.LECTURER ? 'Messages' : 'Notifications';
  const [busy, setBusy] = useState<number | 'all' | null>(null);
  const messages = useInfiniteQuery({
    queryKey: ['notifications', 'pages'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => notificationsApi.getPage(pageParam),
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
    refetchOnMount: 'always',
  });
  const list = messages.data?.pages.flatMap(({ results }) => results) ?? [];

  const run = async (key: number | 'all', action: () => Promise<unknown>, problem: string) => {
    setBusy(key);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch {
      tellProblem(problem);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Page title={title} actions={list.some(({ is_read }) => !is_read) && <button type="button" disabled={busy !== null} onClick={() => run('all', notificationsApi.markAllAsRead, 'They were not marked as read. Please try again.')} className={quiet}>{busy === 'all' ? 'Please wait...' : 'Mark all as read'}</button>}>
      {messages.isPending ? <Loading label="Loading..." /> : messages.isError ? <LoadError what={`your ${title.toLowerCase()}`} onRetry={() => messages.refetch()} /> : list.length === 0 ? (
        <p className={`${card} text-lg`}>You have no {title.toLowerCase()}.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {list.map((message) => (
              <li key={message.id} className={card}>
                {!message.is_read && <span className="mb-2 inline-block rounded-full bg-sungold px-3 py-1 text-base font-semibold text-[#1B1811]">New</span>}
                <h2 className="break-words text-xl font-bold leading-snug">{message.title}</h2>
                <p className="mt-1 break-words text-lg leading-relaxed">{message.message}</p>
                <p className="mt-2 text-lg text-textMuted">{longDay(message.created_at)}, {clock(message.created_at)}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {!message.is_read && <button type="button" disabled={busy !== null} aria-label={`Mark as read: ${message.title}`} onClick={() => run(message.id, () => notificationsApi.markAsRead(message.id), 'It was not marked as read. Please try again.')} className={small}>{busy === message.id ? 'Please wait...' : 'Mark as read'}</button>}
                  <button type="button" disabled={busy !== null} aria-label={`Delete: ${message.title}`} onClick={() => run(message.id, () => notificationsApi.delete(message.id), 'It was not deleted. Please try again.')} className={small}><Trash2 size={20} aria-hidden="true" />Delete</button>
                </div>
              </li>
            ))}
          </ul>
          {messages.hasNextPage && <button type="button" disabled={messages.isFetchingNextPage} onClick={() => messages.fetchNextPage()} className={`${quiet} w-full sm:w-auto`}>{messages.isFetchingNextPage ? 'Loading...' : 'Show older'}</button>}
        </>
      )}
    </Page>
  );
};
