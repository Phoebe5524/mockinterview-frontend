type QuestionPanelProps = {
  currentQuestion: string;
  currentQuestionNumber: number;
  totalQuestions: number;
  hasStarted: boolean;
  isFinished: boolean;
  isLastQuestion: boolean;
  onNextQuestion: () => void;
  onFinishInterview: () => void;
};

export default function QuestionPanel({
  currentQuestion,
  currentQuestionNumber,
  totalQuestions,
  hasStarted,
  isFinished,
  isLastQuestion,
  onNextQuestion,
  onFinishInterview,
}: QuestionPanelProps) {
  const buttonText = isLastQuestion ? "结束面试" : "下一题";

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-gray-950">当前问题</h2>
        <p className="text-sm text-gray-600">
          {hasStarted && !isFinished
            ? `${currentQuestionNumber} / ${totalQuestions}`
            : `0 / ${totalQuestions}`}
        </p>
      </div>

      <div className="mt-4 rounded-lg bg-gray-50 p-4">
        <p className="min-h-16 text-lg leading-8 text-gray-950">
          {isFinished
            ? "面试已结束。"
            : currentQuestion || "点击开始面试后显示第一道问题。"}
        </p>
      </div>

      {hasStarted && !isFinished ? (
        <button
          type="button"
          onClick={isLastQuestion ? onFinishInterview : onNextQuestion}
          className="mt-4 w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-200 focus:ring-offset-2"
        >
          {buttonText}
        </button>
      ) : null}
    </section>
  );
}
