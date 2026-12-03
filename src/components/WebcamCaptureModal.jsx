import React, { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { Button } from './ui/DesignSystem';

export function WebcamCaptureButton({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {
        setError('Camera unavailable. Please upload an image file instead.');
      });

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  function takeSnapshot() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 360;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    onChange(canvas.toDataURL('image/jpeg', 0.75));
    setOpen(false);
  }

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setError('');
            setOpen(true);
          }}
        >
          <Camera className="w-4 h-4 text-[var(--bg-teal)]" />
          <span>{label}</span>
        </Button>

        <label
          style={{ borderRadius: 'var(--radius-btn)' }}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] text-[15px] font-medium cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Upload</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>

        {value && (
          <img
            src={value}
            alt="Captured"
            style={{ borderRadius: 'var(--radius-btn)' }}
            className="w-12 h-12 object-cover border border-[var(--border-strong)]"
          />
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div
            style={{ borderRadius: 'var(--radius-card)' }}
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] max-w-md w-full p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm text-[var(--text-primary)]">{label}</h4>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {error ? (
              <p className="text-sm text-[var(--semantic-red)] bg-[var(--semantic-red-soft)] p-3 rounded-lg">
                {error}
              </p>
            ) : (
              <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg bg-black" />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              {!error && (
                <Button variant="primary" onClick={takeSnapshot}>
                  Capture photo
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
