import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutDashboard, HardDrive, Sparkles, AlertTriangle, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStorageInfo } from '../../hooks/useStorageInfo';

export const Sidebar: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { storageInfo, loading: storageLoading } = useStorageInfo();

  const formatMB = (mb: number) => {
    if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
    return `${mb.toFixed(1)} MB`;
  };

  const percentage = storageInfo ? Math.min(100, Math.round(storageInfo.percentageUsed)) : 0;
  const isNearLimit = percentage >= 90;
  const isOverHalf = percentage >= 50;

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col gap-6 p-4 min-h-[calc(100vh-4rem)] glass-panel border-r border-white/5">
      {/* Navigation Links */}
      <nav className="space-y-1.5">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/20 text-purple-300 border border-purple-500/30 font-semibold shadow-lg shadow-purple-900/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`
          }
        >
          <Home className="w-5 h-5 text-purple-400" />
          <span>Explore Video Feed</span>
        </NavLink>

        <NavLink
          to="/studio"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/20 text-purple-300 border border-purple-500/30 font-semibold shadow-lg shadow-purple-900/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5 text-cyan-400" />
          <span>Creator Studio</span>
        </NavLink>
      </nav>

      {/* Storage Quota Card (if logged in) */}
      {isAuthenticated && (
        <div className={`mt-auto p-4 rounded-2xl glass-card border relative overflow-hidden ${
          isNearLimit ? 'border-rose-500/30' : 'border-white/10'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {isNearLimit ? (
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              ) : (
                <HardDrive className="w-4 h-4 text-purple-400" />
              )}
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Storage Quota
              </span>
            </div>
            {storageLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-slate-500 animate-spin" />
            ) : (
              <span className={`text-xs font-bold ${
                isNearLimit ? 'text-rose-400' : 'text-purple-400'
              }`}>{percentage}%</span>
            )}
          </div>

          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden mb-2 border border-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isNearLimit
                  ? 'bg-gradient-to-r from-rose-500 to-orange-400'
                  : isOverHalf
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-400'
                  : 'bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-400'
              }`}
              style={{ width: `${Math.max(5, percentage)}%` }}
            />
          </div>

          {storageInfo ? (
            <>
              <p className="text-[11px] text-slate-400 flex justify-between">
                <span>{formatMB(storageInfo.storageUsedMB)} used</span>
                <span>{formatMB(storageInfo.storageLimitMB)} limit</span>
              </p>
              {isNearLimit && (
                <p className="text-[10px] text-rose-400/80 mt-1.5 font-medium">
                  ⚠ Storage almost full — delete videos to free space
                </p>
              )}
            </>
          ) : !storageLoading ? (
            <p className="text-[11px] text-slate-500">Unable to load storage data</p>
          ) : null}
        </div>
      )}

      {/* Platform Features Highlight */}
      <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-950/80 border border-purple-500/20 text-xs text-slate-400 space-y-2">
        <div className="flex items-center gap-2 text-purple-300 font-semibold">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span>Transcoding Engine</span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Automated FFmpeg background transcoding with BullMQ Redis message queues & HTTP range streaming.
        </p>
      </div>
    </aside>
  );
};
