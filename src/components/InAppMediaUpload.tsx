import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  File as FileIcon,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Upload,
  X
} from 'lucide-react';
import { useBackStep } from '../utils/backNavigation';

interface GalleryTrayItem {
  id: string;
  file: File;
  previewUrl: string | null;
  addedAt: number;
}

// Session-scoped in-app tray so recently picked items stay browsable inside the bottom sheet
let sessionGalleryTray: GalleryTrayItem[] = [];

function isImageMimeOrName(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif|bmp|svg|heic|heif|avif)$/i.test(file.name);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface InAppMediaUploadButtonProps {
  onFileSelected: (file: File) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  title?: string;
  /** Default false -> accepts ANY file format (*\/*). Set true only if explicitly image-only. */
  imagesOnly?: boolean;
  /** Optional subtitle inside the sheet */
  helperText?: string;
  ariaLabel?: string;
}

type SheetMode = 'choose' | 'camera' | 'gallery';

export const InAppMediaUploadButton: React.FC<InAppMediaUploadButtonProps> = ({
  onFileSelected,
  disabled = false,
  className = '',
  children,
  title = 'Upload Photo or File',
  imagesOnly = false,
  helperText = 'All formats supported (JPG, PNG, PDF, DOC, etc.)',
  ariaLabel
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<SheetMode>('choose');
  const [isVisible, setIsVisible] = useState(false);

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);

  // Gallery / Files in-app bottom sheet state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [trayItems, setTrayItems] = useState<GalleryTrayItem[]>(sessionGalleryTray);
  const [selectedTrayId, setSelectedTrayId] = useState<string | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeSheet = useCallback(() => {
    stopCameraStream();
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
    }
    setCapturedBlob(null);
    setCapturedPreview(null);
    setCameraError(null);
    setIsVisible(false);
    window.setTimeout(() => {
      setIsOpen(false);
      setMode('choose');
    }, 180);
  }, [stopCameraStream, capturedPreview]);

  useBackStep(isOpen, closeSheet);

  useEffect(() => {
    return () => {
      stopCameraStream();
      if (capturedPreview) {
        URL.revokeObjectURL(capturedPreview);
      }
    };
  }, [stopCameraStream, capturedPreview]);

  const startCamera = useCallback(
    async (nextFacing: 'environment' | 'user') => {
      stopCameraStream();
      setCameraError(null);
      setIsStartingCamera(true);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Live camera is not supported in this browser.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: nextFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err: any) {
        setCameraError(
          err?.name === 'NotAllowedError'
            ? 'Camera permission denied. Please allow camera access or pick a file from Gallery.'
            : 'Unable to open live camera on this device. You can still select a file from Gallery.'
        );
      } finally {
        setIsStartingCamera(false);
      }
    },
    [stopCameraStream]
  );

  const openSheet = () => {
    if (disabled) return;
    setTrayItems([...sessionGalleryTray]);
    setSelectedTrayId(sessionGalleryTray[0]?.id || null);
    setMode('choose');
    setIsOpen(true);
    requestAnimationFrame(() => setIsVisible(true));
  };

  const handleOpenCamera = () => {
    setCapturedBlob(null);
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
      setCapturedPreview(null);
    }
    setMode('camera');
    void startCamera(facingMode);
  };

  const handleSwitchCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    void startCamera(next);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        if (capturedPreview) URL.revokeObjectURL(capturedPreview);
        const url = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setCapturedPreview(url);
        stopCameraStream();
      },
      'image/jpeg',
      0.88
    );
  };

  const handleRetake = () => {
    if (capturedPreview) URL.revokeObjectURL(capturedPreview);
    setCapturedBlob(null);
    setCapturedPreview(null);
    void startCamera(facingMode);
  };

  const handleUseCapturedPhoto = async () => {
    if (!capturedBlob) return;
    const fileName = `capture_${Date.now()}.jpg`;
    const file = new File([capturedBlob], fileName, { type: 'image/jpeg' });
    // Store in session tray too, never saved to phone gallery
    const previewUrl = URL.createObjectURL(file);
    const entry: GalleryTrayItem = {
      id: `cam_${Date.now()}`,
      file,
      previewUrl,
      addedAt: Date.now()
    };
    sessionGalleryTray = [entry, ...sessionGalleryTray].slice(0, 18);
    closeSheet();
    await onFileSelected(file);
  };

  const handleOpenGallery = () => {
    stopCameraStream();
    setTrayItems([...sessionGalleryTray]);
    setSelectedTrayId(sessionGalleryTray[0]?.id || null);
    setMode('gallery');
  };

  const handleDeviceFilesPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const newEntries: GalleryTrayItem[] = picked.map((file, idx) => ({
      id: `file_${Date.now()}_${idx}`,
      file,
      previewUrl: isImageMimeOrName(file) ? URL.createObjectURL(file) : null,
      addedAt: Date.now()
    }));

    sessionGalleryTray = [...newEntries, ...sessionGalleryTray].slice(0, 24);
    setTrayItems([...sessionGalleryTray]);
    setSelectedTrayId(newEntries[0].id);

    // If user picked a single file inside the sheet, let them preview or tap Add; highlight it clearly
  };

  const handleAddSelectedTrayItem = async () => {
    const match = trayItems.find((item) => item.id === selectedTrayId);
    if (!match) return;
    closeSheet();
    await onFileSelected(match.file);
  };

  const selectedTrayItem = trayItems.find((item) => item.id === selectedTrayId) || null;

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={openSheet}
        aria-label={ariaLabel}
        className={className}
      >
        {children}
      </button>

      {isOpen && (
        <div
          className={`fixed inset-0 z-[90] flex items-end justify-center transition-opacity duration-200 ${
            isVisible ? 'opacity-100' : 'opacity-0'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={closeSheet}
          />

          {/* Sliding Bottom Sheet */}
          <div
            className={`relative z-10 w-full max-w-lg bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 overflow-hidden transition-transform duration-250 ease-out max-h-[90vh] flex flex-col ${
              isVisible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            {/* Drag handle + Header */}
            <div className="pt-2.5 pb-3 px-5 border-b border-slate-100 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                    {mode === 'choose' && title}
                    {mode === 'camera' && 'In-App Camera'}
                    {mode === 'gallery' && 'Gallery & Files'}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {mode === 'choose' && helperText}
                    {mode === 'camera' && 'Photo attaches directly in app (not saved to phone gallery)'}
                    {mode === 'gallery' && 'Select from your recent photos/files or browse device'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeSheet}
                  aria-label="Close upload sheet"
                  className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto flex-1">
              {/* MODE 1: Choose Camera vs Gallery */}
              {mode === 'choose' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleOpenCamera}
                      className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-2xl border-2 border-slate-200 hover:border-slate-900 bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer group"
                    >
                      <span className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                        <Camera className="w-6 h-6" />
                      </span>
                      <div className="text-center">
                        <span className="block text-sm font-extrabold text-slate-900">Camera</span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">
                          Capture inside app
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenGallery}
                      className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-2xl border-2 border-slate-200 hover:border-blue-600 bg-blue-50/40 hover:bg-blue-50 transition-all cursor-pointer group"
                    >
                      <span className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                        <ImageIcon className="w-6 h-6" />
                      </span>
                      <div className="text-center">
                        <span className="block text-sm font-extrabold text-slate-900">
                          Photos / Files
                        </span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">
                          Any format accepted
                        </span>
                      </div>
                    </button>
                  </div>

                  {sessionGalleryTray.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Recent in This Session
                        </span>
                        <button
                          type="button"
                          onClick={handleOpenGallery}
                          className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          View All
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {sessionGalleryTray.slice(0, 4).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={async () => {
                              closeSheet();
                              await onFileSelected(item.file);
                            }}
                            className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:ring-2 hover:ring-blue-600 cursor-pointer flex items-center justify-center"
                          >
                            {item.previewUrl ? (
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="p-1.5 text-center">
                                <FileIcon className="w-5 h-5 text-slate-500 mx-auto" />
                                <span className="block text-[9px] font-bold text-slate-600 truncate max-w-[60px] mt-0.5">
                                  {item.file.name}
                                </span>
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2: Live In-App Camera */}
              {mode === 'camera' && (
                <div className="space-y-4">
                  <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] flex items-center justify-center border border-slate-800">
                    {capturedPreview ? (
                      <img
                        src={capturedPreview}
                        alt="Captured preview"
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : cameraError ? (
                      <div className="p-6 text-center space-y-3">
                        <Camera className="w-10 h-10 text-slate-400 mx-auto" />
                        <p className="text-xs font-medium text-slate-200 leading-relaxed">
                          {cameraError}
                        </p>
                        <button
                          type="button"
                          onClick={handleOpenGallery}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          Open Photos / Files
                        </button>
                      </div>
                    ) : (
                      <>
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          autoPlay
                          className={`w-full h-full object-cover ${
                            facingMode === 'user' ? 'scale-x-[-1]' : ''
                          }`}
                        />
                        {isStartingCamera && (
                          <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                            <span className="text-xs font-bold text-white">Starting camera...</span>
                          </div>
                        )}
                      </>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                  </div>

                  {/* Camera Controls */}
                  {capturedPreview ? (
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleRetake}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Retake
                      </button>
                      <button
                        type="button"
                        onClick={handleUseCapturedPhoto}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Add Photo
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          stopCameraStream();
                          setMode('choose');
                        }}
                        className="px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Back
                      </button>

                      <button
                        type="button"
                        disabled={isStartingCamera || Boolean(cameraError)}
                        onClick={handleCapturePhoto}
                        aria-label="Capture photo"
                        className="w-16 h-16 rounded-full bg-slate-900 border-4 border-slate-200 hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shadow-lg disabled:opacity-40 cursor-pointer"
                      >
                        <span className="w-11 h-11 rounded-full bg-white" />
                      </button>

                      <button
                        type="button"
                        onClick={handleSwitchCamera}
                        aria-label="Switch camera"
                        className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Flip
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MODE 3: In-App Gallery & All-Format File Tray */}
              {mode === 'gallery' && (
                <div className="space-y-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={imagesOnly ? 'image/*' : undefined}
                    multiple
                    onChange={handleDeviceFilesPicked}
                    className="sr-only"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      Browse Device Photos / Files
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCamera}
                      className="inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Camera
                    </button>
                  </div>

                  {trayItems.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-10 px-4 text-center space-y-2">
                      <ImageIcon className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">
                        Tap &ldquo;Browse Device Photos / Files&rdquo; to add items here
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Every file format is accepted — images, PDFs, documents &amp; more.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-0.5">
                        {trayItems.map((item) => {
                          const isSelected = item.id === selectedTrayId;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedTrayId(item.id)}
                              className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex items-center justify-center bg-slate-100 ${
                                isSelected
                                  ? 'border-blue-600 ring-2 ring-blue-200'
                                  : 'border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              {item.previewUrl ? (
                                <img
                                  src={item.previewUrl}
                                  alt={item.file.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="p-2 text-center">
                                  <FileIcon className="w-7 h-7 text-slate-500 mx-auto" />
                                  <span className="block text-[10px] font-bold text-slate-700 truncate max-w-[90px] mt-1">
                                    {item.file.name}
                                  </span>
                                  <span className="block text-[9px] text-slate-400">
                                    {formatBytes(item.file.size)}
                                  </span>
                                </div>
                              )}
                              {isSelected && (
                                <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {selectedTrayItem && (
                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                          <div className="min-w-0">
                            <span className="block text-xs font-bold text-slate-900 truncate">
                              {selectedTrayItem.file.name}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {formatBytes(selectedTrayItem.file.size)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleAddSelectedTrayItem}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm shrink-0 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            Add
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
