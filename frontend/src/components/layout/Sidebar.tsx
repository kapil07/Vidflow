import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutDashboard, HardDrive, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();

  // Storage calculation helper
  const formatBytes = (bytesStr?: string | number) => {
    const bytes = Number(bytesStr || 0);
    if (bytes === 0) return '0 MB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const used = Number(user?.storageUsed || 0);
  const limit = Number(user?.storageLimit || 5 * 1024 * 1024 * 1024); // 5GB fallback
  const percentage = Math.min(100, Math.round((used / limit) * 100));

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
      {isAuthenticated && user && (
        <div className="mt-auto p-4 rounded-2xl glass-card border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Storage Quota
              </span>
            </div>
            <span className="text-xs font-bold text-purple-400">{percentage}%</span>
          </div>

          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden mb-2 border border-slate-800">
            <div
              className="bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(5, percentage)}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-400 flex justify-between">
            <span>{formatBytes(used)} used</span>
            <span>{formatBytes(limit)} limit</span>
          </p>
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
