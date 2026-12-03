import { useEffect, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ImagePlus,
  Loader2,
  RefreshCw,
  ScanSearch,
  Trash2,
  Upload
} from 'lucide-react';
import { ApiError, api, uploadScreeningWithProgress } from '../lib/api';
import type { AiServiceStatus } from '../types';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function Screen() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [batch, setBatch] = useState('');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [aiStatus, setAiStatus] = useState<AiServiceStatus | null>(null);

  useEffect(() => {
    api<{ ai: AiServiceStatus }>('/health')
      .then((res) => setAiStatus(res.ai))
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectFile = (candidate?: File) => {
    if (!candidate) return;
    if (!ALLOWED_TYPES.includes(candidate.type)) {
      setError('Unsupported file format. Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (candidate.size > MAX_SIZE_BYTES) {
      setError('Image exceeds the 10 MB size limit. Choose a smaller photo.');
      return;
    }

    setError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(candidate);
    setPreviewUrl(URL.createObjectURL(candidate));
  };

  const removeFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setProgress(0);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    selectFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async () => {
    if (!file || busy) return;
    setError('');
    setBusy(true);
    setProgress(0);

    try {
      const result = await uploadScreeningWithProgress(file, batch, setProgress);
      navigate(`/results/${result.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Screening failed. Please try again.');
      }
      setBusy(false);
      setProgress(0);
    }
  };

  const aiUnavailable = aiStatus && (!aiStatus.configured || !aiStatus.reachable || !aiStatus.modelLoaded);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-4xl font-medium sm:text-5xl">Image Screening</h1>
        <p className="mt-2 text-bark-600">
          Upload an oyster mushroom or substrate photo for visual AI screening across 8 health and contamination classes.
        </p>
      </div>

      {aiUnavailable && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle size={19} className="mt-0.5 shrink-0 text-amber-700" />
          <div>
            <div className="font-semibold">AI inference model not loaded</div>
            <p className="mt-0.5 text-amber-800">
              {aiStatus.reason ||
                'Connect the FastAPI AI service with trained model weights to run live screenings. No fake predictions will be generated.'}
            </p>
          </div>
        </div>
      )}

      <div className="card space-y-5 p-5 sm:p-6">
        {!previewUrl ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition ${
              dragging
                ? 'border-forest-500 bg-forest-50'
                : 'border-bark-200 hover:border-forest-400 hover:bg-bark-50/70'
            }`}
          >
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-forest-50 text-forest-700">
              <Upload size={26} />
            </span>
            <p className="mt-4 text-lg font-semibold text-forest-900">Drag & drop an oyster mushroom photo</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-bark-500">
              <ImagePlus size={15} />
              or click to browse · JPG, PNG, WebP · max 10 MB
            </p>
            <span className="btn-ghost mt-5 pointer-events-none">Browse Image</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-bark-100 bg-forest-950/5">
              <img
                src={previewUrl}
                alt="Selected oyster mushroom sample"
                className="max-h-96 w-full object-contain"
              />
              {busy && (
                <div className="absolute inset-0 grid place-items-center bg-forest-950/45 text-white backdrop-blur-[1px]">
                  <div className="flex flex-col items-center gap-2 rounded-2xl bg-forest-900/90 px-6 py-4 text-sm font-medium">
                    <Loader2 size={24} className="animate-spin text-forest-300" />
                    <span>{progress < 100 ? `Uploading image (${progress}%)...` : 'Analyzing with AI model...'}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-forest-900">{file?.name}</p>
                <p className="text-xs text-bark-500">
                  {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                  className="btn-ghost !px-3.5 !py-2"
                >
                  <RefreshCw size={15} />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={removeFile}
                  disabled={busy}
                  className="btn-ghost !px-3.5 !py-2 !text-alert"
                >
                  <Trash2 size={15} />
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => selectFile(e.target.files?.[0])}
        />

        {busy && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-bark-600">
              <span>{progress < 100 ? 'Uploading image' : 'Running AI model inference'}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-bark-100">
              <div
                className="h-full rounded-full bg-forest-600 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-alert">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-end gap-3 pt-1">
          <div className="min-w-[12rem] flex-1">
            <label htmlFor="batch-input" className="block text-sm font-medium text-forest-900">
              Batch / Bag label (optional)
            </label>
            <input
              id="batch-input"
              type="text"
              value={batch}
              maxLength={40}
              disabled={busy}
              onChange={(e) => setBatch(e.target.value)}
              placeholder="e.g. Rack-A / B-214"
              className="input-field mt-1.5"
            />
          </div>

          <button type="button" onClick={handleSubmit} disabled={!file || busy} className="btn-primary !py-2.5">
            {busy ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <ScanSearch size={17} />
                Start Screening
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
