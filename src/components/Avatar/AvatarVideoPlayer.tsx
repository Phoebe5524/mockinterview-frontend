import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { generateAvatarVideo } from "../../services/avatarApi";

export type AvatarVideoPlayerStatus =
  | "idle"
  | "generating"
  | "playing"
  | "error"
  | "fallback";

type AvatarVideoPlayerProps = {
  currentQuestion?: string;
  fallback: ReactNode;
  onFallback?: (errorMessage: string) => void;
  onGenerateStart?: () => void;
  onPlaybackEnd?: () => void;
  onPlaybackStart?: () => void;
  scriptText: string;
};

const statusText: Record<AvatarVideoPlayerStatus, string> = {
  idle: "待机",
  generating: "正在生成虚拟人视频",
  playing: "虚拟人正在提问",
  error: "虚拟人视频生成失败",
  fallback: "已切换到备用头像",
};

function buildAvatarScript(scriptText: string, currentQuestion = "") {
  const trimmedScript = scriptText.trim();
  const trimmedQuestion = currentQuestion.trim();

  if (!trimmedQuestion || trimmedScript.includes(trimmedQuestion)) {
    return trimmedScript;
  }

  return [trimmedScript, trimmedQuestion].filter(Boolean).join("\n\n");
}

export default function AvatarVideoPlayer({
  currentQuestion,
  fallback,
  onFallback,
  onGenerateStart,
  onPlaybackEnd,
  onPlaybackStart,
  scriptText,
}: AvatarVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const requestIdRef = useRef(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [playerStatus, setPlayerStatus] =
    useState<AvatarVideoPlayerStatus>("idle");
  const [videoUrl, setVideoUrl] = useState("");
  const avatarScript = useMemo(
    () => buildAvatarScript(scriptText, currentQuestion),
    [currentQuestion, scriptText],
  );

  useEffect(() => {
    if (!avatarScript) {
      setVideoUrl("");
      setErrorMessage("");
      setPlayerStatus("idle");
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setVideoUrl("");
    setErrorMessage("");
    setPlayerStatus("generating");
    onGenerateStart?.();

    void generateAvatarVideo(avatarScript)
      .then((nextVideoUrl) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setVideoUrl(nextVideoUrl);
        setPlayerStatus("idle");
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        const nextErrorMessage =
          error instanceof Error
            ? error.message
            : "虚拟人视频生成失败，已切换到备用方案。";

        setErrorMessage(nextErrorMessage);
        setPlayerStatus("fallback");
        onFallback?.(nextErrorMessage);
      });

    return () => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, [avatarScript, onFallback, onGenerateStart]);

  useEffect(() => {
    if (!videoUrl || !videoRef.current) {
      return;
    }

    const videoElement = videoRef.current;
    const playPromise = videoElement.play();

    if (playPromise) {
      void playPromise.catch((error: unknown) => {
        const nextErrorMessage =
          error instanceof Error
            ? error.message
            : "浏览器阻止了虚拟人视频自动播放。";

        setErrorMessage(nextErrorMessage);
        setPlayerStatus("fallback");
        onFallback?.(nextErrorMessage);
      });
    }
  }, [onFallback, videoUrl]);

  if (playerStatus === "fallback") {
    return (
      <div>
        {fallback}
        {errorMessage ? (
          <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
            虚拟人视频暂不可用，已自动切换到语音和静态头像。原因：
            <span className="break-words [overflow-wrap:anywhere]">
              {errorMessage}
            </span>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700 bg-slate-950 text-slate-100 shadow-sm">
      <div className="grid gap-5 p-5 lg:grid-cols-[minmax(280px,42%)_minmax(0,1fr)]">
        <div className="flex flex-col items-center">
          <div className="relative w-full max-w-[460px] overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-[0_18px_60px_rgba(2,6,23,0.45)]">
            <div className="relative aspect-[4/5] overflow-hidden bg-slate-950">
              {videoUrl ? (
                <video
                  ref={videoRef}
                  className="h-full w-full object-cover object-center"
                  onEnded={() => {
                    setPlayerStatus("idle");
                    onPlaybackEnd?.();
                  }}
                  onError={() => {
                    const nextErrorMessage = "虚拟人视频加载失败。";
                    setErrorMessage(nextErrorMessage);
                    setPlayerStatus("fallback");
                    onFallback?.(nextErrorMessage);
                  }}
                  onPlay={() => {
                    setPlayerStatus("playing");
                    onPlaybackStart?.();
                  }}
                  playsInline
                  src={videoUrl}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-500 border-t-cyan-200" />
                  <p className="mt-4 text-sm text-slate-300">
                    正在生成 AI 面试官视频...
                  </p>
                </div>
              )}

              {playerStatus === "generating" ? (
                <div className="absolute inset-0 bg-slate-950/20" />
              ) : null}

              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
            </div>
            <div className="absolute left-3 top-3 rounded-full border border-white/15 bg-slate-950/70 px-3 py-1 text-xs font-semibold text-slate-100 backdrop-blur">
              {statusText[playerStatus]}
            </div>
            <div className="absolute bottom-3 left-3 right-3 rounded-md border border-white/10 bg-slate-950/72 px-3 py-2 text-xs text-slate-200 backdrop-blur">
              Talking-head AI 面试官
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-normal text-cyan-200">
                AI 虚拟面试官
              </p>
              <h2 className="mt-1 text-lg font-semibold text-white">
                视频面试官
              </h2>
            </div>
            <div className="h-2.5 w-2.5 rounded-full bg-teal-300 shadow-[0_0_14px_rgba(94,234,212,0.95)]" />
          </div>

          <div className="mt-4 rounded-md border border-slate-700 bg-slate-900/80 p-4">
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200 [overflow-wrap:anywhere]">
              {scriptText}
            </p>
          </div>

          {currentQuestion ? (
            <div className="mt-3 rounded-md border border-cyan-400/25 bg-cyan-950/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-normal text-cyan-200">
                当前问题
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words text-base leading-7 text-white [overflow-wrap:anywhere]">
                {currentQuestion}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
