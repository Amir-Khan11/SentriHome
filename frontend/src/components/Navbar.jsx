import React, { useState } from 'react';
import { 
  Shield, 
  Video, 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  History, 
  Settings as SettingsIcon, 
  LogOut,
  Radio,
  Lock,
  Unlock,
  AlertCircle,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, logout } = useAuth();
  const { isConnected, gateState } = useWebSocket();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'live', label: 'Live Monitor', icon: Video },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'persons', label: 'Enrolled Personnel', icon: Users },
    { id: 'visitors', label: 'Visitor Queue', icon: UserCheck },
    { id: 'history', label: 'Access History', icon: History },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const isGateUnlocked = gateState?.state === 'OPEN' || gateState?.state === 'UNLOCKED';
  const isGatePending = gateState?.state === 'PENDING_APPROVAL';

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div
            className="flex items-center space-x-3 cursor-pointer shrink-0"
            onClick={() => handleTabSelect('live')}
          >
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/40">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base sm:text-lg tracking-wider text-slate-100 uppercase">
                  Sentri<span className="text-emerald-400">Home</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hidden sm:inline-block">
                  AI SECURE
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 tracking-tight">Access Control & Threat Detection</p>
            </div>
          </div>

          {/* Desktop Navigation Links (only on lg screens and up to avoid wrapping/overflow) */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabSelect(item.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs xl:text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Status Badges & User info */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Real-time WS status indicator (badge on sm+, compact pulse dot on smaller) */}
            <div
              title={isConnected ? 'WebSocket Online' : 'WebSocket Disconnected'}
              className="flex items-center space-x-1.5 px-2 sm:px-2.5 py-1 rounded-full text-xs font-mono border border-slate-800 bg-slate-900/60"
            >
              <Radio className={`h-3 w-3 ${isConnected ? 'text-emerald-400 animate-pulse' : 'text-rose-400'}`} />
              <span className={`hidden sm:inline ${isConnected ? 'text-slate-300' : 'text-rose-400'}`}>
                {isConnected ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            {/* Quick Gate state pill */}
            <div
              className={`flex items-center space-x-1.5 px-2 sm:px-2.5 py-1 rounded-full text-xs font-mono border ${
                isGateUnlocked
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 animate-pulse'
                  : isGatePending
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 animate-pulse'
                  : 'bg-slate-900/80 text-slate-400 border-slate-800'
              }`}
            >
              {isGateUnlocked ? (
                <>
                  <Unlock className="h-3 w-3 text-emerald-400" />
                  <span className="text-[11px] sm:text-xs">OPEN</span>
                </>
              ) : isGatePending ? (
                <>
                  <AlertCircle className="h-3 w-3 text-amber-400" />
                  <span className="text-[11px] sm:text-xs">PENDING</span>
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3 text-slate-400" />
                  <span className="text-[11px] sm:text-xs">LOCKED</span>
                </>
              )}
            </div>

            {/* User Profile & Logout */}
            <div className="flex items-center space-x-2 border-l border-slate-800 pl-2 sm:pl-3">
              <div className="hidden md:block text-right">
                <p className="text-xs font-medium text-slate-200">{user?.full_name || user?.username}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">{user?.role || 'Operator'}</p>
              </div>
              <button
                onClick={logout}
                title="Sign Out"
                className="p-1.5 sm:p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile Menu Toggle Button (only on screens < lg) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800 transition"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5 text-emerald-400" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer (strictly rendered only when toggled on mobile, eliminating duplicate navigation) */}
        {mobileMenuOpen && (
          <nav className="lg:hidden pb-4 pt-2 border-t border-slate-800/80 animate-fadeIn space-y-1">
            <div className="px-3 py-2 mb-2 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">{user?.full_name || user?.username}</span>
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">{user?.role || 'Operator'}</span>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabSelect(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-300 hover:bg-slate-900/80 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="text-left font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
