import { motion } from "framer-motion";
import type { TargetAndTransition } from "framer-motion";
import type { AvatarStatus } from "./AIInterviewerAvatar";

type RobotAvatarProps = {
  isListening?: boolean;
  isSpeaking?: boolean;
  status: AvatarStatus;
};

const statusText: Record<AvatarStatus, string> = {
  idle: "待机",
  speaking: "提问中",
  listening: "聆听中",
  processing: "处理中",
  finished: "已完成",
  error: "异常",
};

const headAnimation: Record<AvatarStatus, TargetAndTransition> = {
  idle: {
    scale: [1, 1.012, 1],
    y: [0, -2, 0],
    transition: { duration: 5, repeat: Infinity, ease: "easeInOut" },
  },
  speaking: {
    scale: [1, 1.018, 1.006, 1.014, 1],
    rotateX: [0, 1.2, 0],
    y: [0, -2, 0],
    transition: { duration: 1.55, repeat: Infinity, ease: "easeInOut" },
  },
  listening: {
    rotateZ: [0, -1.1, 0.8, 0],
    scale: [1, 1.006, 1],
    y: [0, 1, 0],
    transition: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
  },
  processing: {
    opacity: 0.86,
    scale: 0.995,
    transition: { duration: 0.35 },
  },
  finished: {
    opacity: 0.96,
    scale: 1,
    transition: { duration: 0.45 },
  },
  error: {
    rotateZ: [-0.6, 0.6, -0.6],
    transition: { duration: 0.55, repeat: Infinity, ease: "easeInOut" },
  },
};

function Eye({
  side,
  speaking,
  listening,
}: {
  listening: boolean;
  side: "left" | "right";
  speaking: boolean;
}) {
  return (
    <div className="relative h-12 w-[82px] overflow-hidden rounded-[28px] border border-sky-200/80 bg-white shadow-[inset_0_0_16px_rgba(14,165,233,0.12),0_6px_18px_rgba(15,23,42,0.06)]">
      <motion.div
        animate={
          listening
            ? { x: side === "left" ? [0, 3, 0] : [0, 2, 0] }
            : speaking
              ? { scaleX: [1, 1.06, 0.96, 1.04, 1] }
              : { scaleX: 1, x: 0 }
        }
        className="absolute inset-[8px] rounded-[22px] bg-gradient-to-r from-sky-400 via-cyan-300 to-teal-300 shadow-[0_0_14px_rgba(14,165,233,0.45)]"
        transition={{ duration: speaking ? 0.7 : 2.8, repeat: speaking || listening ? Infinity : 0 }}
      >
        <motion.div
          animate={{ opacity: [0.35, 0.85, 0.35] }}
          className="absolute left-[18%] top-[18%] h-2 w-5 rounded-full bg-white/90 blur-[1px]"
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>
      <motion.div
        animate={{
          opacity: [0, 0, 1, 0],
          scaleY: [0, 0, 1, 0],
        }}
        className="absolute inset-x-0 top-0 h-full origin-top bg-slate-100"
        transition={{
          duration: 4.8,
          repeat: Infinity,
          times: [0, 0.9, 0.94, 1],
        }}
      />
    </div>
  );
}

function Mouth({ speaking }: { speaking: boolean }) {
  return (
    <div className="relative mx-auto mt-7 h-14 w-44 overflow-hidden rounded-[28px] border border-sky-200/80 bg-white shadow-[inset_0_0_18px_rgba(14,165,233,0.1),0_8px_20px_rgba(15,23,42,0.05)]">
      <div className="absolute inset-x-5 top-1/2 h-px bg-sky-200/50" />
      <div className="absolute inset-y-3 left-1/2 w-px bg-sky-100/70" />
      <motion.div
        animate={
          speaking
            ? {
                height: ["18%", "58%", "28%", "68%", "22%"],
                opacity: [0.58, 1, 0.72, 1, 0.58],
                y: ["42%", "18%", "36%", "14%", "42%"],
              }
            : { height: "18%", opacity: 0.45, y: "42%" }
        }
        className="absolute left-1/2 w-[70%] -translate-x-1/2 rounded-full bg-gradient-to-b from-sky-100 via-sky-300 to-teal-300 shadow-[0_0_18px_rgba(14,165,233,0.35)]"
        transition={{
          duration: 0.48,
          repeat: speaking ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <motion.div
        animate={
          speaking
            ? { opacity: [0.08, 0.26, 0.12], scaleX: [0.9, 1.08, 0.96] }
            : { opacity: 0.08, scaleX: 1 }
        }
        className="absolute inset-0 rounded-[28px] bg-sky-200 blur-xl"
        transition={{ duration: 0.6, repeat: speaking ? Infinity : 0 }}
      />
    </div>
  );
}

export default function RealisticHumanAvatar({
  isListening,
  isSpeaking,
  status,
}: RobotAvatarProps) {
  const speaking = isSpeaking ?? status === "speaking";
  const listening = isListening ?? status === "listening";
  const processing = status === "processing";

  return (
    <div className="relative w-full max-w-[460px] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
      <div className="relative aspect-[4/5] overflow-hidden bg-[radial-gradient(circle_at_50%_18%,rgba(125,211,252,0.32),transparent_35%),linear-gradient(180deg,#ffffff_0%,#f3f7fb_56%,#e8eef6_100%)] px-8 py-10">
        <motion.div
          animate={headAnimation[status]}
          className="relative mx-auto flex h-full max-w-[320px] flex-col items-center justify-center"
          style={{ transformPerspective: 900 }}
        >
          <div className="relative w-full rounded-[42px] border border-white bg-gradient-to-b from-white via-slate-50 to-slate-100 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_22px_50px_rgba(15,23,42,0.12)]">
            <div className="absolute -inset-1 rounded-[46px] border border-sky-100/80" />
            <div className="absolute left-1/2 top-3 h-1.5 w-20 -translate-x-1/2 rounded-full bg-sky-300/55 shadow-[0_0_14px_rgba(14,165,233,0.32)]" />
            <div className="mt-8 flex justify-center gap-6">
              <Eye listening={listening} side="left" speaking={speaking} />
              <Eye listening={listening} side="right" speaking={speaking} />
            </div>
            <Mouth speaking={speaking} />
            <div className="mx-auto mt-8 grid w-40 grid-cols-8 gap-1.5">
              {Array.from({ length: 24 }).map((_, index) => (
                <motion.span
                  // eslint-disable-next-line react/no-array-index-key
                  key={index}
                  animate={
                    speaking
                      ? { opacity: [0.25, 0.85, 0.35] }
                      : { opacity: 0.28 }
                  }
                  className="h-1.5 rounded-full bg-sky-300/70"
                  transition={{
                    delay: (index % 8) * 0.04,
                    duration: 0.7,
                    repeat: speaking ? Infinity : 0,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="mt-5 h-20 w-44 rounded-t-[54px] border border-gray-200 bg-gradient-to-b from-white to-slate-100 shadow-[0_18px_44px_rgba(15,23,42,0.08)]" />
        </motion.div>

        {processing ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/65 backdrop-blur-[2px]">
            <motion.div
              animate={{ rotate: 360 }}
              className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-sky-400"
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
          </div>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white/80 via-white/35 to-transparent" />
      </div>

      <div className="absolute left-3 top-3 rounded-full border border-gray-200 bg-white/80 px-3 py-1 text-xs font-semibold text-gray-700 shadow-sm backdrop-blur">
        {statusText[status]}
      </div>
    </div>
  );
}
