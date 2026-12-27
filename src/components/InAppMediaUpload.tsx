import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, FolderOpen, Image as ImageIcon, X } from 'lucide-react';
import { useBackStep } from '../utils/backNavigation';

export interface InAppMediaUploadButtonProps {
  onFileSelected: (file: File) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  title?: string;
  /** Default false -> accepts ANY file format. Set true only when strictly image-only (e.g. avatar). */
  imagesOnly?: boolean;
  /** Optional subtitle inside the bottom sheet */
  helperText?: string;
  /** When true, strictly accepts only JPEG, PNG, and WebP photos across Camera, Photos, and Files */
  strictImageTypes?: boolean;
  ariaLabel?: string;
}

export const InAppMediaUploadButton: React.FC<InAppMediaUploadButtonProps> = ({
  onFileSelected,
  disabled = false,
  className = '',
  children,
  title = 'Upload Photo or File',
  imagesOnly = false,
  strictImageTypes = false,
  helperText,
  ariaLabel
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Three real native OS picker inputs — triggered synchronously inside click handlers
  // so Android Chrome, Samsung Internet, and iOS Safari allow the native picker reliably.
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);

  const closeSheet = useCallback(() => {
    setIsVisible(false);
    window.setTimeout(() => {
      setIsOpen(false);
    }, 180);
  }, []);

  useBackStep(isOpen, closeSheet);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSheet();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeSheet]);

  const openSheet = () => {
    if (disabled) return;
    setIsOpen(true);
    requestAnimationFrame(() => setIsVisible(true));
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset so selecting the same file again still fires onChange
    e.target.value = '';
    if (!file) return;
    closeSheet();
    await onFileSelected(file);
  };

  const triggerNativeInput = (ref: React.RefObject<HTMLInputElement | null>) => {
    const input = ref.current;
    if (!input) return;
    // Trigger synchronously during the user tap gesture for strict mobile browser support
    input.click();
  };

  const subtitle =
    helperText ||
    (strictImageTypes
      ? 'Choose Camera, Photos, or Files (JPEG, PNG, WebP only).'
      : imagesOnly
      ? 'Take a photo or choose an image from your device.'
      : 'Choose Camera, Photos / Videos, or Files from your device.');

  const sheetPortal =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            {/* Backdrop */}
            <div
              onClick={closeSheet}
              className={`absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-200 ${
                isVisible ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Bottom Sheet */}
            <div
              className={`relative z-10 w-full max-w-lg bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] transition-transform duration-200 ease-out ${
                isVisible ? 'translate-y-0' : 'translate-y-full'
              }`}
            >
              {/* Drag Handle */}
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />

              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                    {title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeSheet}
                  aria-label="Close upload options"
                  className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Native Picker Options */}
              <div
                className={`grid gap-3 ${
                  imagesOnly ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                <button
                  type="button"
                  onClick={() => triggerNativeInput(cameraInputRef)}
                  className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 active:scale-[0.98] transition-all cursor-pointer text-center"
                >
                  <span className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
                    <Camera className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-900 leading-tight">
                    Camera
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerNativeInput(mediaInputRef)}
                  className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 active:scale-[0.98] transition-all cursor-pointer text-center"
                >
                  <span className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                    <ImageIcon className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-900 leading-tight">
                    {imagesOnly || strictImageTypes ? 'Photos' : 'Photos / Videos'}
                  </span>
                </button>

                {!imagesOnly && (
                  <button
                    type="button"
                    onClick={() => triggerNativeInput(filesInputRef)}
                    className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 active:scale-[0.98] transition-all cursor-pointer text-center"
                  >
                    <span className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                      <FolderOpen className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-bold text-slate-900 leading-tight">
                      Files
                    </span>
                  </button>
                )}
              </div>

              {!imagesOnly && (
                <p className="text-[11px] text-center text-slate-400 font-medium mt-3.5">
                  {strictImageTypes
                    ? 'Only JPEG, PNG, and WebP images are accepted.'
                    : 'All formats accepted — JPG, PNG, PDF, DOC, videos & more.'}
                </p>
              )}

              <button
                type="button"
                onClick={closeSheet}
                className="mt-4 w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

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

      {/* Hidden real native OS file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept={strictImageTypes ? 'image/jpeg,image/png,image/webp' : 'image/*'}
        capture="environment"
        onChange={handleFilePicked}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />
      <input
        ref={mediaInputRef}
        type="file"
        accept={
          strictImageTypes
            ? 'image/jpeg,image/png,image/webp'
            : imagesOnly
            ? 'image/*'
            : 'image/*,video/*'
        }
        onChange={handleFilePicked}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />
      {!imagesOnly && (
        <input
          ref={filesInputRef}
          type="file"
          accept={strictImageTypes ? 'image/jpeg,image/png,image/webp' : undefined}
          onChange={handleFilePicked}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
        />
      )}

      {sheetPortal}
    </>
  );
};
