import { motion } from "framer-motion";
import RealisticHumanAvatar from "./RealisticHumanAvatar";

export type AvatarStatus =
  | "idle"
  | "speaking"
  | "listening"
  | "processing"
  | "finished"
  | "error";

type AIInterviewerAvatarProps = {
  currentQuestion?: string;
  currentScript?: string;
  isListening?: boolean;
  isSpeaking?: boolean;
  scriptText?: string;
  status: AvatarStatus;
};

export default function AIInterviewerAvatar({
  currentQuestion = "",
  currentScript = "",
  isListening,
  isSpeaking,
  scriptText,
  status,
}: AIInterviewerAvatarProps) {
  const displayedScript = scriptText ?? currentScript;
  const listening = isListening ?? status === "listening";

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white text-gray-900 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
      <div className="grid gap-5 p-5 lg:grid-cols-[minmax(280px,42%)_minmax(0,1fr)]">
        <div className="flex flex-col items-center">
          <RealisticHumanAvatar
            isListening={isListening}
            isSpeaking={isSpeaking}
            status={status}
          />

          {listening ? (
            <motion.div
              animate={{ opacity: [0.55, 1, 0.55] }}
              className="mt-3 text-xs font-medium text-sky-600"
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            >
              正在保持专注聆听
            </motion.div>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-normal text-sky-600">
                AI 虚拟面试官
              </p>
              <h2 className="mt-1 text-lg font-semibold text-gray-950">
                线上模拟面试官
              </h2>
            </div>
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]" />
          </div>

          <div className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-4">
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700 [overflow-wrap:anywhere]">
              {displayedScript}
            </p>
          </div>

          {currentQuestion ? (
            <div className="mt-3 rounded-md border border-sky-200 bg-sky-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-normal text-sky-700">
                当前问题
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words text-base leading-7 text-gray-950 [overflow-wrap:anywhere]">
                {currentQuestion}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
