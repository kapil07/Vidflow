import React, { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, Film, Trash2, Edit3, Eye, Copy, RefreshCw, Plus, CheckCircle2, Loader2, AlertCircle, Clock, X, Save, HardDrive, AlertTriangle } from 'lucide-react';
import { videoApi } from '../api/apiClient';
import type { Video } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useStorageInfo } from '../hooks/useStorageInfo';
import { Link } from 'react-router-dom';

interface StudioPageProps {
  onOpenUpload: () => void;
}

export const StudioPage: React.FC<StudioPageProps> = ({ onOpenUpload }) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const { storageInfo, loading: storageLoading, refetch: refetchStorage } = useStorageInfo();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchUserVideos = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await videoApi.list({ limit: 50 });
      if (res.data?.videos) {
        setVideos(res.data.videos);
      }
    } catch (err) {
      console.error('Error fetching studio videos:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchUserVideos();
  }, [fetchUserVideos]);

  const handleEditClick = (v: Video) => {
    setEditingVideo(v);
    setEditTitle(v.title);
    setEditDescription(v.description || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo) return;
    try {
      setSubmittingEdit(true);
      const res = await videoApi.update(editingVideo.id, {
        title: editTitle,
        description: editDescription,
      });
      if (res.data) {
        showToast('Video metadata updated successfully!', 'success');
        setVideos((prev) => prev.map((v) => (v.id === editingVideo.id ? res.data : v)));
        setEditingVideo(null);
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update video.', 'error');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this video?')) return;
    try {
      setDeletingId(id);
      await videoApi.delete(id);
      showToast('Video deleted successfully.', 'info');
      setVideos((prev) => prev.filter((v) => v.id !== id));
      refetchStorage();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete video.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const copyStreamUrl = (id: string) => {
    const url = `${window.location.origin}${videoApi.getStreamUrl(id)}`;
    navigator.clipboard.writeText(url);
    showToast('Stream URL copied to clipboard!', 'success');
  };

  if (!isAuthenticated) {
    return (
      <div className="py-20 text-center glass-panel rounded-3xl border border-white/10 max-w-md mx-auto space-y-4">
        <LayoutDashboard className="w-12 h-12 text-purple-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Creator Studio Authentication</h2>
        <p className="text-xs text-slate-400">Please sign in to view and manage your uploaded video catalog.</p>
        <button
          onClick={() => openAuthModal('login')}
          className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold rounded-xl shadow-lg transition-all"
        >
          Sign In Now
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-6 rounded-3xl border border-white/10">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-purple-400" /> Creator Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1">Manage, update, and monitor transcode status of your uploaded media.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => { fetchUserVideos(); refetchStorage(); }}
            className="flex items-center gap-2 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 font-medium rounded-xl transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          <button
            onClick={onOpenUpload}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-purple-600/30 transition-all"
          >
            <Plus className="w-4 h-4" /> Upload New Video
          </button>
        </div>
      </div>

      {/* Storage Usage Card */}
      {storageInfo && (
        <div className={`glass-panel p-5 rounded-2xl border ${
          storageInfo.percentageUsed >= 90 ? 'border-rose-500/30' : 'border-white/10'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {storageInfo.percentageUsed >= 90 ? (
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              ) : (
                <HardDrive className="w-4 h-4 text-purple-400" />
              )}
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Storage Usage
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 font-mono">
                {storageInfo.storageUsedMB.toFixed(1)} MB / {storageInfo.storageLimitMB.toFixed(1)} MB
              </span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                storageInfo.percentageUsed >= 90
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  : storageInfo.percentageUsed >= 50
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  : 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
              }`}>
                {Math.round(storageInfo.percentageUsed)}%
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                storageInfo.percentageUsed >= 90
                  ? 'bg-gradient-to-r from-rose-500 to-orange-400'
                  : storageInfo.percentageUsed >= 50
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-400'
                  : 'bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-400'
              }`}
              style={{ width: `${Math.max(2, Math.min(100, storageInfo.percentageUsed))}%` }}
            />
          </div>
          {storageInfo.percentageUsed >= 90 && (
            <p className="text-[11px] text-rose-400/80 mt-2 font-medium">
              ⚠ Storage almost full — delete unused videos to free space before uploading more.
            </p>
          )}
        </div>
      )}

      {/* Videos Management Table */}
      <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
        {loading ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
            <p className="text-xs font-mono">Loading video database records...</p>
          </div>
        ) : videos.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/80 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-white/5">
                <tr>
                  <th className="p-4">Video Info</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Views</th>
                  <th className="p-4">Duration</th>
                  <th className="p-4">Date Uploaded</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {videos.map((vid) => (
                  <tr key={vid.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-8 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-white/10 relative">
                          {vid.thumbnailUrl ? (
                            <img src={videoApi.getThumbnailUrl(vid.id)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <Film className="w-4 h-4 text-purple-400 absolute inset-0 m-auto" />
                          )}
                        </div>
                        <div>
                          <Link to={`/watch/${vid.id}`} className="font-semibold text-white hover:text-purple-300 line-clamp-1">
                            {vid.title}
                          </Link>
                          <span className="text-[11px] text-slate-500 font-mono">{vid.originalFilename}</span>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      {vid.status === 'READY' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" /> Ready
                        </span>
                      )}
                      {vid.status === 'PROCESSING' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 processing-pulse">
                          <Loader2 className="w-3 h-3 animate-spin" /> Transcoding
                        </span>
                      )}
                      {vid.status === 'QUEUED' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                          <Clock className="w-3 h-3" /> Queued
                        </span>
                      )}
                      {vid.status === 'ERROR' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                          <AlertCircle className="w-3 h-3" /> Error
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-slate-300 font-mono text-xs">
                      {vid.viewsCount || 0}
                    </td>

                    <td className="p-4 text-slate-300 font-mono text-xs">
                      {vid.duration ? `${Math.floor(vid.duration / 60)}m ${Math.floor(vid.duration % 60)}s` : '--'}
                    </td>

                    <td className="p-4 text-slate-400 text-xs">
                      {new Date(vid.createdAt).toLocaleDateString()}
                    </td>

                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/watch/${vid.id}`}
                          title="Watch Stream"
                          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-purple-500 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => copyStreamUrl(vid.id)}
                          title="Copy Stream Link"
                          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-cyan-500 transition-all"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEditClick(vid)}
                          title="Edit Video"
                          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-indigo-500 transition-all"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(vid.id)}
                          disabled={deletingId === vid.id}
                          title="Delete Video"
                          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-rose-400 hover:bg-rose-500/10 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <Film className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">No Uploaded Videos Yet</p>
            <p className="text-xs text-slate-500">Upload your first video to see transcode stats and stream URLs.</p>
            <button
              onClick={onOpenUpload}
              className="mt-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl transition-all"
            >
              Upload Video
            </button>
          </div>
        )}
      </div>

      {/* Edit Video Modal */}
      {editingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="relative w-full max-w-lg p-6 glass-panel rounded-3xl border border-white/10 shadow-2xl">
            <button
              onClick={() => setEditingVideo(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-white mb-4">Edit Video Metadata</h3>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 uppercase mb-1">Description</label>
                <textarea
                  rows={4}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-sm text-white outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingVideo(null)}
                  className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="flex items-center gap-1.5 px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl transition-all"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
