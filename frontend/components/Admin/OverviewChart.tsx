import React, { useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import type { SystemActivity } from '../../services/api/system';

const config = {
  active: { label: 'Active users', color: 'rgb(var(--chart-1))' },
  sessions: { label: 'Sessions', color: 'rgb(var(--chart-2))' },
} satisfies ChartConfig;

type Series = keyof typeof config;

export const OverviewChart: React.FC<{ data?: SystemActivity[]; loading: boolean }> = ({ data, loading }) => {
  const [tab, setTab] = useState<'all' | Series>('all');
  const series: Series[] = tab === 'all' ? ['active', 'sessions'] : [tab];

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Weekly activity</CardTitle>
          <CardDescription>Users signing in and sessions held over the last 7 days</CardDescription>
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as 'all' | Series)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Users</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : !data?.length ? (
          <p className="flex h-64 items-center justify-center text-sm text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <ChartContainer config={config} className="aspect-auto h-64 w-full">
            <AreaChart data={data} margin={{ left: 0, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
              {series.map((key) => (
                <Area key={key} dataKey={key} type="monotone" stroke={`var(--color-${key})`} fill={`var(--color-${key})`} fillOpacity={0.2} strokeWidth={2} />
              ))}
              <ChartLegend content={<ChartLegendContent />} />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};
