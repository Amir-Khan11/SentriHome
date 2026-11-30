import React, { useState, useEffect } from 'react';
import { 
  History as HistoryIcon, 
  Search, 
  Download, 
  Filter, 
  Calendar, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  SlidersHorizontal
} from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';

export default function HistoryPage() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState('');
  const [eventType, setEventType] = useState('');
  
  // Photo modal preview
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [exporting, setExporting] = useState(false);

  const fetchLogs = async (targetPage = page) => {
    try {
      setLoading(true);
      setError(null);
      const params = {
        page: targetPage,
        page_size: 15,
      };
      if (search.trim()) params.search = search.trim();
      if (outcome) params.outcome = outcome;
      if (eventType) params.event_type = eventType;

      const res = await api.getHistory(params);
      setLogs(res.items || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setTotalPages(res.total_pages || 1);
    } catch (err) {
      setError(err.message || 'Failed to fetch access audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [outcome, eventType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogs(1);
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (outcome) params.outcome = outcome;
      if (eventType) params.event_type = eventType;

      const blob = await api.exportHistoryCsv(params);
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `sentrihome_access_logs_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
            <span>Access Audit & Security History</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {total} Total Logs
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">Immutable audit trail of facial recognitions, manual overrides, and admissions</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCsv}
            disabled={exporting}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 text-slate-200 text-xs font-semibold uppercase tracking-wider transition shadow-sm"
          >
            <Download className={`h-4 w-4 ${exporting ? 'animate-bounce text-emerald-400' : ''}`} />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            onClick={() => fetchLogs(page)}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition"
            title="Refresh Logs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-lg text-xs flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="security-panel p-4 flex flex-col md:flex-row md:items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search person name, details, admin operator..."
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </form>

        <div className="flex items-center space-x-2">
          {/* Outcome Filter */}
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Outcomes</option>
            <option value="AUTHORIZED">Authorized</option>
            <option value="UNAUTHORIZED">Unauthorized</option>
            <option value="UNKNOWN">Unknown</option>
            <option value="MANUAL_OPEN">Manual Open</option>
            <option value="MANUAL_LOCK">Manual Lock</option>
          </select>

          {/* Event Type Filter */}
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Event Types</option>
            <option value="FACE_RECOGNITION">Face Recognition</option>
            <option value="VISITOR_APPROVAL">Visitor Approval</option>
            <option value="VISITOR_REJECTION">Visitor Rejection</option>
            <option value="MANUAL_GATE">Manual Gate Action</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="security-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-mono text-[11px]">
                <th className="py-3 px-4">TIMESTAMP (UTC)</th>
                <th className="py-3 px-4">SUBJECT / PERSON</th>
                <th className="py-3 px-4">EVENT TYPE</th>
                <th className="py-3 px-4">VERDICT / OUTCOME</th>
                <th className="py-3 px-4">SIMILARITY</th>
                <th className="py-3 px-4">GATE BARRIER</th>
                <th className="py-3 px-4">DETAILS</th>
                <th className="py-3 px-4 text-center">SNAPSHOT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-500">
                    No access log entries found matching criteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isSuccess = log.gate_action === 'GATE_OPEN' || log.outcome === 'AUTHORIZED';
                  return (
                    <tr key={log.id} className="hover:bg-slate-900/30 transition">
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-200">
                        {log.person_name || 'Anonymous / Unknown'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300">
                          {log.event_type}
                        </span>
                      </td>
                      <td className="py-3 px-4">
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
                      <td className="py-3 px-4 text-slate-400">
                        {log.similarity_score !== null && log.similarity_score !== undefined
                          ? `${Math.round(log.similarity_score * 100)}%`
                          : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold ${
                            log.gate_action === 'GATE_OPEN' ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {log.gate_action || 'UNCHANGED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 max-w-xs truncate" title={log.details}>
                        {log.details || '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {log.photo_path ? (
                          <button
                            onClick={() => setPreviewPhoto(log.photo_path)}
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            title="View Incident Snapshot"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-mono">
          <div>
            Showing Page <strong className="text-slate-200">{page}</strong> of <strong className="text-slate-200">{totalPages}</strong>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => fetchLogs(page - 1)}
              disabled={page <= 1 || loading}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => fetchLogs(page + 1)}
              disabled={page >= totalPages || loading}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Snapshot Preview Modal */}
      <Modal
        isOpen={!!previewPhoto}
        onClose={() => setPreviewPhoto(null)}
        title="Incident Snapshot Preview"
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          <div className="rounded-lg overflow-hidden border border-slate-800 bg-black aspect-video flex items-center justify-center">
            {previewPhoto && (
              <img
                src={previewPhoto.startsWith('/media') ? previewPhoto : `/media/visitors/${previewPhoto.split('/').pop()}`}
                alt="Incident capture"
                className="w-full h-full object-contain"
              />
            )}
          </div>
          <p className="text-xs font-mono text-slate-400 text-center">
            {previewPhoto}
          </p>
        </div>
      </Modal>
    </div>
  );
}
