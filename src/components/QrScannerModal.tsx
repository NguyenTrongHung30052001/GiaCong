import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, X } from 'lucide-react';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { extractCategoryFromQr } from '../types/order';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (category: string, rawText: string) => void;
}

export function QrScannerModal({
  isOpen,
  onClose,
  onDetected,
}: QrScannerModalProps) {
  const regionId = useId().replace(/:/g, '_');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setCameraError(null);
    setParseError(null);
    setManualInput('');

    const startScanner = async () => {
      try {
        const scanner = new Html5Qrcode(regionId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          (decodedText) => {
            if (cancelled) return;
            const category = extractCategoryFromQr(decodedText);
            if (!category) {
              setParseError(
                `Mã QR không đúng định dạng a^^b^^c^^d^^... ("${decodedText}")`
              );
              return;
            }
            cancelled = true;
            void scanner
              .stop()
              .catch(() => {})
              .finally(() => {
                onDetected(category, decodedText);
              });
          },
          () => {
            // ignore frame-level decode misses
          }
        );
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : 'Không thể mở camera';
          setCameraError(
            `Không thể truy cập camera (${msg}). Bạn có thể dán chuỗi QR hoặc dùng máy quét cầm tay bên dưới.`
          );
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      const active = scannerRef.current;
      scannerRef.current = null;
      if (active) {
        try {
          if (active.isScanning) {
            void active.stop().catch(() => {});
          }
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [isOpen, regionId, onDetected]);

  if (!isOpen) return null;

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    setParseError(null);
    const trimmed = manualInput.trim();
    if (!trimmed) return;

    const category = extractCategoryFromQr(trimmed);
    if (!category) {
      setParseError(
        'Chuỗi QR phải có dạng a^^b^^c^^d^^... (ít nhất 4 phần tử cách nhau bởi ^^).'
      );
      return;
    }

    onDetected(category, trimmed);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Quét mã QR lấy phân loại
              </h3>
              <p className="text-[11px] text-slate-500">
                Định dạng: a^^b^^c^^<strong>d</strong>^^e... (lấy phần tử thứ 4)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {cameraError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <Camera className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>{cameraError}</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
              <div id={regionId} className="w-full" />
            </div>
          )}

          {parseError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {parseError}
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-2 border-t border-slate-100 pt-3">
            <label className="block text-xs font-medium text-slate-600">
              Hoặc dán / quét bằng đầu đọc USB vào đây:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="a^^b^^c^^2.5^^e..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Lấy loại
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
