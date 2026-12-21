import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, FileText, Search, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import apiClient from '../../services/api/client';
import type { AdminNavGroup } from './AdminSidebar';

const rows = (data: any): any[] => (Array.isArray(data) ? data : data?.results ?? []);

export const AdminSearch: React.FC<{ navGroups: AdminNavGroup[] }> = ({ navGroups }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 280);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: remote, isFetching } = useQuery({
    queryKey: ['admin-search', term],
    enabled: open && term.length > 0,
    queryFn: async () => {
      const [users, courses] = await Promise.allSettled([
        apiClient.get('/users/', { params: { search: term, page_size: 5 } }),
        apiClient.get('/courses/', { params: { search: term, page_size: 5 } }),
      ]);
      return {
        users: users.status === 'fulfilled' ? rows(users.value.data).slice(0, 5) : [],
        courses: courses.status === 'fulfilled' ? rows(courses.value.data).slice(0, 5) : [],
      };
    },
  });

  const pages = navGroups
    .flatMap((group) => group.items)
    .filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));

  const go = (href: string) => {
    setOpen(false);
    setQuery('');
    navigate(href);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="w-9 justify-center px-0 text-muted-foreground sm:w-56 sm:justify-start sm:px-3"
        aria-label="Search"
      >
        <Search />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-[10px] font-medium sm:inline">⌘K</kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">Find pages, users and courses</DialogDescription>
          <Command shouldFilter={false}>
            <CommandInput placeholder="Search pages, users, courses..." value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandEmpty>{isFetching ? 'Searching...' : 'No results found.'}</CommandEmpty>
              {pages.length > 0 && (
                <CommandGroup heading="Pages">
                  {pages.map(({ id, label }) => (
                    <CommandItem key={id} value={`page-${id}`} onSelect={() => go(id === 'dashboard' ? '/dashboard' : `/dashboard/${id}`)}>
                      <FileText /> {label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {term && !!remote?.users.length && (
                <CommandGroup heading="Users">
                  {remote.users.map((u) => (
                    <CommandItem key={u.id} value={`user-${u.id}`} onSelect={() => go(`/dashboard/users?highlight=${u.id}`)}>
                      <User />
                      <span className="truncate">{u.full_name || u.email}</span>
                      <span className="ml-auto truncate text-xs text-muted-foreground">{u.email}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {term && !!remote?.courses.length && (
                <CommandGroup heading="Courses">
                  {remote.courses.map((c) => (
                    <CommandItem key={c.id} value={`course-${c.id}`} onSelect={() => go(`/dashboard/courses?highlight=${c.id}`)}>
                      <BookOpen />
                      <span className="truncate">{[c.code ?? c.course_code, c.title ?? c.name].filter(Boolean).join(' — ')}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
};
