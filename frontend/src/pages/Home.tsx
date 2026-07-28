import React, { useState, useEffect } from 'react';
import { Sparkles, Film, Filter, RefreshCw, Play, ShieldCheck, Zap } from 'lucide-react';
import { VideoCard } from '../components/video/VideoCard';
import type { Video } from '../types';
import { videoApi } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';

interface HomeProps {
  searchQuery: string;
  onOpenUpload: () => void;
}

export const Home: React.FC<HomeProps> = ({ searchQuery, onOpenUpload }) => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { openAuthModal, isAuthenticated } = useAuth();

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const params: any = { limit: 20 };
      if (statusFilter !== 'ALL') {
        params.status = statusFilter;
      }
      const res = await videoApi.list(params);
      if (res.data?.videos) {
        setVideos(res.data.videos);
      }
    } catch (err) {
      console.error('Failed to load videos:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, [statusFilter]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchVideos();
  };

  const filteredVideos = videos.filter((v) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      v.title.toLowerCase().includes(q) ||
      (v.description && v.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden glass-panel border border-white/10 p-8 sm:p-12">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-96 h-96 bg-cyan-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Next-Gen Video Architecture
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            High-Performance Streaming & <span className="text-gradient">Transcoding</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            VidFlow encodes high-bitrate video uploads with BullMQ background processing, generating fast thumbnails and supporting byte-range HTTP 206 streaming.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              onClick={onOpenUpload}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-semibold text-sm rounded-full shadow-lg shadow-purple-600/30 hover:shadow-purple-600/50 active:scale-95 transition-all"
            >
              <Film className="w-4 h-4" />
              Upload & Transcode Now
            </button>

            {!isAuthenticated && (
              <button
                onClick={() => openAuthModal('register')}
                className="px-6 py-3 bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-200 text-sm font-semibold rounded-full transition-all"
              >
                Create Account
              </button>
            )}
          </div>
        </div>

        {/* Platform Stat Badges */}
        <div className="mt-8 pt-8 border-t border-white/5 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Transcode Engine</p>
              <p className="text-sm font-bold text-slate-200">FFmpeg + BullMQ</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Play className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Streaming API</p>
              <p className="text-sm font-bold text-slate-200">HTTP 206 Byte Ranges</p>
            </div>
          </div>

          <div className="flex items-center gap-3 col-span-2 sm:col-span-1">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Security</p>
              <p className="text-sm font-bold text-slate-200">Argon2 + JWT Tokens</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Refresh Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mr-2 shrink-0">
            <Filter className="w-3.5 h-3.5 text-purple-400" /> Filter:
          </span>
          {['ALL', 'READY', 'PROCESSING', 'QUEUED', 'ERROR'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 ${
                statusFilter === st
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 rounded-xl transition-all self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh List
        </button>
      </div>

      {/* Video Feed Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="glass-panel rounded-2xl aspect-video animate-pulse p-4 space-y-4">
              <div className="w-full h-3/4 bg-slate-900 rounded-xl" />
              <div className="w-2/3 h-4 bg-slate-900 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filteredVideos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVideos.map((vid) => (
            <VideoCard key={vid.id} video={vid} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center glass-panel rounded-3xl border border-white/5 space-y-3">
          <Film className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-slate-300">No Videos Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery
              ? `No videos matched your query "${searchQuery}".`
              : 'No videos available for this filter yet. Be the first to upload!'}
          </p>
          <button
            onClick={onOpenUpload}
            className="mt-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl transition-all"
          >
            Upload First Video
          </button>
        </div>
      )}
    </div>
  );
};
