import React from 'react';
import { ChevronsUpDown, Download, LogOut, Moon, Settings, ShieldCheck, Sun, User } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '../ThemeProvider';

export interface AdminNavGroup {
  label: string;
  items: { id: string; label: string; icon: React.ElementType }[];
}

interface AdminSidebarProps {
  navGroups: AdminNavGroup[];
  currentPage: string;
  onNavClick: (id: string) => void;
  onLogout: () => void;
  userName: string;
  userEmail?: string;
  userAvatar?: string;
  userInitials: string;
  onInstallClick?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  navGroups,
  currentPage,
  onNavClick,
  onLogout,
  userName,
  userEmail,
  userAvatar,
  userInitials,
  onInstallClick,
}) => {
  const { isMobile, setOpenMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const go = (id: string) => {
    setOpenMobile(false);
    onNavClick(id);
  };

  const userBlock = (
    <>
      <Avatar className="h-8 w-8 rounded-lg">
        <AvatarImage src={userAvatar} alt={userName} className="object-cover" />
        <AvatarFallback className="rounded-lg text-xs font-semibold">{userInitials}</AvatarFallback>
      </Avatar>
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-semibold">{userName}</span>
        <span className="truncate text-xs text-muted-foreground">{userEmail || 'Administrator'}</span>
      </div>
    </>
  );

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" onClick={() => go('dashboard')}>
              <span className="flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg border bg-white p-1">
                <img src="/logo.png" alt="" className="size-full object-contain" />
              </span>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate text-base font-semibold">Presently</span>
                <span className="truncate text-xs text-muted-foreground">Admin console</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map(({ id, label, icon: Icon }) => (
                  <SidebarMenuItem key={id}>
                    <SidebarMenuButton
                      isActive={currentPage === id}
                      tooltip={label}
                      onClick={() => go(id)}
                      aria-current={currentPage === id ? 'page' : undefined}
                      className="data-[active=true]:bg-primary/15"
                    >
                      <Icon />
                      <span>{label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
                  {userBlock}
                  <ChevronsUpDown className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side={isMobile ? 'top' : 'right'}
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5">{userBlock}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onSelect={() => go('profile')}>
                    <User /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => go('settings')}>
                    <Settings /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => go('security')}>
                    <ShieldCheck /> Security
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setTheme(isDark ? 'light' : 'dark')}>
                    {isDark ? <Sun /> : <Moon />} {isDark ? 'Light mode' : 'Dark mode'}
                  </DropdownMenuItem>
                  {onInstallClick && (
                    <DropdownMenuItem onSelect={onInstallClick}>
                      <Download /> Install app
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onLogout} className="text-destructive focus:text-destructive">
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
};
