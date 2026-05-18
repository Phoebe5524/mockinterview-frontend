import AIInterviewerAvatar, {
  type AvatarStatus,
} from "../Avatar/AIInterviewerAvatar";
import AvatarVideoPlayer from "../Avatar/AvatarVideoPlayer";
import type { ScriptStatus } from "../../hooks/useInterviewerScript";

type AIInterviewerCardProps = {
  currentPrompt: string;
  currentQuestion: string;
  enableVoicePrompt: boolean;
  hasError: boolean;
  voiceStatusMessage: string;
  status: ScriptStatus;
  useAvatarVideo: boolean;
  onAvatarVideoFallback: (errorMessage: string) => void;
  onAvatarVideoGenerateStart: () => void;
  onAvatarVideoPlaybackEnd: () => void;
  onAvatarVideoPlaybackStart: () => void;
  onTestVoicePrompt: () => void;
  onToggleVoicePrompt: () => void;
};

function getAvatarStatus(status: ScriptStatus, hasError: boolean): AvatarStatus {
  if (hasError) {
    return "error";
  }

  if (status === "Speaking") {
    return "speaking";
  }

  if (status === "Listening") {
    return "listening";
  }

  if (status === "Processing") {
    return "processing";
  }

  if (status === "Finished") {
    return "finished";
  }

  return "idle";
}

export default function AIInterviewerCard({
  currentPrompt,
  currentQuestion,
  enableVoicePrompt,
  hasError,
  voiceStatusMessage,
  status,
  useAvatarVideo,
  onAvatarVideoFallback,
  onAvatarVideoGenerateStart,
  onAvatarVideoPlaybackEnd,
  onAvatarVideoPlaybackStart,
  onTestVoicePrompt,
  onToggleVoicePrompt,
}: AIInterviewerCardProps) {
  const avatarStatus = getAvatarStatus(status, hasError);
  const fallbackAvatar = (
    <AIInterviewerAvatar
      currentQuestion={currentQuestion}
      currentScript={currentPrompt}
      isListening={status === "Listening"}
      isSpeaking={status === "Speaking"}
      scriptText={currentPrompt}
      status={avatarStatus}
    />
  );

  return (
    <section className="rounded-lg border border-gray-200 bg-white/90 p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] backdrop-blur">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-sky-700">AI 虚拟面试官</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTestVoicePrompt}
            className="rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-sky-200 focus:ring-offset-2"
          >
            测试语音
          </button>
          <label className="flex items-center gap-2 text-xs font-medium text-gray-600">
            <input
              type="checkbox"
              checked={enableVoicePrompt}
              onChange={onToggleVoicePrompt}
              className="h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-200"
            />
            语音提示
          </label>
        </div>
      </div>
      {voiceStatusMessage ? (
        <p className="mt-3 rounded-md bg-gray-50 px-3 py-2 text-xs leading-5 text-gray-600">
          语音状态：{voiceStatusMessage}
        </p>
      ) : null}
      <div className="mt-4">
        {useAvatarVideo ? (
          <AvatarVideoPlayer
            currentQuestion={currentQuestion}
            fallback={fallbackAvatar}
            onFallback={onAvatarVideoFallback}
            onGenerateStart={onAvatarVideoGenerateStart}
            onPlaybackEnd={onAvatarVideoPlaybackEnd}
            onPlaybackStart={onAvatarVideoPlaybackStart}
            scriptText={currentPrompt}
          />
        ) : (
          fallbackAvatar
        )}
      </div>
    </section>
  );
}
