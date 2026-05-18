import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import AIInterviewerCard from "../components/Interview/AIInterviewerCard";
import QuestionPanel from "../components/Interview/QuestionPanel";
import WebcamPreview from "../components/Interview/WebcamPreview";
import { interviewQuestions } from "../constants/questions";
import PageShell from "../components/Layout/PageShell";
import { useInterviewTimer } from "../hooks/useInterviewTimer";
import { useInterviewerScript } from "../hooks/useInterviewerScript";
import { useMediaPermissions } from "../hooks/useMediaPermissions";
import { useMediaRecorder } from "../hooks/useMediaRecorder";
import { useQuestionFlow } from "../hooks/useQuestionFlow";
import {
  analyzeInterviewTranscript,
  createInterviewRecord,
  extractAnalyzeInterviewResult,
  pollInterviewUntil,
  transcribeInterviewAudio,
  type AnalyzeInterviewResult,
  uploadInterviewAudio,
} from "../services/interviewApi";
import { useInterviewStore } from "../stores/interviewStore";
import { speakWithEvents, unlockSpeechSynthesis } from "../utils/speech";

export default function InterviewPage() {
  const candidateName = useInterviewStore((state) => state.candidateName);

  if (!candidateName) {
    return <Navigate to="/" replace />;
  }

  return <InterviewRoom candidateName={candidateName} />;
}

type InterviewRoomProps = {
  candidateName: string;
};

type AnalysisStatus = "idle" | "analyzing" | "success" | "error";
type BackendProcessingStatus =
  | "idle"
  | "uploading"
  | "transcribing"
  | "success"
  | "error";

const analysisStatusText: Record<AnalysisStatus, string> = {
  idle: "未开始",
  analyzing: "分析中",
  success: "已完成",
  error: "分析失败",
};

const backendProcessingStatusText: Record<BackendProcessingStatus, string> = {
  idle: "未开始",
  uploading: "上传中",
  transcribing: "转写中",
  success: "已完成",
  error: "处理失败",
};

