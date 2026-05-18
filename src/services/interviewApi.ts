import { apiRequest } from "./apiClient";

export type ProcessInterviewAudioParams = {
  audioBlob: Blob;
  questionText: string;
  referenceText?: string;
};

export type ProcessInterviewAudioResult = {
  transcriptionText: string;
  analysisText: string;
  raw: unknown;
};

export type InterviewTranscribeResult = {
  transcriptionText: string;
  raw: unknown;
};

export type CreateInterviewRecordParams = {
  candidateName: string;
  questionText: string;
  referenceText: string;
};

export type CreateInterviewRecordResult = {
  interviewId: number;
  raw: unknown;
};

export type AnalyzeInterviewParams = {
  interviewId: number;
};

export type AnalyzeInterviewResult = {
  analysisText: string;
  score: number | null;
  summary: string;
  raw: unknown;
};

type InterviewStatus =
  | "created"
  | "uploaded"
  | "transcribing"
  | "transcribed"
  | "analyzing"
  | "analyzed"
  | "failed";

export type InterviewDetail = {
  interview: {
    id: number;
    status: InterviewStatus;
    errorMessage?: string | null;
    activeTranscriptProvider?: string | null;
  };
  transcripts: Array<{
    provider: string;
    model: string;
    text: string;
    createdAt?: string;
  }>;
  analysis: unknown;
};

function extractFirstString(payload: unknown, keys: string[]): string {
  if (typeof payload === "string") {
    return payload;
  }

  if (Array.isArray(payload)) {
    for (const item of payload) {
      const value = extractFirstString(item, keys);

      if (value) {
        return value;
      }
    }

    return "";
  }

  if (!payload || typeof payload !== "object") {
    return "";
  }

  const record = payload as Record<string, unknown>;

  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string") {
      return value;
    }

    if (value && typeof value === "object") {
      const nestedValue = extractFirstString(value, keys);

      if (nestedValue) {
        return nestedValue;
      }
    }
  }

  for (const value of Object.values(record)) {
    if (value && typeof value === "object") {
      const nestedValue = extractFirstString(value, keys);

      if (nestedValue) {
        return nestedValue;
      }
    }
  }

  return "";
}

function extractAnalysisText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const analysis = extractFirstString(payload, [
    "analysis",
    "feedback",
    "summary",
    "comment",
    "comments",
    "score",
    "scoring",
  ]);

  if (analysis) {
    return analysis;
  }

  const record = payload as Record<string, unknown>;
  const analysisObject =
    record.analysis ?? record.scoring ?? record.score ?? record.latestAnalysis;

  if (
    typeof analysisObject === "string" ||
    typeof analysisObject === "number" ||
    typeof analysisObject === "boolean"
  ) {
    return String(analysisObject);
  }

  if (analysisObject && typeof analysisObject === "object") {
    return JSON.stringify(analysisObject, null, 2);
  }

  return "";
}

