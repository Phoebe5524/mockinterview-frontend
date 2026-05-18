import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { interviewQuestions } from "../constants/questions";

type InterviewerStatus = "Ready" | "Asking" | "Listening" | "Finished";

export function useQuestionFlow(questions = interviewQuestions) {
  const listeningTimerRef = useRef<number | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [interviewerStatus, setInterviewerStatus] =
    useState<InterviewerStatus>("Ready");

  const totalQuestions = questions.length;
  const currentQuestion = useMemo(() => {
    if (!hasStarted || isFinished) {
      return "";
    }

    return questions[currentQuestionIndex] ?? "";
  }, [currentQuestionIndex, hasStarted, isFinished, questions]);

  const isLastQuestion = currentQuestionIndex >= totalQuestions - 1;

  const clearListeningTimer = useCallback(() => {
    if (listeningTimerRef.current !== null) {
      window.clearTimeout(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
  }, []);

  const markAskingThenListening = useCallback(() => {
    clearListeningTimer();
    setInterviewerStatus("Asking");

    listeningTimerRef.current = window.setTimeout(() => {
      setInterviewerStatus("Listening");
      listeningTimerRef.current = null;
    }, 1500);
  }, [clearListeningTimer]);

  const startQuestionFlow = useCallback(() => {
    setCurrentQuestionIndex(0);
    setHasStarted(true);
    setIsFinished(false);
    markAskingThenListening();
  }, [markAskingThenListening]);

  const finishQuestionFlow = useCallback(() => {
    clearListeningTimer();
    setIsFinished(true);
    setInterviewerStatus("Finished");
  }, [clearListeningTimer]);

  const goToNextQuestion = useCallback(() => {
    if (!hasStarted || isFinished) {
      return;
    }

    if (isLastQuestion) {
      finishQuestionFlow();
      return;
    }

    setCurrentQuestionIndex((index) => index + 1);
    markAskingThenListening();
  }, [
    finishQuestionFlow,
    hasStarted,
    isFinished,
    isLastQuestion,
    markAskingThenListening,
  ]);

  useEffect(() => {
    return () => {
      clearListeningTimer();
    };
  }, [clearListeningTimer]);

  return {
    currentQuestion,
    currentQuestionNumber: hasStarted ? currentQuestionIndex + 1 : 0,
    totalQuestions,
    hasStarted,
    isFinished,
    isLastQuestion,
    interviewerStatus,
    startQuestionFlow,
    goToNextQuestion,
    finishQuestionFlow,
  };
}
