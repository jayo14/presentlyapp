import React, { useEffect, useState } from 'react';
import {
  Info,
  Warning,
  XCircle,
  CheckCircle,
  MagnifyingGlass,
  DownloadSimple,
  ArrowsClockwise,
} from '@phosphor-icons/react';
import { systemApi, SystemLog } from '../../services/api/system';
import { SEO } from '../SEO';
import { DashboardPage } from '../layout-primitives/DashboardPage';

export const AuditLogs: React.FC = () => {
  // ── Logs state ───────────────────────────────────────────────────────────
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [logCount, setLogCount] = useState(0);
  const [logPage, setLogPage] = useState(1);
  const [logType, setLogType] = useState('All Events');
  const [logsLoading, setLogsLoading] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  useEffect(() => {
    loadLogs(1);
  }, []);

  const loadLogs = async (page: number = 1, search?: string, type?: string) => {
    try {
      setLogsLoading(true);
      const currentSearch = search !== undefined ? search : logSearch;
      const currentType = type !== undefined ? type : logType;
      const response = await systemApi.getLogs({
        page,
        action: currentSearch,
        event_type: currentType !== 'All Events' ? currentType.toUpperCase() : undefined,
      });
      setLogs(response.results);
      setLogCount(response.count);
      setLogPage(page);
    } catch (error) {
      console.error('Failed to load logs:', error);
    } finally {
      setLogsLoading(false);
    }
  };

    return (
      <DashboardPage
        title="Audit Logs"
        description="Track system activities and security events."
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => loadLogs()}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-textMuted bg-surface border border-outline rounded-lg hover:bg-surfaceHigh transition-colors"
            >
              <ArrowsClockwise size={14} weight="bold" />
              Refresh
            </button>
            <button className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-textMuted bg-surface border border-outline rounded-lg hover:bg-surfaceHigh transition-colors">
              <DownloadSimple size={14} weight="bold" />
              Export
            </button>
          </div>
        }
      >
        <SEO title="System Logs | Admin | Presently" description="View and audit system activity logs on Presently." />

        <div className="bg-surface text-text border border-outline rounded-xl overflow-hidden">
          <div className="p-3 border-b border-outline flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" size={15} />
              <input
                type="text"
                placeholder="Search logs..."
                className="w-full bg-surfaceLow border border-outline rounded-lg pl-9 pr-4 py-2 text-sm text-text placeholder:text-textMuted focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                value={logSearch}
                onChange={(e) => { setLogSearch(e.target.value); loadLogs(1, e.target.value); }}
              />
            </div>
            <select
              className="bg-surfaceLow border border-outline text-textMuted text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary/20 outline-none"
              value={logType}
              onChange={(e) => { setLogType(e.target.value); loadLogs(1, undefined, e.target.value); }}
            >
              <option>All Events</option>
              <option>Auth</option>
              <option>System</option>
              <option>Config</option>
              <option>Security</option>
              <option>Error</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-outline">
                  <th className="px-4 py-3 text-xs font-medium text-textMuted uppercase tracking-wider w-12">Type</th>
                  <th className="px-4 py-3 text-xs font-medium text-textMuted uppercase tracking-wider">Action</th>
                  <th className="px-4 py-3 text-xs font-medium text-textMuted uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-xs font-medium text-textMuted uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 text-xs font-medium text-textMuted uppercase tracking-wider text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {logsLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="px-4 py-3">
                        <div className="h-4 bg-surfaceHigh rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-textMuted">No logs found.</td>
                  </tr>
                ) : logs.map(log => (
                  <tr key={log.id} className="hover:bg-surfaceHigh transition-colors">
                    <td className="px-4 py-3">
                      {log.level === 'info' && <Info size={16} weight="bold" className="text-blue-500" />}
                      {log.level === 'warning' && <Warning size={16} weight="bold" className="text-amber-500" />}
                      {log.level === 'error' && <XCircle size={16} weight="bold" className="text-red-500" />}
                      {log.level === 'success' && <CheckCircle size={16} weight="bold" className="text-emerald-500" />}
                    </td>
                    <td className="px-4 py-3 text-text font-medium">{log.action}</td>
                    <td className="px-4 py-3 text-textMuted">{log.user_name || log.ip_address || 'System'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 bg-surfaceHigh text-textMuted rounded text-xs font-medium">
                        {log.user_role || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-textMuted font-mono text-xs">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      <br />
                      <span className="text-[10px]">{new Date(log.timestamp).toLocaleDateString()}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {logCount > 0 && (
            <div className="px-4 py-3 border-t border-outline flex items-center justify-between">
              <p className="text-xs text-textMuted">
                Showing <span className="font-medium">{logs.length}</span> of <span className="font-medium">{logCount}</span>
              </p>
              <div className="flex gap-2">
                <button
                  disabled={logPage === 1 || logsLoading}
                  onClick={() => loadLogs(logPage - 1)}
                  className="px-3 py-1.5 text-sm font-medium text-textMuted bg-surface border border-outline rounded-lg hover:bg-surfaceHigh transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  disabled={logs.length < 30 || (logPage * 30) >= logCount || logsLoading}
                  onClick={() => loadLogs(logPage + 1)}
                  className="px-3 py-1.5 text-sm font-medium text-textMuted bg-surface border border-outline rounded-lg hover:bg-surfaceHigh transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </DashboardPage>
    );
};
