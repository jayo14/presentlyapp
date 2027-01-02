import React, { useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/api/client';
import { notificationsApi, type Notification } from '../../services/api/notifications';
import { LoadError, Loading, Page, card, clock, longDay, quiet, tellProblem } from './ui';

export const MessagesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const messages = useInfiniteQuery({
    queryKey: ['lecturer', 'messages'],
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<{ results: Notification[]; next: string | null }> => {
      const { data } = await apiClient.get('/notifications/', { params: { page: pageParam } });
      return Array.isArray(data) ? { results: data, next: null } : data;
    },
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
    refetchOnMount: 'always',
  });
  const list = messages.data?.pages.flatMap(({ results }) => results) ?? [];

  const readAll = async () => {
    setBusy(true);
    try {
      await notificationsApi.markAllAsRead();
      await Promise.all([messages.refetch(), queryClient.invalidateQueries({ queryKey: ['notifications'] })]);
    } catch {
      tellProblem('The messages were not marked as read. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Messages" actions={list.some(({ is_read }) => !is_read) && <button type="button" disabled={busy} onClick={readAll} className={quiet}>{busy ? 'Please wait...' : 'Mark all as read'}</button>}>
      {messages.isPending ? <Loading label="Loading your messages..." /> : messages.isError ? <LoadError what="your messages" onRetry={() => messages.refetch()} /> : list.length === 0 ? (
        <p className={`${card} text-lg`}>You have no messages.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {list.map((message) => (
              <li key={message.id} className={card}>
                {!message.is_read && <span className="mb-2 inline-block rounded-full bg-sungold px-3 py-1 text-base font-semibold text-[#1B1811]">New</span>}
                <h2 className="break-words text-xl font-bold leading-snug">{message.title}</h2>
                <p className="mt-1 break-words text-lg leading-relaxed">{message.message}</p>
                <p className="mt-2 text-lg text-textMuted">{longDay(message.created_at)}, {clock(message.created_at)}</p>
              </li>
            ))}
          </ul>
          {messages.hasNextPage && <button type="button" disabled={messages.isFetchingNextPage} onClick={() => messages.fetchNextPage()} className={`${quiet} w-full sm:w-auto`}>{messages.isFetchingNextPage ? 'Loading...' : 'Show older messages'}</button>}
        </>
      )}
    </Page>
  );
};