function parseJsonObject(value: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(value) as unknown;

    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function findAnalysisObject(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;

  if (typeof record.score === "number" || typeof record.summary === "string") {
    return record;
  }

  for (const key of ["analysis", "scoring", "latestAnalysis", "result"]) {
    const value = record[key];

    if (typeof value === "string") {
      const parsed = parseJsonObject(value);

      if (parsed) {
        const nested = findAnalysisObject(parsed);

        if (nested) {
          return nested;
        }
      }
    }

    if (value && typeof value === "object") {
      const nested = findAnalysisObject(value);

      if (nested) {
        return nested;
      }
    }
  }

  for (const value of Object.values(record)) {
    if (typeof value === "string") {
      const parsed = parseJsonObject(value);

      if (parsed) {
        const nested = findAnalysisObject(parsed);

        if (nested) {
          return nested;
        }
      }
    }

    if (value && typeof value === "object") {
      const nested = findAnalysisObject(value);

      if (nested) {
        return nested;
      }
    }
  }

  return null;
}

export function extractAnalyzeInterviewResult(
  payload: unknown,
): AnalyzeInterviewResult {
  const analysisObject = findAnalysisObject(payload);
  const scoreValue = analysisObject?.score;
  const summaryValue = analysisObject?.summary;
  const score =
    typeof scoreValue === "number"
      ? scoreValue
      : typeof scoreValue === "string"
        ? Number(scoreValue)
        : null;
  const summary =
    typeof summaryValue === "string" ? summaryValue : extractAnalysisText(payload);

  return {
    analysisText: summary,
    score: Number.isFinite(score) ? score : null,
    summary,
    raw: payload,
  };
}

export function extractProcessInterviewResult(
  payload: unknown,
): ProcessInterviewAudioResult {
  return {
    transcriptionText: extractFirstString(payload, [
      "text",
      "transcript",
      "transcription",
      "transcriptionText",
    ]),
    analysisText: extractAnalysisText(payload),
    raw: payload,
  };
}

export async function processInterviewAudio({
  audioBlob,
  questionText,
  referenceText,
}: ProcessInterviewAudioParams): Promise<ProcessInterviewAudioResult> {
  const formData = new FormData();
  const candidateName = localStorage.getItem("candidate_name") ?? "";
  const fallbackReferenceText =
    referenceText?.trim() ||
    questionText.trim() ||
    "本次前端演示暂未提供参考答案。";

  formData.append("audio", audioBlob, "interview-audio.webm");
  formData.append("candidateName", candidateName);
  formData.append("questionText", questionText);
  formData.append("referenceText", fallbackReferenceText);
  formData.append("providers", "openai");
  formData.append("notes", "前端演示上传");

  const response = await apiRequest("/api/interviews/process", {
    method: "POST",
    body: formData,
  });
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return extractProcessInterviewResult(payload);
}

function extractInterviewId(payload: unknown): number {
  if (!payload || typeof payload !== "object") {
    return 0;
  }

  const record = payload as Record<string, unknown>;
  const directId = record.id ?? record.interviewId;

  if (typeof directId === "number") {
    return directId;
  }

  if (typeof directId === "string") {
    return Number(directId);
  }

  if (record.interview && typeof record.interview === "object") {
    return extractInterviewId(record.interview);
  }

  if (record.data && typeof record.data === "object") {
    return extractInterviewId(record.data);
  }

  return 0;
}

export async function createInterviewRecord({
  candidateName,
  questionText,
  referenceText,
}: CreateInterviewRecordParams): Promise<CreateInterviewRecordResult> {
  const response = await apiRequest("/api/interviews", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      candidateName,
      questionText,
      referenceText,
    }),
  });
  const payload = await response.json();
  const interviewId = extractInterviewId(payload);

  if (!Number.isFinite(interviewId) || interviewId <= 0) {
    throw new Error("后端创建 interview 后没有返回有效的 interviewId。");
  }

  return {
    interviewId,
    raw: payload,
  };
}

export async function analyzeInterviewTranscript({
  interviewId,
}: AnalyzeInterviewParams): Promise<AnalyzeInterviewResult> {
  const response = await apiRequest(`/api/interviews/${interviewId}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      scoringProvider: "openai",
    }),
  });
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return {
    ...extractAnalyzeInterviewResult(payload),
    raw: payload,
  };
}

export async function uploadInterviewAudio(
  interviewId: number,
  audioBlob: Blob,
) {
  const formData = new FormData();

  formData.append("audio", audioBlob, "interview-audio.webm");

  const response = await apiRequest(`/api/interviews/${interviewId}/audio`, {
    method: "POST",
    body: formData,
  });

  return response.json();
}

export async function transcribeInterviewAudio(
  interviewId: number,
): Promise<InterviewTranscribeResult> {
  const response = await apiRequest(`/api/interviews/${interviewId}/transcribe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      providers: ["xunfei"],
    }),
  });
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return {
    transcriptionText: extractFirstString(payload, [
      "text",
      "transcript",
      "transcription",
      "transcriptionText",
      "transcripts",
    ]),
    raw: payload,
  };
}

export async function getInterviewDetail(
  interviewId: number,
): Promise<InterviewDetail> {
  const response = await apiRequest(`/api/interviews/${interviewId}`);

  return response.json();
}

export async function pollInterviewUntil(
  interviewId: number,
  targetStatuses: InterviewStatus[],
  intervalMs = 3000,
): Promise<InterviewDetail> {
  while (true) {
    const detail = await getInterviewDetail(interviewId);
    const status = detail.interview.status;

    if (targetStatuses.includes(status)) {
      return detail;
    }

    await new Promise((resolve) => {
      window.setTimeout(resolve, intervalMs);
    });
  }
}
