import React, { useState, useEffect } from 'react';
import { Lock, Unlock, AlertTriangle, ShieldCheck, Clock, Zap } from 'lucide-react';
import { useWebSocket } from '../context/WebSocketContext';
import { api } from '../services/api';

export default function GateControlWidget() {
  const { gateState } = useWebSocket();
  const [loadingAction, setLoadingAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const isUnlocked = gateState?.state === 'OPEN' || gateState?.state === 'UNLOCKED';
  const isPending = gateState?.state === 'PENDING_APPROVAL';

  // Live countdown timer for auto-relock
  const [remainingSec, setRemainingSec] = useState(0);

  useEffect(() => {
    if (!isUnlocked) {
      setRemainingSec(0);
      return;
    }

    const initialRemaining = gateState?.remaining_seconds || 0;
    setRemainingSec(initialRemaining);

    const timer = setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isUnlocked, gateState?.remaining_seconds, gateState?.opened_at]);

  const handleAction = async (action, reason) => {
    try {
      setLoadingAction(true);
      setErrorMsg(null);
      await api.performGateAction(action, reason);
    } catch (err) {
      setErrorMsg(err.message || 'Action failed');
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="security-panel p-5 relative overflow-hidden">
      {/* Background accent glow */}
      <div
        className={`absolute -right-10 -bottom-10 w-40 h-40 rounded-full blur-3xl opacity-20 pointer-events-none transition-all duration-500 ${
          isUnlocked ? 'bg-emerald-500' : isPending ? 'bg-amber-500' : 'bg-slate-700'
        }`}
      />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div
            className={`p-2 rounded-lg ${
              isUnlocked
                ? 'bg-emerald-500/20 text-emerald-400'
                : isPending
                ? 'bg-amber-500/20 text-amber-400'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {isUnlocked ? (
              <Unlock className="h-5 w-5 animate-bounce" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
              Virtual Access Portal
            </h3>
            <p className="text-xs text-slate-400">Barrier & Solenoid Gate Interlock</p>
          </div>
        </div>
        <div className="text-right">
          <span
            className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md border ${
              isUnlocked
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/20'
                : isPending
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/20'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
            }`}
          >
            {isUnlocked ? 'UNLOCKED / OPEN' : isPending ? 'PENDING APPROVAL' : 'SECURED / LOCKED'}
          </span>
        </div>
      </div>

      {/* State Details Banner */}
      <div className="bg-slate-900/80 rounded-lg p-3 border border-slate-800 mb-4 space-y-1.5 font-mono text-xs">
        <div className="flex justify-between items-center text-slate-300">
          <span className="text-slate-500 flex items-center space-x-1">
            <Zap className="h-3 w-3" />
            <span>Last Reason:</span>
          </span>
          <span className="truncate max-w-[200px] text-right font-medium">
            {gateState?.reason || 'System Initialized'}
          </span>
        </div>
        <div className="flex justify-between items-center text-slate-300">
          <span className="text-slate-500 flex items-center space-x-1">
            <ShieldCheck className="h-3 w-3" />
            <span>Triggered By:</span>
          </span>
          <span className="truncate max-w-[200px] text-right font-medium">
            {gateState?.last_trigger_by || 'Auto/Sensors'}
          </span>
        </div>
        {isUnlocked && (
          <div className="flex justify-between items-center text-emerald-400 pt-1 border-t border-slate-800">
            <span className="flex items-center space-x-1">
              <Clock className="h-3.5 w-3.5 animate-spin" />
              <span>Auto-Relock In:</span>
            </span>
            <span className="text-sm font-bold">{remainingSec}s</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="mb-3 p-2 text-xs bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded flex items-center space-x-1.5">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Manual Override Controls */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => handleAction('OPEN', 'Manual Operator Override')}
          disabled={loadingAction || isUnlocked}
          className={`flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
            isUnlocked
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400 active:scale-[0.98]'
          }`}
        >
          <Unlock className="h-3.5 w-3.5" />
          <span>Manual Open</span>
        </button>

        <button
          onClick={() => handleAction('LOCK', 'Manual Security Override Lock')}
          disabled={loadingAction || !isUnlocked}
          className={`flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
            !isUnlocked
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 border border-rose-400 active:scale-[0.98]'
          }`}
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Lock Gate</span>
        </button>
      </div>
    </div>
  );
}
