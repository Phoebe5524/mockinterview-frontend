import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageShell from "../components/Layout/PageShell";
import { uploadQuestionDocument } from "../services/documentApi";
import { useInterviewStore } from "../stores/interviewStore";
import { canEnterInterviewToday } from "../utils/date";

const emptyNameMessage = "请输入姓名后继续。";
const sundayOnlyMessage =
  "模拟面试仅在周日开放，请在周日再来参加。";

export default function LoginPage() {
  const navigate = useNavigate();
  const savedCandidateName = useInterviewStore((state) => state.candidateName);
  const questionSource = useInterviewStore((state) => state.questionSource);
  const selectedQuestions = useInterviewStore((state) => state.selectedQuestions);
  const clearSelectedQuestions = useInterviewStore(
    (state) => state.clearSelectedQuestions,
  );
  const setCandidateName = useInterviewStore((state) => state.setCandidateName);
  const setSelectedQuestions = useInterviewStore(
    (state) => state.setSelectedQuestions,
  );
  const [name, setName] = useState(savedCandidateName);
  const [error, setError] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [uploadStatus, setUploadStatus] = useState<
    "idle" | "uploading" | "success" | "error"
  >("idle");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedFileRef = useRef<File | null>(null);

  const isSundayCheckEnabled = useMemo(() => {
    return import.meta.env.VITE_ENABLE_SUNDAY_CHECK !== "false";
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    selectedFileRef.current = file;
    setSelectedFileName(file?.name ?? "");
    setUploadStatus("idle");
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(emptyNameMessage);
      return;
    }

    if (!canEnterInterviewToday(isSundayCheckEnabled)) {
      setError(sundayOnlyMessage);
      return;
    }

    try {
      if (selectedFileRef.current) {
        setUploadStatus("uploading");
        const result = await uploadQuestionDocument(
          selectedFileRef.current,
          selectedFileRef.current.name,
        );
        const questions = result.questions.map((question) => question.prompt);
        setSelectedQuestions(questions, {
          documentId: result.document.id,
          title: result.document.title,
        });
        setUploadStatus("success");
      }

      setCandidateName(trimmedName);
      setError("");
      navigate("/interview");
    } catch (uploadError) {
      setUploadStatus("error");
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "文档上传或问题识别失败，请检查文件格式后重试。",
      );
    }
  }

  return (
    <PageShell>
      <section className="w-full max-w-lg rounded-lg border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            AI 模拟面试
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-gray-950">
            候选人登录
          </h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            请输入你的姓名进入面试间。默认情况下，面试仅在周日开放；本地演示时可通过环境变量关闭日期校验。
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="candidateName"
              className="block text-sm font-medium text-gray-800"
            >
              候选人姓名
            </label>
            <input
              id="candidateName"
              name="candidateName"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) {
                  setError("");
                }
              }}
              className="mt-2 block w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-gray-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              placeholder="请输入你的姓名"
            />
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <label
                  htmlFor="questionDocument"
                  className="block text-sm font-semibold text-gray-900"
                >
                  面试题文档
                </label>
                <p className="mt-1 text-xs leading-5 text-gray-600">
                  可选。上传 docx、txt 或 md 文件后，系统会识别文档中的问题，并在面试中按这些问题提问。
                </p>
              </div>
              {selectedQuestions.length > 0 && questionSource ? (
                <button
                  type="button"
                  onClick={() => {
                    clearSelectedQuestions();
                    selectedFileRef.current = null;
                    setSelectedFileName("");
                    setUploadStatus("idle");
                    if (fileInputRef.current) {
                      fileInputRef.current.value = "";
                    }
                  }}
                  className="shrink-0 rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-200"
                >
                  清除
                </button>
              ) : null}
            </div>

            <input
              ref={fileInputRef}
              id="questionDocument"
              type="file"
              accept=".docx,.txt,.md"
              onChange={handleFileChange}
              className="mt-3 block w-full text-sm text-gray-700 file:mr-4 file:rounded-md file:border-0 file:bg-teal-700 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-teal-800"
            />

            {selectedFileName ? (
              <p className="mt-2 break-words text-xs text-gray-600 [overflow-wrap:anywhere]">
                待上传：{selectedFileName}
              </p>
            ) : selectedQuestions.length > 0 && questionSource ? (
              <p className="mt-2 text-xs leading-5 text-teal-700">
                当前使用文档：{questionSource.title}，共{" "}
                {selectedQuestions.length} 道题。
              </p>
            ) : (
              <p className="mt-2 text-xs text-gray-500">
                未上传时会使用默认面试题。
              </p>
            )}

            {uploadStatus === "uploading" ? (
              <p className="mt-2 text-xs text-teal-700">
                正在上传文档并识别问题...
              </p>
            ) : null}
          </div>

          {error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={uploadStatus === "uploading"}
            className="w-full rounded-md bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-200 focus:ring-offset-2"
          >
            {uploadStatus === "uploading" ? "正在准备面试..." : "进入面试"}
          </button>
        </form>
      </section>
    </PageShell>
  );
}
