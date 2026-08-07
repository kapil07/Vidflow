import React, { useState, useEffect } from 'react';
import { X, Upload, CheckCircle2, Loader2, AlertCircle, Sparkles, FileVideo, ArrowRight, HardDrive, AlertTriangle } from 'lucide-react';
import { videoApi } from '../../api/apiClient';
import { useToast } from '../../context/ToastContext';
import { useStorageInfo } from '../../hooks/useStorageInfo';
import type { VideoStatus } from '../../types';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [createdVideoId, setCreatedVideoId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<VideoStatus>('UPLOADING');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { showToast } = useToast();
  const { storageInfo, refetch: refetchStorage } = useStorageInfo();

  const fileExceedsQuota = file && storageInfo
    ? file.size > storageInfo.remainingBytes
    : false;

  useEffect(() => {
    let interval: any = null;
    if (step === 4 && createdVideoId && processingStatus !== 'READY' && processingStatus !== 'ERROR') {
      interval = setInterval(async () => {
        try {
          const res = await videoApi.getStatus(createdVideoId);
          if (res.data) {
            setProcessingStatus(res.data.status);
            if (res.data.status === 'READY') {
              showToast('Video transcoding complete! Ready to stream.', 'success');
              if (onSuccess) onSuccess();
            } else if (res.data.status === 'ERROR') {
              setErrorMessage(res.data.errorMessage || 'Transcoding failed.');
              showToast('Transcoding error occurred.', 'error');
            }
          }
        } catch (err) {
          console.error('Error checking status:', err);
        }
      }, 2500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, createdVideoId, processingStatus, showToast, onSuccess]);

  if (!isOpen) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selected = e.dataTransfer.files[0];
      if (selected.type.startsWith('video/')) {
        setFile(selected);
        if (!title) {
          setTitle(selected.name.replace(/\.[^/.]+$/, ''));
        }
      } else {
        showToast('Please select a valid video file.', 'error');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      if (!title) {
        setTitle(selected.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleStartUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      showToast('Please select a video file first.', 'error');
      return;
    }

    try {
      setStep(3);
      setUploadProgress(10);

      // Step 1: Create Video Record
      const created = await videoApi.create(title, description);
      const videoId = created.data.id;
      setCreatedVideoId(videoId);

      // Step 2: Upload File with progress
      await videoApi.upload(videoId, file, (progressEvent) => {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(percent);
      });

      setStep(4);
      setProcessingStatus('QUEUED');
      showToast('File uploaded successfully! Transcoding job queued.', 'info');
      refetchStorage();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Upload failed.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      setStep(1);
    }
  };

  const handleReset = () => {
    setStep(1);
    setTitle('');
    setDescription('');
    setFile(null);
    setUploadProgress(0);
    setCreatedVideoId(null);
    setProcessingStatus('UPLOADING');
    setErrorMessage(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-xl p-8 glass-panel rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-purple-600/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-cyan-600/30 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={handleReset}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            VidFlow Creator Studio
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Upload & Transcode Video
          </h2>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center justify-between mb-8 px-4">
          <div className={`flex items-center gap-2 text-xs font-semibold ${step >= 1 ? 'text-purple-400' : 'text-slate-600'}`}>
            <span className="w-6 h-6 rounded-full bg-slate-900 border border-current flex items-center justify-center">1</span>
            <span>Metadata</span>
          </div>
          <div className="w-8 h-0.5 bg-slate-800" />
          <div className={`flex items-center gap-2 text-xs font-semibold ${step >= 2 ? 'text-purple-400' : 'text-slate-600'}`}>
            <span className="w-6 h-6 rounded-full bg-slate-900 border border-current flex items-center justify-center">2</span>
            <span>File Select</span>
          </div>
          <div className="w-8 h-0.5 bg-slate-800" />
          <div className={`flex items-center gap-2 text-xs font-semibold ${step >= 3 ? 'text-purple-400' : 'text-slate-600'}`}>
            <span className="w-6 h-6 rounded-full bg-slate-900 border border-current flex items-center justify-center">3</span>
            <span>Transcode</span>
          </div>
        </div>

        {/* STEP 1 & 2 Form */}
        {step <= 2 && (
          <form onSubmit={handleStartUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1">
                Video Title *
              </label>
              <input
                type="text"
                required
                placeholder="Enter a descriptive video title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900/80 border border-slate-800 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 rounded-xl text-sm text-white placeholder-slate-500 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                rows={3}
                placeholder="What is this video about? Add tags or summary..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900/80 border border-slate-800 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 rounded-xl text-sm text-white placeholder-slate-500 outline-none transition-all resize-none"
              />
            </div>

            {/* Dropzone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                dragActive
                  ? 'border-purple-500 bg-purple-500/10 scale-[1.01]'
                  : file
                  ? 'border-emerald-500/50 bg-emerald-950/20'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-900/40'
              }`}
            >
              <input
                type="file"
                accept="video/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-400">
                    <FileVideo className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-semibold text-emerald-300">{file.name}</p>
                  <p className="text-xs text-slate-400">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="p-3 rounded-full bg-purple-500/10 text-purple-400">
                    <Upload className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-semibold text-slate-200">
                    Drag & drop your video file here, or <span className="text-purple-400 underline">browse</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    MP4, MOV, MKV, AVI supported (up to 500MB)
                  </p>
                </div>
              )}
            </div>

            {/* Storage info below dropzone */}
            {storageInfo && (
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs ${
                fileExceedsQuota
                  ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                  : 'bg-slate-900/60 border border-slate-800 text-slate-400'
              }`}>
                {fileExceedsQuota ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <HardDrive className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {fileExceedsQuota
                    ? `File (${(file!.size / (1024 * 1024)).toFixed(1)} MB) exceeds remaining storage (${(storageInfo.remainingBytes / (1024 * 1024)).toFixed(1)} MB)`
                    : `${storageInfo.storageUsedMB.toFixed(1)} MB of ${storageInfo.storageLimitMB.toFixed(1)} MB used · ${(storageInfo.remainingBytes / (1024 * 1024)).toFixed(1)} MB remaining`
                  }
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={!file || !title || fileExceedsQuota}
              className="w-full mt-4 py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-purple-600/30 hover:shadow-purple-600/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span>Start Upload & Transcode</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 3: Upload Progress */}
        {step === 3 && (
          <div className="py-8 flex flex-col items-center justify-center gap-4 text-center">
            <Loader2 className="w-12 h-12 text-purple-400 animate-spin" />
            <h3 className="text-lg font-bold text-white">Uploading raw video to server...</h3>
            <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden border border-slate-800 max-w-sm">
              <div
                className="bg-gradient-to-r from-purple-500 to-cyan-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-xs font-mono text-slate-400">{uploadProgress}% complete</p>
          </div>
        )}

        {/* STEP 4: Processing / Transcoding Tracker */}
        {step === 4 && (
          <div className="py-6 flex flex-col items-center justify-center gap-4 text-center">
            {processingStatus === 'READY' ? (
              <>
                <div className="p-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <CheckCircle2 className="w-12 h-12" />
                </div>
                <h3 className="text-xl font-bold text-emerald-300">Transcoding Complete!</h3>
                <p className="text-xs text-slate-400">
                  Your video is encoded, thumbnail generated, and ready for HTTP range streaming.
                </p>
                <button
                  onClick={handleReset}
                  className="mt-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-emerald-600/30 transition-all"
                >
                  Done & Close
                </button>
              </>
            ) : processingStatus === 'ERROR' ? (
              <>
                <div className="p-4 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400">
                  <AlertCircle className="w-12 h-12" />
                </div>
                <h3 className="text-xl font-bold text-rose-300">Transcoding Failed</h3>
                <p className="text-xs text-slate-400">{errorMessage || 'An error occurred.'}</p>
                <button
                  onClick={handleReset}
                  className="mt-2 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold rounded-xl transition-all"
                >
                  Close Modal
                </button>
              </>
            ) : (
              <>
                <div className="p-4 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 processing-pulse">
                  <Loader2 className="w-12 h-12 animate-spin" />
                </div>
                <h3 className="text-xl font-bold text-amber-300">
                  {processingStatus === 'QUEUED' ? 'Queued in BullMQ...' : 'Transcoding via FFmpeg...'}
                </h3>
                <p className="text-xs text-slate-400 max-w-sm">
                  The background worker is extracting video metadata, generating poster thumbnail, and optimizing stream headers.
                </p>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  Status: {processingStatus}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
