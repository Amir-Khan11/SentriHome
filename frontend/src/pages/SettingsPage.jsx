import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Save, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck, 
  Bell, 
  Clock, 
  Lock,
  Send,
  Database
} from 'lucide-react';
import { api } from '../services/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    similarity_threshold: 0.60,
    gate_duration_sec: 5,
    visitor_expiration_sec: 120,
    cooldown_seconds: 4,
    camera_device_index: 0,
    liveness_enabled: true,
    browser_notifications_enabled: true,
    telegram_notifications_enabled: false,
    telegram_bot_token: '',
    telegram_chat_id: '',
    data_retention_days: 90
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getSettings();
      setSettings(data);
    } catch (err) {
      setError(err.message || 'Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save configuration settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
            <span>System Parameters & AI Calibration</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure biometric matching sensitivity, hardware gate interlock durations, and alert relays
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition self-start sm:self-auto"
          title="Reload Settings"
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

      {saveSuccess && (
        <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs flex items-center space-x-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>System configuration parameters committed successfully.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* ML & Facial Biometrics Calibration */}
        <div className="security-panel p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Sliders className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Neural Engine & Biometrics</h3>
              <p className="text-xs text-slate-400">Cosine threshold and anti-spoofing defense</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <label className="font-medium text-slate-200">
                  Cosine Similarity Match Threshold:
                </label>
                <span className="font-mono text-emerald-400 font-bold">
                  {Math.round(settings.similarity_threshold * 100)}% ({settings.similarity_threshold})
                </span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.85"
                step="0.01"
                value={settings.similarity_threshold}
                onChange={(e) => setSettings({ ...settings, similarity_threshold: parseFloat(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer bg-slate-900 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                <span>0.30 (Permissive)</span>
                <span>0.55 (Recommended for SFace)</span>
                <span>0.85 (Ultra Strict)</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-slate-800/60">
              <div>
                <p className="text-xs font-medium text-slate-200">Anti-Spoofing & Liveness Detection</p>
                <p className="text-[11px] text-slate-400">Rejects phone screens, paper prints, and static images</p>
              </div>
              <input
                type="checkbox"
                checked={settings.liveness_enabled}
                onChange={(e) => setSettings({ ...settings, liveness_enabled: e.target.checked })}
                className="h-4 w-4 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Physical Gate & Interlock Controls */}
        <div className="security-panel p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Lock className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Virtual Gate & Relay Interlock</h3>
              <p className="text-xs text-slate-400">Auto-relock timers and trigger anti-spam cooldowns</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Gate Open Duration (seconds)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={settings.gate_duration_sec}
                onChange={(e) => setSettings({ ...settings, gate_duration_sec: parseInt(e.target.value) || 5 })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Time before barrier automatically re-locks.</span>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Trigger Cooldown (seconds)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={settings.cooldown_seconds}
                onChange={(e) => setSettings({ ...settings, cooldown_seconds: parseInt(e.target.value) || 4 })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Prevents duplicate rapid log triggers.</span>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Visitor Request Expiration (sec)
              </label>
              <input
                type="number"
                min="30"
                max="600"
                value={settings.visitor_expiration_sec}
                onChange={(e) => setSettings({ ...settings, visitor_expiration_sec: parseInt(e.target.value) || 120 })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Timeout after which visitor requests expire.</span>
            </div>
          </div>
        </div>

        {/* Notifications & Telegram Alert Relay */}
        <div className="security-panel p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Bell className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Alert Relays & Remote Push</h3>
              <p className="text-xs text-slate-400">Desktop browser pushes and Telegram intrusion bot</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-200">Browser Desktop Notifications</p>
                <p className="text-[11px] text-slate-400">Receive popup audio alerts for gate events and unknown visitors</p>
              </div>
              <input
                type="checkbox"
                checked={settings.browser_notifications_enabled}
                onChange={(e) => setSettings({ ...settings, browser_notifications_enabled: e.target.checked })}
                className="h-4 w-4 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0 cursor-pointer"
              />
            </div>

            <div className="border-t border-slate-800/60 pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-200">Telegram Bot Notifications</p>
                  <p className="text-[11px] text-slate-400">Dispatch snapshot photo and alert message to Telegram channel/DM</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.telegram_notifications_enabled}
                  onChange={(e) => setSettings({ ...settings, telegram_notifications_enabled: e.target.checked })}
                  className="h-4 w-4 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0 cursor-pointer"
                />
              </div>

              {settings.telegram_notifications_enabled && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Telegram Bot Token</label>
                    <input
                      type="text"
                      placeholder="123456789:ABCdefGhIJKlmNoPQRstuVWxYZ"
                      value={settings.telegram_bot_token || ''}
                      onChange={(e) => setSettings({ ...settings, telegram_bot_token: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Telegram Chat / Channel ID</label>
                    <input
                      type="text"
                      placeholder="-1001234567890 or @your_channel"
                      value={settings.telegram_chat_id || ''}
                      onChange={(e) => setSettings({ ...settings, telegram_chat_id: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Data Privacy & Retention */}
        <div className="security-panel p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Database className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Data Retention & Privacy</h3>
              <p className="text-xs text-slate-400">Compliance with GDPR biometric storage limits</p>
            </div>
          </div>

          <div className="text-xs max-w-sm">
            <label className="block text-slate-300 font-medium mb-1">
              Audit Logs & Visitor Photos Retention (Days)
            </label>
            <input
              type="number"
              min="7"
              max="365"
              value={settings.data_retention_days}
              onChange={(e) => setSettings({ ...settings, data_retention_days: parseInt(e.target.value) || 90 })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold uppercase tracking-wider shadow-lg shadow-emerald-600/30 transition disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Writing Parameters...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
