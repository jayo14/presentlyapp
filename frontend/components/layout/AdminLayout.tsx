import React, { useEffect } from 'react';
import { Bell, Moon, Sun } from 'lucide-react';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { useNotifications } from '../../hooks/useNotifications';
import { useTheme } from '../ThemeProvider';
import { AdminSidebar, AdminNavGroup } from './AdminSidebar';
import { AdminSearch } from './AdminSearch';

interface AdminLayoutProps {
  children?: React.ReactNode;
  navGroups: AdminNavGroup[];
  currentPage: string;
  title: string;
  onNavClick: (id: string) => void;
  onLogout: () => void;
  userName: string;
  userEmail?: string;
  userAvatar?: string;
  userInitials: string;
  onInstallClick?: () => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  title,
  ...props
}) => {
  const { resolvedTheme, setTheme } = useTheme();
  const { data: notifications } = useNotifications();
  const list: { is_read: boolean }[] = Array.isArray(notifications) ? notifications : notifications?.results ?? [];
  const hasUnread = list.some((n) => !n.is_read);
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    document.body.classList.add('admin-theme');
    return () => document.body.classList.remove('admin-theme');
  }, []);

  return (
    <SidebarProvider defaultOpen={!document.cookie.includes('sidebar:state=false')}>
      <AdminSidebar {...props} />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur md:rounded-t-xl lg:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              {props.currentPage !== 'dashboard' && (
                <>
                  <BreadcrumbItem className="hidden sm:block">
                    <BreadcrumbLink asChild>
                      <button type="button" onClick={() => props.onNavClick('dashboard')}>
                        Dashboard
                      </button>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden sm:block" />
                </>
              )}
              <BreadcrumbItem>
                <BreadcrumbPage className="truncate font-medium">{title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex items-center gap-1">
            <AdminSearch navGroups={props.navGroups} />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun /> : <Moon />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => props.onNavClick('notifications')}
              aria-label="View notifications"
            >
              <Bell />
              {hasUnread && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary" />}
            </Button>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col p-4 lg:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
};
