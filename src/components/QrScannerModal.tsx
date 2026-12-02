import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, ImagePlus, QrCode, RefreshCw, X } from 'lucide-react';
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { extractCategoryFromQr } from '../types/order';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (category: string, rawText: string) => void;
}

interface CameraOption {
  id: string;
  label: string;
}

export function QrScannerModal({
  isOpen,
  onClose,
  onDetected,
}: QrScannerModalProps) {
  const regionId = useId().replace(/:/g, '_');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  // Load camera list when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    Html5Qrcode.getCameras()
      .then((devices) => {
        if (!active || devices.length === 0) return;
        const mapped = devices.map((d, idx) => ({
          id: d.id,
          label: d.label || `Camera ${idx + 1}`,
        }));
        setCameras(mapped);

        // Prefer rear/back/environment camera on mobile
        const rear = mapped.find((c) =>
          /back|rear|environment|sau/i.test(c.label)
        );
        setSelectedCameraId((prev) => prev || rear?.id || mapped[0].id);
      })
      .catch(() => {
        // Fallback to facingMode: environment
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Start/stop scanner with strict async cleanup (safe in React StrictMode)
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    let startPromise: Promise<null> | null = null;
    setCameraError(null);
    setParseError(null);
    setIsStarting(true);

    const stopAndClear = async (instance: Html5Qrcode | null) => {
      if (!instance) return;
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
      } catch {
        // ignore stop errors
      }
      try {
        instance.clear();
      } catch {
        // ignore clear errors
      }
    };

    const init = async () => {
      // Wait a tick for DOM container to be ready
      await new Promise((r) => setTimeout(r, 80));
      if (!isMounted) return;

      const scanner = new Html5Qrcode(regionId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
        verbose: false,
      });
      scannerRef.current = scanner;

      const cameraConfig: string | MediaTrackConstraints = selectedCameraId
        ? selectedCameraId
        : { facingMode: 'environment' };

      const handleSuccess = (decodedText: string) => {
        if (!isMounted) return;
        const category = extractCategoryFromQr(decodedText);
        if (!category) {
          setParseError(
            `Đã đọc được mã: "${decodedText}" — nhưng chưa đúng định dạng a^^b^^c^^d^^...`
          );
          return;
        }
        isMounted = false;
        void stopAndClear(scanner).finally(() => {
          onDetectedRef.current(category, decodedText);
        });
      };

      try {
        startPromise = scanner.start(
          cameraConfig,
          {
            fps: 15,
            // Không giới hạn qrbox để quét toàn khung hình camera
            disableFlip: false,
          },
          handleSuccess,
          () => {
            // ignore frame misses
          }
        );
        await startPromise;
        if (isMounted) {
          setIsStarting(false);
        } else {
          await stopAndClear(scanner);
        }
      } catch (err) {
        if (isMounted) {
          setIsStarting(false);
          const msg =
            err instanceof Error ? err.message : 'Không thể mở camera';
          setCameraError(
            `Không thể mở camera (${msg}). Bạn có thể dùng "Chụp / Chọn ảnh QR" hoặc dán chuỗi QR bên dưới.`
          );
        }
      }
    };

    void init();

    return () => {
      isMounted = false;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (startPromise) {
        void startPromise.finally(() => stopAndClear(instance));
      } else {
        void stopAndClear(instance);
      }
    };
  }, [isOpen, regionId, selectedCameraId]);

  if (!isOpen) return null;

  const handleImageScan = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setParseError(null);
    try {
      const tempScanner =
        scannerRef.current ||
        new Html5Qrcode(regionId, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });

      const decodedText = await tempScanner.scanFile(file, false);
      const category = extractCategoryFromQr(decodedText);
      if (!category) {
        setParseError(
          `Đã đọc được mã từ ảnh: "${decodedText}" — nhưng không đúng định dạng a^^b^^c^^d^^...`
        );
        return;
      }
      onDetected(category, decodedText);
    } catch {
      setParseError(
        'Không tìm thấy mã QR rõ nét trong ảnh. Hãy thử chụp gần và đủ sáng hơn.'
      );
    }
  };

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
      <div className="flex max-h-[92vh] w-full max-w-md flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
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

        <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
          {cameras.length > 1 && (
            <div className="flex items-center gap-2">
              <RefreshCw className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <select
                value={selectedCameraId}
                onChange={(e) => setSelectedCameraId(e.target.value)}
                aria-label="Chọn camera"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                {cameras.map((cam) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {cameraError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <Camera className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>{cameraError}</p>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
              <div id={regionId} className="min-h-[240px] w-full" />
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs text-white">
                  Đang khởi động camera...
                </div>
              )}
            </div>
          )}

          {parseError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {parseError}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100">
              <ImagePlus className="h-4 w-4" />
              <span>Chụp / Chọn ảnh QR</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleImageScan(e)}
                className="hidden"
              />
            </label>
          </div>

          <form
            onSubmit={handleManualSubmit}
            className="space-y-2 border-t border-slate-100 pt-3"
          >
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
