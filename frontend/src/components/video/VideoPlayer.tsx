import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Loader2, AlertTriangle, RotateCcw } from 'lucide-react';
import type { Video } from '../../types';
import { videoApi } from '../../api/apiClient';

interface VideoPlayerProps {
  video: Video;
  onRefreshStatus?: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, onRefreshStatus }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [streamError, setStreamError] = useState(false);

  const streamUrl = videoApi.getStreamUrl(video.id);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const handleTimeUpdate = () => setCurrentTime(v.currentTime);
    const handleLoadedMetadata = () => setDuration(v.duration);
    const handleWaiting = () => setIsBuffering(true);
    const handlePlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
    };
    const handlePause = () => setIsPlaying(false);
    const handleError = () => {
      setStreamError(true);
      setIsBuffering(false);
    };

    v.addEventListener('timeupdate', handleTimeUpdate);
    v.addEventListener('loadedmetadata', handleLoadedMetadata);
    v.addEventListener('waiting', handleWaiting);
    v.addEventListener('playing', handlePlaying);
    v.addEventListener('pause', handlePause);
    v.addEventListener('error', handleError);

    return () => {
      v.removeEventListener('timeupdate', handleTimeUpdate);
      v.removeEventListener('loadedmetadata', handleLoadedMetadata);
      v.removeEventListener('waiting', handleWaiting);
      v.removeEventListener('playing', handlePlaying);
      v.removeEventListener('pause', handlePause);
      v.removeEventListener('error', handleError);
    };
  }, [streamUrl]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => setStreamError(true));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    if (isMuted) {
      videoRef.current.volume = volume || 1;
      setIsMuted(false);
    } else {
      videoRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (!videoRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      videoRef.current.requestFullscreen();
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '00:00';
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (video.status === 'PROCESSING' || video.status === 'QUEUED') {
    return (
      <div className="w-full aspect-video rounded-3xl glass-panel border border-amber-500/30 flex flex-col items-center justify-center p-8 text-center gap-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-amber-500/5 animate-pulse" />
        <div className="p-4 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400">
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-amber-300">
            Video Transcoding in Progress
          </h3>
          <p className="text-sm text-slate-400 mt-1 max-w-md">
            VidFlow BullMQ worker is currently encoding your raw video and generating thumbnails.
          </p>
        </div>
        {onRefreshStatus && (
          <button
            onClick={onRefreshStatus}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 text-amber-200 text-sm font-semibold rounded-xl transition-all"
          >
            <RotateCcw className="w-4 h-4" /> Check Transcode Status
          </button>
        )}
      </div>
    );
  }

  if (video.status === 'ERROR') {
    return (
      <div className="w-full aspect-video rounded-3xl glass-panel border border-rose-500/30 flex flex-col items-center justify-center p-8 text-center gap-4">
        <div className="p-4 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400">
          <AlertTriangle className="w-10 h-10" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-rose-300">Transcoding Failed</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-md">
            {video.errorMessage || 'An error occurred during video processing.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video rounded-3xl overflow-hidden glass-panel border border-white/10 shadow-2xl group bg-black">
      {/* Video Element */}
      <video
        ref={videoRef}
        src={streamUrl}
        crossOrigin="anonymous"
        className="w-full h-full object-contain cursor-pointer"
        onClick={togglePlay}
      />

      {/* Buffering Indicator */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-xs pointer-events-none">
          <Loader2 className="w-12 h-12 text-purple-400 animate-spin" />
        </div>
      )}

      {/* Stream Error Overlay */}
      {streamError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-6 text-center">
          <AlertTriangle className="w-10 h-10 text-rose-400 mb-2" />
          <h4 className="text-lg font-bold text-white">Stream Unavailable</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            Make sure the backend API is running and video file exists.
          </p>
        </div>
      )}

      {/* Control Bar Overlay */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col gap-2">
        {/* Timeline Slider */}
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400"
        />

        {/* Buttons Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
            </button>

            {/* Volume */}
            <div className="flex items-center gap-2 group/vol">
              <button
                onClick={toggleMute}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-5 h-5 text-rose-400" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-20 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
              />
            </div>

            {/* Time Stamp */}
            <span className="text-xs font-mono text-slate-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Resolution Tag */}
            {video.metadata?.height && (
              <span className="px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-500/40 text-[11px] font-bold text-purple-300">
                {video.metadata.height}p
              </span>
            )}

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Maximize className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
