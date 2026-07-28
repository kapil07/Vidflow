import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Eye, Clock, Copy, Film, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { VideoPlayer } from '../components/video/VideoPlayer';
import { VideoCard } from '../components/video/VideoCard';
import type { Video } from '../types';
import { videoApi } from '../api/apiClient';
import { useToast } from '../context/ToastContext';

export const WatchPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [video, setVideo] = useState<Video | null>(null);
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const fetchVideoDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await videoApi.getById(id);
      if (res.data) {
        setVideo(res.data);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to load video details.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchRelatedVideos = useCallback(async () => {
    try {
      const res = await videoApi.list({ limit: 6, status: 'READY' });
      if (res.data?.videos) {
        setRelatedVideos(res.data.videos.filter((v) => v.id !== id));
      }
    } catch (err) {
      console.error('Error fetching related videos:', err);
    }
  }, [id]);

  useEffect(() => {
    fetchVideoDetails();
    fetchRelatedVideos();
  }, [fetchVideoDetails, fetchRelatedVideos]);

  const copyStreamUrl = () => {
    if (!video) return;
    const url = `${window.location.origin}${videoApi.getStreamUrl(video.id)}`;
    navigator.clipboard.writeText(url);
    showToast('HTTP Stream URL copied to clipboard!', 'success');
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto py-8">
        <div className="w-full aspect-video rounded-3xl bg-slate-900 animate-pulse" />
        <div className="h-8 bg-slate-900 rounded-xl w-1/2 animate-pulse" />
        <div className="h-20 bg-slate-900 rounded-xl w-full animate-pulse" />
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="py-20 text-center glass-panel rounded-3xl border border-rose-500/30 max-w-xl mx-auto space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Video Not Found</h2>
        <p className="text-sm text-slate-400">{error || 'This video may have been deleted or does not exist.'}</p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl transition-all"
        >
          Return to Feed
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-12">
      {/* Primary Player & Video Metadata Column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Custom Video Player */}
        <VideoPlayer video={video} onRefreshStatus={fetchVideoDetails} />

        {/* Video Header & Meta */}
        <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">{video.title}</h1>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-2">
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-purple-400" />
                  {video.viewsCount || 0} views
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  {new Date(video.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={copyStreamUrl}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-all"
              >
                <Copy className="w-4 h-4 text-purple-400" />
                Copy Stream URL
              </button>
              <button
                onClick={fetchVideoDetails}
                title="Refresh Status"
                className="p-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-xl transition-all"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Description */}
          <div className="pt-4 border-t border-white/5 text-sm text-slate-300 leading-relaxed">
            <p className="whitespace-pre-line">{video.description || 'No description provided for this video.'}</p>
          </div>

          {/* Technical FFprobe Specs Box */}
          {video.metadata && (
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-purple-500/20 text-xs space-y-2">
              <div className="flex items-center gap-2 text-purple-400 font-bold uppercase tracking-wider text-[11px]">
                <Sparkles className="w-3.5 h-3.5" /> Transcode Technical Specs
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px]">Resolution</span>
                  <span className="font-mono font-semibold">
                    {video.metadata.width}x{video.metadata.height}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Video Codec</span>
                  <span className="font-mono font-semibold uppercase">{video.metadata.codec || 'H.264'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Audio Codec</span>
                  <span className="font-mono font-semibold uppercase">{video.metadata.audioCodec || 'AAC'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Framerate</span>
                  <span className="font-mono font-semibold">{video.metadata.frameRate || '30 fps'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Videos Sidebar */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Film className="w-5 h-5 text-purple-400" /> Related Streams
        </h3>
        <div className="flex flex-col gap-4">
          {relatedVideos.length > 0 ? (
            relatedVideos.map((rv) => (
              <VideoCard key={rv.id} video={rv} />
            ))
          ) : (
            <p className="text-xs text-slate-500">No other videos available yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
