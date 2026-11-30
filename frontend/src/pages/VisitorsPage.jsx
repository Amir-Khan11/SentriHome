import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  RefreshCw, 
  UserX,
  Shield,
  MessageSquare
} from 'lucide-react';
import { api } from '../services/api';

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionNotes, setActionNotes] = useState({});
  const [processingId, setProcessingId] = useState(null);

  const fetchVisitors = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getPendingVisitors();
      setVisitors(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch pending visitors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
    const interval = setInterval(fetchVisitors, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = async (id) => {
    try {
      setProcessingId(id);
      const note = actionNotes[id] || 'Admitted by administrator';
      await api.approveVisitor(id, note);
      fetchVisitors();
    } catch (err) {
      alert(`Approval error: ${err.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    try {
      setProcessingId(id);
      const note = actionNotes[id] || 'Denied entry by administrator';
      await api.rejectVisitor(id, note);
      fetchVisitors();
    } catch (err) {
      alert(`Rejection error: ${err.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
            <span>Visitor Entry Approvals</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40">
              {visitors.length} Awaiting Authorization
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Unknown individuals detected at the entrance gate requesting admission
          </p>
        </div>

        <button
          onClick={fetchVisitors}
          disabled={loading}
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition self-start sm:self-auto"
          title="Refresh Queue"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-lg text-xs flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {visitors.length === 0 ? (
        <div className="security-panel p-16 text-center">
          <div className="h-12 w-12 rounded-full bg-slate-900 border border-slate-800 mx-auto flex items-center justify-center text-slate-600 mb-3">
            <UserCheck className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-300">All Visitor Requests Handled</h3>
          <p className="text-xs text-slate-500 mt-1">
            When an unknown face is detected at the perimeter camera, their snapshot appears here for manual entry approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visitors.map((visitor) => {
            const isProcessing = processingId === visitor.id;
            return (
              <div
                key={visitor.id}
                className="security-panel p-5 border-amber-500/30 flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Photo Preview & Badges */}
                  <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-slate-800 mb-3">
                    {visitor.photo_path ? (
                      <img
                        src={`/media/visitors/${visitor.photo_path.split('/').pop()}`}
                        alt={`Visitor #${visitor.id}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600">
                        <UserX className="h-10 w-10" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono text-amber-300 border border-amber-500/40">
                      PENDING REVIEW
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-100">Visitor Event #{visitor.id}</h3>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(visitor.timestamp).toLocaleTimeString()}</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Target Match: {Math.round((visitor.similarity_score || 0) * 100)}% (Below threshold)
                    </p>
                  </div>

                  {/* Notes Input */}
                  <div className="mt-3">
                    <div className="relative">
                      <MessageSquare className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Optional note (e.g. Amazon delivery, guest)..."
                        value={actionNotes[visitor.id] || ''}
                        onChange={(e) => setActionNotes({ ...actionNotes, [visitor.id]: e.target.value })}
                        className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Approve / Deny Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleApprove(visitor.id)}
                    disabled={isProcessing}
                    className="py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 disabled:opacity-60 transition"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve Gate</span>
                  </button>

                  <button
                    onClick={() => handleReject(visitor.id)}
                    disabled={isProcessing}
                    className="py-2 px-3 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center space-x-1.5 shadow-md shadow-rose-600/20 disabled:opacity-60 transition"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
