import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Eye, Clock, CheckCircle2, AlertCircle, Loader2, Copy, Film } from 'lucide-react';
import type { Video } from '../../types';
import { videoApi } from '../../api/apiClient';
import { useToast } from '../../context/ToastContext';

interface VideoCardProps {
  video: Video;
  onSelect?: (video: Video) => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video }) => {
  const [imgError, setImgError] = useState(false);
  const { showToast } = useToast();

  const formatDuration = (secs?: number | null) => {
    if (!secs) return null;
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const copyStreamLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}${videoApi.getStreamUrl(video.id)}`;
    navigator.clipboard.writeText(url);
    showToast('Stream URL copied to clipboard!', 'success');
  };

  const renderStatusBadge = () => {
    switch (video.status) {
      case 'READY':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 backdrop-blur-md">
            <CheckCircle2 className="w-3.5 h-3.5" /> Ready
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400 backdrop-blur-md processing-pulse">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing
          </span>
        );
      case 'QUEUED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 backdrop-blur-md">
            <Clock className="w-3.5 h-3.5" /> Queued
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-400 backdrop-blur-md">
            <AlertCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-500/10 border border-purple-500/30 text-purple-400 backdrop-blur-md">
            Uploading
          </span>
        );
    }
  };

  return (
    <Link
      to={`/watch/${video.id}`}
      className="group flex flex-col glass-card rounded-2xl overflow-hidden hover:-translate-y-1 transition-all duration-300 relative"
    >
      {/* Thumbnail Container */}
      <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
        {video.thumbnailUrl && !imgError ? (
          <img
            src={videoApi.getThumbnailUrl(video.id)}
            alt={video.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-purple-950/40 to-slate-950 flex flex-col items-center justify-center gap-2 group-hover:scale-105 transition-transform duration-500">
            <div className="p-3 rounded-full bg-purple-500/10 border border-purple-500/20">
              <Film className="w-8 h-8 text-purple-400/80" />
            </div>
            <span className="text-xs text-slate-500 font-medium">VidFlow Stream</span>
          </div>
        )}

        {/* Hover Overlay Play Icon */}
        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 backdrop-blur-[2px] transition-opacity duration-300 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-purple-600/90 text-white flex items-center justify-center shadow-xl shadow-purple-600/40 transform scale-90 group-hover:scale-100 transition-transform duration-300">
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </div>
        </div>

        {/* Status Tag Overlay */}
        <div className="absolute top-3 left-3">{renderStatusBadge()}</div>

        {/* Duration Pill */}
        {video.duration && (
          <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-slate-950/80 border border-white/10 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
            {formatDuration(video.duration)}
          </div>
        )}
      </div>

      {/* Details Container */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="text-base font-bold text-slate-100 line-clamp-1 group-hover:text-purple-300 transition-colors">
          {video.title}
        </h3>
        <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
          {video.description || 'No description provided.'}
        </p>

        {/* Meta Stats Row */}
        <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/5 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              {video.viewsCount || 0} views
            </span>
            <span>•</span>
            <span>{new Date(video.createdAt).toLocaleDateString()}</span>
          </div>

          {/* Quick Copy Stream Link */}
          <button
            onClick={copyStreamLink}
            title="Copy HTTP Stream URL"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Link>
  );
};
