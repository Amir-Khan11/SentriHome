import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { useWebSocket } from '../context/WebSocketContext';

export default function AlertToasts() {
  const { alerts, removeAlert, clearAllAlerts } = useWebSocket();

  if (!alerts || alerts.length === 0) return null;

  const getAlertStyles = (severity) => {
    switch (severity) {
      case 'danger':
      case 'error':
        return {
          border: 'border-rose-500/40',
          bg: 'bg-rose-950/90',
          icon: <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />,
          titleColor: 'text-rose-200',
        };
      case 'warning':
        return {
          border: 'border-amber-500/40',
          bg: 'bg-amber-950/90',
          icon: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />,
          titleColor: 'text-amber-200',
        };
      case 'success':
        return {
          border: 'border-emerald-500/40',
          bg: 'bg-emerald-950/90',
          icon: <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />,
          titleColor: 'text-emerald-200',
        };
      default:
        return {
          border: 'border-cyan-500/40',
          bg: 'bg-slate-900/90',
          icon: <Info className="h-4 w-4 text-cyan-400 shrink-0" />,
          titleColor: 'text-cyan-200',
        };
    }
  };

  return (
    <div className="fixed bottom-4 sm:bottom-5 right-4 sm:right-5 left-4 sm:left-auto z-50 flex flex-col space-y-2 max-w-sm sm:w-full pointer-events-none">
      <div className="flex justify-end pointer-events-auto mb-1">
        <button
          onClick={clearAllAlerts}
          className="text-[11px] font-mono text-slate-400 hover:text-slate-200 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800 transition"
        >
          Clear Alerts ({alerts.length})
        </button>
      </div>

      {alerts.slice(0, 4).map((alert) => {
        const styles = getAlertStyles(alert.severity);
        return (
          <div
            key={alert.id}
            className={`pointer-events-auto p-3 rounded-lg border backdrop-blur-md shadow-xl flex items-start space-x-2.5 transition-all duration-200 ${styles.bg} ${styles.border}`}
          >
            {styles.icon}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className={`text-xs font-semibold ${styles.titleColor}`}>{alert.title}</p>
                <span className="text-[10px] font-mono text-slate-400">
                  {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 break-words">{alert.message}</p>
            </div>
            <button
              onClick={() => removeAlert(alert.id)}
              className="text-slate-400 hover:text-slate-200 p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
