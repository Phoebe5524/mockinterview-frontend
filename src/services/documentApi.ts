import { apiRequest } from "./apiClient";

export type QuestionDocument = {
  id: number;
  title: string;
  questionCount: number;
};

export type DocumentQuestion = {
  id: number;
  documentId: number;
  prompt: string;
  referenceAnswer?: string;
  keywords?: string[];
};

export type UploadQuestionDocumentResult = {
  document: QuestionDocument;
  questions: DocumentQuestion[];
};

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function normalizeDocument(payload: unknown): QuestionDocument {
  const record = toRecord(payload);
  const id = Number(record.id);

  if (!Number.isFinite(id) || id <= 0) {
    throw new Error("后端没有返回有效的文档 ID。");
  }

  return {
    id,
    title: typeof record.title === "string" ? record.title : `文档 ${id}`,
    questionCount: Number(record.questionCount || 0),
  };
}

function normalizeQuestion(payload: unknown): DocumentQuestion | null {
  const record = toRecord(payload);
  const prompt =
    typeof record.prompt === "string"
      ? record.prompt.trim()
      : typeof record.questionText === "string"
        ? record.questionText.trim()
        : "";

  if (!prompt) {
    return null;
  }

  return {
    id: Number(record.id || 0),
    documentId: Number(record.documentId || 0),
    prompt,
    referenceAnswer:
      typeof record.referenceAnswer === "string"
        ? record.referenceAnswer
        : undefined,
    keywords: Array.isArray(record.keywords)
      ? record.keywords.filter(
          (keyword): keyword is string => typeof keyword === "string",
        )
      : undefined,
  };
}

export async function uploadQuestionDocument(
  file: File,
  title?: string,
): Promise<UploadQuestionDocumentResult> {
  const formData = new FormData();
  formData.append("document", file);

  if (title?.trim()) {
    formData.append("title", title.trim());
  }

  const response = await apiRequest("/api/documents/upload", {
    method: "POST",
    body: formData,
  });
  const payload = toRecord(await response.json());
  const document = normalizeDocument(payload.document);
  const questions = Array.isArray(payload.questions)
    ? payload.questions
        .map(normalizeQuestion)
        .filter((question): question is DocumentQuestion => Boolean(question))
    : [];

  if (questions.length === 0) {
    throw new Error("文档上传成功，但没有识别到可用的面试问题。");
  }

  return {
    document,
    questions,
  };
}
