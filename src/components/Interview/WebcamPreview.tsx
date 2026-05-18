import { useEffect, useRef } from "react";

type WebcamPreviewProps = {
  className?: string;
  mediaStream: MediaStream | null;
  compact?: boolean;
};

export default function WebcamPreview({
  className = "",
  compact = false,
  mediaStream,
}: WebcamPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    videoElement.srcObject = mediaStream;

    return () => {
      videoElement.srcObject = null;
    };
  }, [mediaStream]);

  return (
    <div
      className={`aspect-video w-full overflow-hidden rounded-lg border bg-gray-950 ${
        compact
          ? "border-white/20 shadow-[0_18px_40px_rgba(2,6,23,0.42)]"
          : "border-gray-200"
      } ${className}`}
    >
      {mediaStream ? (
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          autoPlay
          muted
          playsInline
        />
      ) : (
        <div className="flex h-full items-center justify-center px-4 text-center text-sm text-gray-300">
          摄像头预览将在权限通过后显示
        </div>
      )}
    </div>
  );
}
