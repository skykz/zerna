import { useEffect, useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import { purchaseCode } from "../../qr";

export function Scanner({
  onClose,
}: {
  onClose: (code?: string, error?: string) => void;
}) {
  const preview = useRef<HTMLVideoElement>(null);
  const [hint, setHint] = useState("Разрешите доступ к камере");
  useEffect(() => {
    const video = preview.current!;
    let stream: MediaStream | undefined;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    function stop() {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }
    function close(code?: string, error?: string) {
      if (stopped) return;
      stop();
      onClose(code, error);
    }
    function hide() {
      if (document.hidden) close();
    }
    function leave() {
      close();
    }
    function unavailable() {
      close(
        undefined,
        "Камера недоступна. Закройте другие приложения с камерой или введите код вручную.",
      );
    }

    async function start() {
      try {
        const { default: decode } = await import("jsqr");
        if (stopped) return;
        if (!navigator.mediaDevices?.getUserMedia) {
          close(
            undefined,
            "Камера недоступна. Откройте страницу по HTTPS в браузере или введите код вручную.",
          );
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (stopped) {
          stop();
          return;
        }
        stream
          .getVideoTracks()[0]
          .addEventListener("ended", unavailable, { once: true });
        video.srcObject = stream;
        await video.play();
        if (stopped) return;
        const frame = document.createElement("canvas");
        const context = frame.getContext("2d", { willReadFrequently: true });
        if (!context) {
          unavailable();
          return;
        }
        frame.width = frame.height = 512;
        setHint("Наведите камеру на QR-код бариста");

        function scan() {
          if (stopped || !context) return;
          try {
            const { videoWidth: w, videoHeight: h } = video;
            const size = Math.min(w, h);
            if (size && video.readyState >= 2) {
              context.drawImage(
                video,
                (w - size) / 2,
                (h - size) / 2,
                size,
                size,
                0,
                0,
                512,
                512,
              );
              const qr = decode(
                context.getImageData(0, 0, 512, 512).data,
                512,
                512,
                { inversionAttempts: "dontInvert" },
              );
              if (qr) {
                const digits = purchaseCode(qr.data, location.origin);
                if (digits) {
                  close(digits);
                  return;
                }
                setHint("Нужен QR-код покупки с экрана бариста");
              }
            }
            timer = setTimeout(scan, 180);
          } catch {
            unavailable();
          }
        }
        scan();
      } catch (error) {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          close(
            undefined,
            "Нет доступа к камере. Разрешите его в настройках сайта или введите код вручную.",
          );
        } else unavailable();
      }
    }

    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    void start();
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
      stop();
    };
  }, [onClose]);

  return (
    <>
      <h1 className="mt-5">Сканирование QR</h1>
      <div className="relative isolate mt-5 mx-auto aspect-square max-w-[min(310px,44svh)] overflow-hidden rounded-3xl bg-[#142f25]">
        <ScanLine
          aria-hidden
          className="absolute inset-0 m-auto text-white/50"
          size={50}
        />
        <video
          ref={preview}
          muted
          autoPlay
          playsInline
          aria-label="Камера для QR-кода"
          className="absolute inset-0 size-full object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-[10%] rounded-2xl border-2 border-white/90 shadow-[0_0_0_80px_#10261d55]"
        />
      </div>
      <p role="status" className="sub mt-4">
        {hint}
      </p>
      <button className="secondary w-full mt-5" onClick={() => onClose()}>
        Ввести код вручную
      </button>
    </>
  );
}
