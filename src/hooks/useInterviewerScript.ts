import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { interviewerScripts } from "../constants/interviewerScripts";
import { isSpeechSynthesisSupported, speakWithEvents } from "../utils/speech";

export type ScriptStatus =
  | "Ready"
  | "Speaking"
  | "Listening"
  | "Processing"
  | "Finished";

type ScriptPhase =
  | "welcome"
  | "permissionReady"
  | "startInterview"
  | "question"
  | "transition"
  | "ending"
  | "processing"
  | "finished";

type UseInterviewerScriptParams = {
  permissionStatus: "idle" | "requesting" | "granted" | "error";
  currentQuestion: string;
  isLastQuestion: boolean;
  isProcessing: boolean;
  isFinished: boolean;
  enableVoicePrompt?: boolean;
};

const START_DELAY_MS = 1800;
const TRANSITION_DELAY_MS = 1400;

const phaseScriptMap = {
  welcome: interviewerScripts.welcome,
  permissionReady: interviewerScripts.permissionReady,
  startInterview: interviewerScripts.startInterview,
  transition: interviewerScripts.nextQuestionTransition,
  ending: interviewerScripts.endingMessage,
} as const;

export function useInterviewerScript({
  permissionStatus,
  currentQuestion,
  isLastQuestion,
  isProcessing,
  isFinished,
  enableVoicePrompt = true,
}: UseInterviewerScriptParams) {
  const timerRef = useRef<number | null>(null);
  const speechIdRef = useRef(0);
  const [phase, setPhase] = useState<ScriptPhase>("welcome");
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);

  const clearScriptTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startInterviewScript = useCallback(
    (onReadyForQuestion: () => void) => {
      clearScriptTimer();
      setPhase("startInterview");
      timerRef.current = window.setTimeout(() => {
        setPhase("question");
        onReadyForQuestion();
      }, START_DELAY_MS);
    },
    [clearScriptTimer],
  );

  const showNextQuestionTransition = useCallback(
    (onReadyForNextQuestion: () => void, nextIsLastQuestion: boolean) => {
      clearScriptTimer();
      setPhase("transition");
      timerRef.current = window.setTimeout(() => {
        setPhase("question");
        onReadyForNextQuestion();
      }, nextIsLastQuestion ? TRANSITION_DELAY_MS + 600 : TRANSITION_DELAY_MS);
    },
    [clearScriptTimer],
  );

  const showEndingMessage = useCallback(() => {
    clearScriptTimer();
    setPhase("ending");
  }, [clearScriptTimer]);

  useEffect(() => {
    if (isFinished) {
      setPhase("finished");
      return;
    }

    if (isProcessing) {
      setPhase("processing");
      return;
    }

    if (phase === "welcome" && permissionStatus === "granted") {
      setPhase("permissionReady");
    }
  }, [isFinished, isProcessing, permissionStatus, phase]);

  const scriptLines = useMemo(() => {
    if (phase === "question") {
      return [
        interviewerScripts.askQuestionPrefix,
        isLastQuestion ? interviewerScripts.finalQuestionNotice : "",
        currentQuestion,
        interviewerScripts.listeningPrompt,
      ].filter(Boolean);
    }

    if (phase === "processing") {
      return [interviewerScripts.uploadProcessingMessage];
    }

    if (phase === "finished") {
      return [interviewerScripts.finishedMessage];
    }

    return [phaseScriptMap[phase]];
  }, [currentQuestion, isLastQuestion, phase]);

  const currentPrompt = scriptLines.join("\n\n");
  const status: ScriptStatus =
    isVoiceSpeaking
      ? "Speaking"
      : phase === "question"
      ? "Listening"
      : phase === "processing"
        ? "Processing"
        : phase === "finished"
          ? "Finished"
          : phase === "permissionReady" || phase === "welcome"
            ? "Ready"
            : "Speaking";

  useEffect(() => {
    speechIdRef.current += 1;
    const speechId = speechIdRef.current;

    if (!enableVoicePrompt || !currentPrompt || !isSpeechSynthesisSupported()) {
      setIsVoiceSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const startTimer = window.setTimeout(() => {
      speakWithEvents({
        text: currentPrompt,
        onStart: () => {
          if (speechId === speechIdRef.current) {
            setIsVoiceSpeaking(true);
          }
        },
        onEnd: () => {
          if (speechId === speechIdRef.current) {
            setIsVoiceSpeaking(false);
          }
        },
        onError: () => {
          if (speechId === speechIdRef.current) {
            setIsVoiceSpeaking(false);
          }
        },
      });
    }, 120);

    setIsVoiceSpeaking(true);

    return () => {
      if (speechId === speechIdRef.current) {
        setIsVoiceSpeaking(false);
      }
      window.clearTimeout(startTimer);
      window.speechSynthesis.cancel();
    };
  }, [currentPrompt, enableVoicePrompt]);

  useEffect(() => {
    return () => {
      clearScriptTimer();
      if (isSpeechSynthesisSupported()) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearScriptTimer]);

  return {
    currentPrompt,
    currentQuestion: phase === "question" ? currentQuestion : "",
    enableVoicePrompt,
    phase,
    status,
    setPhase,
    showEndingMessage,
    showNextQuestionTransition,
    startInterviewScript,
  };
}
