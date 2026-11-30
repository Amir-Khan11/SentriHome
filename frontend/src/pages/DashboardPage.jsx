import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ShieldCheck, 
  ShieldAlert, 
  UserX, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  Video
} from 'lucide-react';
import { api } from '../services/api';
import GateControlWidget from '../components/GateControlWidget';

export default function DashboardPage({ setActiveTab }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [processingVisitorId, setProcessingVisitorId] = useState(null);

  const fetchStats = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      setError(null);
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to load telemetry stats');
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats(false);
    const interval = setInterval(() => fetchStats(false), 6000);
    return () => clearInterval(interval);
  }, []);

  const handleApproveVisitor = async (id) => {
    try {
      setProcessingVisitorId(id);
      await api.approveVisitor(id, 'Approved via Dashboard');
      await fetchStats(false);
    } catch (err) {
      alert(`Approval error: ${err.message}`);
    } finally {
      setProcessingVisitorId(null);
    }
  };

  const handleRejectVisitor = async (id) => {
    try {
      setProcessingVisitorId(id);
      await api.rejectVisitor(id, 'Denied via Dashboard');
      await fetchStats(false);
    } catch (err) {
      alert(`Rejection error: ${err.message}`);
    } finally {
      setProcessingVisitorId(null);
    }
  };

  const summary = stats?.summary || {
    total_registered: 0,
    total_authorized: 0,
    total_unauthorized: 0,
    today_attempts: 0,
    today_entries: 0,
    today_denials: 0,
    today_unknown: 0,
    pending_visitors_count: 0
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Telemetry & Activity Command</h1>
          <p className="text-xs text-slate-400 mt-0.5">Real-time status overview of biometric gate entries</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('live')}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider transition shadow-md shadow-emerald-600/20 active:scale-95"
          >
            <Video className="h-4 w-4" />
            <span>Launch Live Scanner</span>
          </button>
          <button
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition disabled:opacity-50"
            title="Refresh Telemetry"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-lg text-xs flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Enrolled Personnel */}
        <div className="security-panel p-4 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Enrolled Residents</span>
            <Users className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            {loading && !stats ? (
              <div className="h-7 w-16 bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-black text-slate-100">{summary.total_registered}</div>
            )}
            <div className="flex items-center space-x-2 mt-1 text-[11px] text-slate-400">
              <span className="text-emerald-400 font-semibold">{summary.total_authorized} active</span>
              <span>•</span>
              <span className="text-rose-400">{summary.total_unauthorized} revoked</span>
            </div>
          </div>
        </div>

        {/* Today's Entries */}
        <div className="security-panel p-4 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Admitted Today</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            {loading && !stats ? (
              <div className="h-7 w-16 bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-black text-emerald-400">{summary.today_entries}</div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">Authorized gate openings</p>
          </div>
        </div>

        {/* Today's Denials / Alerts */}
        <div className="security-panel p-4 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Intrusion / Denied</span>
            <ShieldAlert className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-3">
            {loading && !stats ? (
              <div className="h-7 w-16 bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-black text-rose-400">{summary.today_denials}</div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">{summary.today_unknown} unknown visitors</p>
          </div>
        </div>

        {/* Pending Visitors */}
        <div 
          onClick={() => setActiveTab('visitors')}
          className="security-panel p-4 flex flex-col justify-between min-h-[110px] cursor-pointer hover:border-amber-500/40 transition group"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-amber-400 transition">
              Pending Visitors
            </span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            {loading && !stats ? (
              <div className="h-7 w-12 bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-black text-amber-400">{summary.pending_visitors_count}</div>
            )}
            <span className="text-xs text-amber-400 flex items-center group-hover:translate-x-0.5 transition">
              Review <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" />
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Gate Control & Pending Visitors on Left, Activity on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Gate status + Pending Visitor Previews */}
        <div className="space-y-6">
          <GateControlWidget />

          {/* Pending Visitors Quick Box */}
          <div className="security-panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Awaiting Gate Admission ({stats?.pending_visitors?.length || 0})
              </h3>
              <button 
                onClick={() => setActiveTab('visitors')}
                className="text-[11px] text-emerald-400 hover:underline"
              >
                View all
              </button>
            </div>

            {loading && !stats ? (
              <div className="space-y-3">
                <div className="h-16 bg-slate-900 rounded-lg animate-pulse" />
                <div className="h-16 bg-slate-900 rounded-lg animate-pulse" />
              </div>
            ) : (!stats?.pending_visitors || stats.pending_visitors.length === 0) ? (
              <div className="text-center py-6 text-xs text-slate-500">
                No visitor access requests awaiting approval.
              </div>
            ) : (
              <div className="space-y-3">
                {stats.pending_visitors.slice(0, 3).map((visitor) => (
                  <div key={visitor.id} className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-2">
                    <div className="flex items-center space-x-3">
                      {visitor.photo_path ? (
                        <img 
                          src={`/media/visitors/${visitor.photo_path.split('/').pop()}`}
                          alt="Visitor" 
                          className="h-10 w-10 rounded-md object-cover border border-slate-700 bg-slate-800"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-md bg-slate-800 flex items-center justify-center text-slate-500">
                          <UserX className="h-5 w-5" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-200">Visitor #{visitor.id}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {new Date(visitor.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2 pt-1 border-t border-slate-800/80">
                      <button
                        onClick={() => handleApproveVisitor(visitor.id)}
                        disabled={processingVisitorId === visitor.id}
                        className="flex-1 py-1.5 px-2 bg-emerald-600/80 hover:bg-emerald-600 disabled:opacity-50 text-white rounded text-[11px] font-semibold flex items-center justify-center space-x-1 transition"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{processingVisitorId === visitor.id ? 'Admitting...' : 'Admit'}</span>
                      </button>
                      <button
                        onClick={() => handleRejectVisitor(visitor.id)}
                        disabled={processingVisitorId === visitor.id}
                        className="flex-1 py-1.5 px-2 bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50 text-white rounded text-[11px] font-semibold flex items-center justify-center space-x-1 transition"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{processingVisitorId === visitor.id ? 'Denying...' : 'Deny'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 2 Columns: Recent Activity Log */}
        <div className="lg:col-span-2 security-panel p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Recent Access Events</h3>
              <p className="text-[11px] text-slate-400">Live transaction stream at the perimeter entry</p>
            </div>
            <button
              onClick={() => setActiveTab('history')}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
            >
              <span>Full Audit Logs</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            {loading && !stats ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-8 bg-slate-900/60 rounded animate-pulse" />
                ))}
              </div>
            ) : (!stats?.recent_activity || stats.recent_activity.length === 0) ? (
              <div className="text-center py-12 text-xs text-slate-500">
                No recent access logs recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-mono text-[11px]">
                    <th className="pb-2">TIMESTAMP</th>
                    <th className="pb-2">SUBJECT</th>
                    <th className="pb-2">EVENT</th>
                    <th className="pb-2">OUTCOME</th>
                    <th className="pb-2 text-right">GATE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {stats.recent_activity.map((log) => {
                    const isSuccess = log.gate_action === 'GATE_OPEN' || log.outcome === 'AUTHORIZED';
                    return (
                      <tr key={log.id} className="hover:bg-slate-900/40 transition">
                        <td className="py-2.5 text-slate-400 text-[11px] whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                        <td className="py-2.5 font-semibold text-slate-200">
                          {log.person_name || 'Unidentified'}
                        </td>
                        <td className="py-2.5 text-slate-400">
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300">
                            {log.event_type}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                              isSuccess
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {log.outcome}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-bold text-[11px]">
                          <span className={log.gate_action === 'GATE_OPEN' ? 'text-emerald-400' : 'text-slate-400'}>
                            {log.gate_action}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
