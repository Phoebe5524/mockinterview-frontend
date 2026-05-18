import { useCallback, useEffect, useRef, useState } from "react";

function getInitialDurationSeconds() {
  const durationMinutes = Number(import.meta.env.VITE_INTERVIEW_DURATION_MINUTES);

  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    return 60 * 60;
  }

  return Math.round(durationMinutes * 60);
}

export function formatRemainingTime(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function useInterviewTimer() {
  const initialDurationSecondsRef = useRef(getInitialDurationSeconds());
  const intervalRef = useRef<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(
    initialDurationSecondsRef.current,
  );
  const [isRunning, setIsRunning] = useState(false);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    setRemainingSeconds(initialDurationSecondsRef.current);
    setIsRunning(true);

    intervalRef.current = window.setInterval(() => {
      setRemainingSeconds((currentSeconds) => {
        if (currentSeconds <= 1) {
          clearTimer();
          setIsRunning(false);
          return 0;
        }

        return currentSeconds - 1;
      });
    }, 1000);
  }, [clearTimer]);

  const stopTimer = useCallback(() => {
    clearTimer();
    setIsRunning(false);
  }, [clearTimer]);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  return {
    remainingSeconds,
    formattedTime: formatRemainingTime(remainingSeconds),
    isRunning,
    startTimer,
    stopTimer,
  };
}