function InterviewRoom({ candidateName }: InterviewRoomProps) {
  const questionSource = useInterviewStore((state) => state.questionSource);
  const selectedQuestions = useInterviewStore((state) => state.selectedQuestions);
  const isEndingInterviewRef = useRef(false);
  const interviewIdRef = useRef<number | null>(null);
  const questionHistoryRef = useRef<string[]>([]);
  const { mediaStream, status, errorMessage, requestPermissions, stopMediaTracks } =
    useMediaPermissions();
  const {
    status: recordingStatus,
    errorMessage: recordingErrorMessage,
    audioBlobSize,
    startRecording,
    stopRecording,
    getAudioBlob,
  } = useMediaRecorder();
  const [interviewId, setInterviewId] = useState<number | null>(null);
  const [backendProcessingStatus, setBackendProcessingStatus] =
    useState<BackendProcessingStatus>("idle");
  const [backendProcessingErrorMessage, setBackendProcessingErrorMessage] =
    useState("");
  const [transcriptText, setTranscriptText] = useState("");
  const [analysisStatus, setAnalysisStatus] =
    useState<AnalysisStatus>("idle");
  const [analysisErrorMessage, setAnalysisErrorMessage] = useState("");
  const [analysisResult, setAnalysisResult] =
    useState<AnalyzeInterviewResult | null>(null);
  const [enableVoicePrompt, setEnableVoicePrompt] = useState(true);
  const [useAvatarVideo, setUseAvatarVideo] = useState(false);
  const [avatarVideoFallbackActive, setAvatarVideoFallbackActive] =
    useState(false);
  const [voiceStatusMessage, setVoiceStatusMessage] = useState(
    "已准备。若听不到语音，可点击测试语音。",
  );
  const { remainingSeconds, formattedTime, isRunning, startTimer, stopTimer } =
    useInterviewTimer();
  const activeQuestions = useMemo(() => {
    return selectedQuestions.length > 0 ? selectedQuestions : interviewQuestions;
  }, [selectedQuestions]);
  const {
    currentQuestion,
    currentQuestionNumber,
    totalQuestions,
    hasStarted,
    isFinished,
    isLastQuestion,
    startQuestionFlow,
    goToNextQuestion,
    finishQuestionFlow,
  } = useQuestionFlow(activeQuestions);

  const statusText = {
    idle: "等待申请摄像头和麦克风权限",
    requesting: "正在申请摄像头和麦克风权限...",
    granted: "摄像头和麦克风权限已开启",
    error: "摄像头和麦克风权限未开启",
  }[status];

  const recordingStatusText = {
    idle: "未开始",
    recording: "录音中",
    stopped: "已停止",
    error: "录音异常",
  }[recordingStatus];

  const canStartInterview =
    status === "granted" &&
    recordingStatus !== "recording" &&
    !isRunning &&
    !hasStarted;
  const canEndInterview = recordingStatus === "recording" || isRunning;
  const joinedQuestionText = activeQuestions.join("\n");
  const referenceText =
    joinedQuestionText || "本次前端演示暂未提供参考答案。";
  const isProcessing =
    backendProcessingStatus === "uploading" ||
    backendProcessingStatus === "transcribing" ||
    analysisStatus === "analyzing";
  const script = useInterviewerScript({
    permissionStatus: status,
    currentQuestion,
    isLastQuestion,
    isProcessing,
    isFinished:
      backendProcessingStatus === "success" && analysisStatus === "success",
    enableVoicePrompt:
      enableVoicePrompt && (!useAvatarVideo || avatarVideoFallbackActive),
  });

  const getAnalyzeErrorMessage = useCallback((error: unknown) => {
    return error instanceof Error
      ? error.message
      : "面试分析失败，请稍后重试。";
  }, []);

  const runAnalyze = useCallback(
    async () => {
      if (!interviewIdRef.current) {
        setAnalysisStatus("error");
        setAnalysisErrorMessage("没有可用的 interviewId，请重新开始面试。");
        return;
      }

      setAnalysisStatus("analyzing");
      setAnalysisErrorMessage("");

      try {
        await analyzeInterviewTranscript({
          interviewId: interviewIdRef.current,
        });
        const detail = await pollInterviewUntil(interviewIdRef.current, [
          "analyzed",
          "failed",
        ]);

        if (detail.interview.status === "failed") {
          throw new Error(detail.interview.errorMessage || "分析失败。");
        }

        const result = extractAnalyzeInterviewResult(detail.analysis);

        setAnalysisResult(result);
        setAnalysisStatus("success");
      } catch (error) {
        setAnalysisResult(null);
        setAnalysisStatus("error");
        setAnalysisErrorMessage(getAnalyzeErrorMessage(error));
      }
    },
    [getAnalyzeErrorMessage],
  );

  const processInterviewAudio = useCallback(
    async (audioBlob: Blob | null) => {
      if (!interviewIdRef.current) {
        setBackendProcessingStatus("error");
        setBackendProcessingErrorMessage("没有可用的 interviewId，请重新开始面试。");
        return;
      }

      if (!audioBlob || audioBlob.size === 0) {
        setBackendProcessingStatus("error");
        setBackendProcessingErrorMessage("没有可上传的录音文件，请重新开始面试。");
        return;
      }

      setBackendProcessingStatus("uploading");
      setBackendProcessingErrorMessage("");
      setTranscriptText("");

      try {
        await uploadInterviewAudio(interviewIdRef.current, audioBlob);
        setBackendProcessingStatus("transcribing");

        await transcribeInterviewAudio(interviewIdRef.current);
        const detail = await pollInterviewUntil(interviewIdRef.current, [
          "transcribed",
          "failed",
        ]);

        if (detail.interview.status === "failed") {
          throw new Error(
            detail.interview.errorMessage || "转写失败。",
          );
        }

        const latestTranscript = detail.transcripts[detail.transcripts.length - 1];

        setTranscriptText(latestTranscript?.text || "");
        setBackendProcessingStatus("success");
        await runAnalyze();
      } catch (error) {
        setBackendProcessingStatus("error");
        setBackendProcessingErrorMessage(
          error instanceof Error
            ? error.message
            : "完整音频上传或后端转写失败，请稍后重试。",
        );
      }
    },
    [runAnalyze],
  );

  const handleStartInterview = useCallback(async () => {
    if (!mediaStream) {
      return;
    }

    if (enableVoicePrompt) {
      unlockSpeechSynthesis();
    }

    interviewIdRef.current = null;
    setInterviewId(null);
    setAnalysisStatus("idle");
    setAnalysisErrorMessage("");
    setAnalysisResult(null);
    setBackendProcessingStatus("idle");
    setBackendProcessingErrorMessage("");
    setTranscriptText("");
    setUseAvatarVideo(false);
    setAvatarVideoFallbackActive(false);
    setVoiceStatusMessage("正在使用 2D 机器人面试官。");

    try {
      const interview = await createInterviewRecord({
        candidateName,
        questionText: joinedQuestionText,
        referenceText,
      });

      interviewIdRef.current = interview.interviewId;
      setInterviewId(interview.interviewId);
    } catch (error) {
      setAnalysisStatus("error");
      setAnalysisErrorMessage(
        error instanceof Error
          ? error.message
          : "创建 interview record 失败，请确认后端服务可用。",
      );
      return;
    }

    const didStartRecording = startRecording(mediaStream);

    if (didStartRecording) {
      isEndingInterviewRef.current = false;
      questionHistoryRef.current = [];
      startTimer();
      script.startInterviewScript(startQuestionFlow);
    }
  }, [
    candidateName,
    enableVoicePrompt,
    joinedQuestionText,
    mediaStream,
    referenceText,
    script,
    startQuestionFlow,
    startRecording,
    startTimer,
  ]);

  const handleEndInterview = useCallback(async () => {
    if (isEndingInterviewRef.current) {
      return;
    }

    isEndingInterviewRef.current = true;
    script.showEndingMessage();
    finishQuestionFlow();
    stopTimer();
    const audioBlob = await stopRecording();
    stopMediaTracks();
    await processInterviewAudio(audioBlob);
  }, [
    finishQuestionFlow,
    processInterviewAudio,
    stopMediaTracks,
    stopRecording,
    stopTimer,
  ]);

  const handleRetryAnalyze = useCallback(() => {
    void runAnalyze();
  }, [runAnalyze]);

  const handleRetryProcessing = useCallback(() => {
    void processInterviewAudio(getAudioBlob());
  }, [getAudioBlob, processInterviewAudio]);

  useEffect(() => {
    if (remainingSeconds === 0 && canEndInterview) {
      void handleEndInterview();
    }
  }, [canEndInterview, handleEndInterview, remainingSeconds]);

  useEffect(() => {
    if (!currentQuestion || isFinished) {
      return;
    }

    if (!questionHistoryRef.current.includes(currentQuestion)) {
      questionHistoryRef.current = [
        ...questionHistoryRef.current,
        currentQuestion,
      ];
    }
  }, [currentQuestion, isFinished]);

  const handleQuestionAction = useCallback(() => {
    if (isLastQuestion) {
      void handleEndInterview();
      return;
    }

    script.showNextQuestionTransition(goToNextQuestion, currentQuestionNumber + 1 === totalQuestions);
  }, [
    currentQuestionNumber,
    goToNextQuestion,
    handleEndInterview,
    isLastQuestion,
    script,
    totalQuestions,
  ]);

  const handleAvatarVideoGenerateStart = useCallback(() => {
    setAvatarVideoFallbackActive(false);
    setVoiceStatusMessage("正在生成视频虚拟面试官。");
  }, []);

  const handleAvatarVideoPlaybackStart = useCallback(() => {
    setAvatarVideoFallbackActive(false);
    setVoiceStatusMessage("正在播放视频虚拟面试官。");
  }, []);

  const handleAvatarVideoPlaybackEnd = useCallback(() => {
    setVoiceStatusMessage("视频虚拟面试官已播放完成，等待你的回答。");
  }, []);

  const handleAvatarVideoFallback = useCallback((errorMessage: string) => {
    setUseAvatarVideo(false);
    setAvatarVideoFallbackActive(true);
    setVoiceStatusMessage(
      `视频虚拟面试官暂不可用，已切换到备用语音。${errorMessage}`,
    );
  }, []);

  return (
    <PageShell>
      <section className="w-full rounded-lg border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(15,23,42,0.1)] backdrop-blur sm:p-6">
        <header className="mb-6 flex flex-col gap-3 border-b border-gray-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-sky-700">面试间</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-normal text-gray-950">
              候选人：{candidateName}
            </h1>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              题目来源：
              {selectedQuestions.length > 0 && questionSource
                ? `${questionSource.title}（${selectedQuestions.length} 道题）`
                : `默认题库（${activeQuestions.length} 道题）`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-md bg-white px-3 py-2 text-gray-700 shadow-sm ring-1 ring-gray-200/80">
              {statusText}
            </div>
            <div className="rounded-md bg-white px-3 py-2 text-gray-700 shadow-sm ring-1 ring-gray-200/80">
              录音：{recordingStatusText}
            </div>
            <div className="col-span-2 rounded-md bg-white px-3 py-2 font-semibold text-gray-900 shadow-sm ring-1 ring-gray-200/80 sm:col-span-1">
              剩余：{formattedTime}
            </div>
          </div>
        </header>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5">
            <div className="relative">
              <AIInterviewerCard
                currentPrompt={script.currentPrompt}
                currentQuestion={script.currentQuestion}
                enableVoicePrompt={enableVoicePrompt}
                hasError={
                  status === "error" ||
                  recordingStatus === "error" ||
                  backendProcessingStatus === "error" ||
                  analysisStatus === "error"
                }
                voiceStatusMessage={voiceStatusMessage}
                status={script.status}
                useAvatarVideo={useAvatarVideo}
                onAvatarVideoFallback={handleAvatarVideoFallback}
                onAvatarVideoGenerateStart={handleAvatarVideoGenerateStart}
                onAvatarVideoPlaybackEnd={handleAvatarVideoPlaybackEnd}
                onAvatarVideoPlaybackStart={handleAvatarVideoPlaybackStart}
                onTestVoicePrompt={() => {
                  setVoiceStatusMessage("正在尝试朗读...");
                  const didStart = speakWithEvents({
                    text: "你好，我是你的 AI 虚拟面试官。语音提示已开启。",
                    onStart: () => {
                      setVoiceStatusMessage("正在朗读。");
                    },
                    onEnd: () => {
                      setVoiceStatusMessage("语音测试已完成。");
                    },
                    onError: (message) => {
                      setVoiceStatusMessage(message);
                    },
                  });

                  if (!didStart) {
                    setVoiceStatusMessage(
                      "当前浏览器无法使用语音朗读。",
                    );
                  }
                }}
                onToggleVoicePrompt={() => {
                  setEnableVoicePrompt((currentValue) => {
                    const nextValue = !currentValue;

                    if (nextValue) {
                      unlockSpeechSynthesis();
                      setVoiceStatusMessage("语音提示已开启。");
                    } else {
                      setVoiceStatusMessage("语音提示已关闭。");
                    }

                    return nextValue;
                  });
                }}
              />
              <div className="absolute bottom-4 right-4 z-10 w-32 overflow-hidden rounded-lg border border-white/70 bg-white/88 p-1.5 shadow-[0_18px_45px_rgba(15,23,42,0.16)] backdrop-blur sm:w-44 lg:w-52">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold text-gray-700">
                    你的摄像头
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.9)]" />
                </div>
                <WebcamPreview compact mediaStream={mediaStream} />
              </div>
            </div>
            <QuestionPanel
              currentQuestion={script.currentQuestion}
              currentQuestionNumber={currentQuestionNumber}
              totalQuestions={totalQuestions}
              hasStarted={hasStarted}
              isFinished={isFinished}
              isLastQuestion={isLastQuestion}
              onNextQuestion={handleQuestionAction}
              onFinishInterview={handleQuestionAction}
            />
            <section className="rounded-lg border border-gray-200 bg-white/90 p-5 shadow-[0_16px_38px_rgba(15,23,42,0.06)] backdrop-blur">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-gray-950">
                  完整转写文本
                </h2>
                <p className="text-sm text-gray-600">
                  {backendProcessingStatusText[backendProcessingStatus]}
                </p>
              </div>

              {backendProcessingErrorMessage ? (
                <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2">
                  <p className="break-words text-sm leading-6 text-red-700 [overflow-wrap:anywhere]">
                    {backendProcessingErrorMessage}
                  </p>
                  <button
                    type="button"
                    onClick={handleRetryProcessing}
                    disabled={backendProcessingStatus === "uploading" || backendProcessingStatus === "transcribing"}
                    className="mt-3 rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-200 focus:ring-offset-2 disabled:cursor-not-allowed disabled:text-red-300"
                  >
                    重新上传并转写
                  </button>
                </div>
              ) : null}

              <div className="mt-4 min-w-0 rounded-lg bg-gray-50 p-4">
                <p className="min-h-28 whitespace-pre-wrap break-words text-sm leading-6 text-gray-800 [overflow-wrap:anywhere]">
                  {transcriptText ||
                    "结束面试后会上传完整音频，由后端转写并保存文字结果。"}
                </p>
              </div>
            </section>

            <section className="rounded-lg border border-gray-200 bg-white/90 p-5 shadow-[0_16px_38px_rgba(15,23,42,0.06)] backdrop-blur">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-gray-950">
                  面试分析与评分
                </h2>
                <p className="text-sm text-gray-600">
                  {analysisStatusText[analysisStatus]}
                </p>
              </div>

              {analysisErrorMessage ? (
                <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2">
                  <p className="break-words text-sm leading-6 text-red-700 [overflow-wrap:anywhere]">
                    {analysisErrorMessage}
                  </p>
                  <button
                    type="button"
                    onClick={handleRetryAnalyze}
                    disabled={analysisStatus === "analyzing"}
                    className="mt-3 rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-200 focus:ring-offset-2 disabled:cursor-not-allowed disabled:text-red-300"
                  >
                    重新分析
                  </button>
                </div>
              ) : null}

              {analysisResult ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                  <div className="flex min-h-36 flex-col items-center justify-center rounded-lg border border-sky-100 bg-sky-50 p-4">
                    <p className="text-xs font-semibold text-sky-700">评分</p>
                    <p className="mt-2 text-5xl font-semibold tracking-normal text-gray-950">
                      {analysisResult.score ?? "--"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">满分 100</p>
                  </div>
                  <div className="min-w-0 rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <p className="text-xs font-semibold text-gray-500">总结</p>
                    <p className="mt-2 min-h-24 whitespace-pre-wrap break-words text-sm leading-6 text-gray-800 [overflow-wrap:anywhere]">
                      {analysisResult.summary || "暂无总结。"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-4 min-w-0 rounded-lg bg-gray-50 p-4">
                  <p className="min-h-24 whitespace-pre-wrap break-words text-sm leading-6 text-gray-800 [overflow-wrap:anywhere]">
                    面试结束并完成转写后，会自动调用后端分析接口并显示评分和总结。
                  </p>
                </div>
              )}
            </section>
          </div>

          <aside className="rounded-lg border border-gray-200 bg-white/78 p-4 shadow-[0_16px_38px_rgba(15,23,42,0.06)] backdrop-blur">
            <h2 className="text-base font-semibold text-gray-950">权限状态</h2>
            <p className="mt-3 text-sm leading-6 text-gray-600">{statusText}</p>

            {status === "requesting" ? (
              <p className="mt-3 text-sm leading-6 text-gray-600">
                请在浏览器弹窗中允许使用摄像头和麦克风。
              </p>
            ) : null}

            {status === "granted" ? (
              <p className="mt-3 text-sm leading-6 text-gray-600">
                已获取实时预览。点击开始面试后会录制麦克风音频。
              </p>
            ) : null}

            {status === "error" ? (
              <div className="mt-4 space-y-4">
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-700">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void requestPermissions();
                  }}
                  className="w-full rounded-md bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-200 focus:ring-offset-2"
                >
                  重新申请权限
                </button>
              </div>
            ) : null}

            <div className="mt-6 border-t border-gray-200 pt-4">
              <h2 className="text-base font-semibold text-gray-950">
                面试控制
              </h2>
              <dl className="mt-3 space-y-2 text-sm text-gray-600">
                <div className="flex items-center justify-between gap-3">
                  <dt>题目来源</dt>
                  <dd className="max-w-[150px] break-words text-right font-medium text-gray-900 [overflow-wrap:anywhere]">
                    {selectedQuestions.length > 0 && questionSource
                      ? questionSource.title
                      : "默认题库"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>录音状态</dt>
                  <dd className="font-medium text-gray-900">
                    {recordingStatusText}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>剩余时间</dt>
                  <dd className="font-medium text-gray-900">{formattedTime}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>音频大小</dt>
                  <dd className="font-medium text-gray-900">
                    {audioBlobSize > 0
                      ? `${(audioBlobSize / 1024).toFixed(2)} KB`
                      : "暂无"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>处理状态</dt>
                  <dd className="font-medium text-gray-900">
                    {backendProcessingStatusText[backendProcessingStatus]}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>分析状态</dt>
                  <dd className="font-medium text-gray-900">
                    {analysisStatusText[analysisStatus]}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>面试 ID</dt>
                  <dd className="font-medium text-gray-900">
                    {interviewId ?? "暂无"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>题目进度</dt>
                  <dd className="font-medium text-gray-900">
                    {hasStarted && !isFinished
                      ? `${currentQuestionNumber} / ${totalQuestions}`
                      : `0 / ${totalQuestions}`}
                  </dd>
                </div>
              </dl>

              {recordingErrorMessage ? (
                <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-700">
                  {recordingErrorMessage}
                </p>
              ) : null}

              <div className="mt-4 grid gap-3">
                <button
                  type="button"
                  onClick={handleStartInterview}
                  disabled={!canStartInterview}
                  className="rounded-md bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-200 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  开始面试
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleEndInterview();
                  }}
                  disabled={!canEndInterview}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-sky-200 focus:ring-offset-2 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300"
                >
                  结束面试
                </button>
              </div>
            </div>

          </aside>
        </div>
      </section>
    </PageShell>
  );
}
