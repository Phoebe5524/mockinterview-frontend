import { create } from "zustand";

const candidateNameStorageKey = "candidate_name";
const selectedQuestionsStorageKey = "selected_interview_questions";
const selectedQuestionSourceStorageKey = "selected_question_source";

type QuestionSource = {
  documentId: number;
  title: string;
};

type InterviewState = {
  candidateName: string;
  questionSource: QuestionSource | null;
  selectedQuestions: string[];
  setCandidateName: (name: string) => void;
  setSelectedQuestions: (questions: string[], source: QuestionSource) => void;
  clearSelectedQuestions: () => void;
  clearCandidateName: () => void;
};

function getInitialCandidateName() {
  if (typeof window === "undefined") {
    return "";
  }

  return localStorage.getItem(candidateNameStorageKey) ?? "";
}

function getInitialSelectedQuestions() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const rawValue = localStorage.getItem(selectedQuestionsStorageKey);
    const questions = rawValue ? (JSON.parse(rawValue) as unknown) : [];

    return Array.isArray(questions)
      ? questions.filter((question): question is string => typeof question === "string")
      : [];
  } catch {
    return [];
  }
}

function getInitialQuestionSource() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const rawValue = localStorage.getItem(selectedQuestionSourceStorageKey);
    const source = rawValue ? (JSON.parse(rawValue) as unknown) : null;

    if (!source || typeof source !== "object") {
      return null;
    }

    const record = source as Partial<QuestionSource>;

    if (
      typeof record.title !== "string" ||
      typeof record.documentId !== "number"
    ) {
      return null;
    }

    return {
      documentId: record.documentId,
      title: record.title,
    };
  } catch {
    return null;
  }
}

export const useInterviewStore = create<InterviewState>((set) => ({
  candidateName: getInitialCandidateName(),
  questionSource: getInitialQuestionSource(),
  selectedQuestions: getInitialSelectedQuestions(),
  setCandidateName: (name) => {
    localStorage.setItem(candidateNameStorageKey, name);
    set({ candidateName: name });
  },
  setSelectedQuestions: (questions, source) => {
    localStorage.setItem(
      selectedQuestionsStorageKey,
      JSON.stringify(questions),
    );
    localStorage.setItem(
      selectedQuestionSourceStorageKey,
      JSON.stringify(source),
    );
    set({ questionSource: source, selectedQuestions: questions });
  },
  clearSelectedQuestions: () => {
    localStorage.removeItem(selectedQuestionsStorageKey);
    localStorage.removeItem(selectedQuestionSourceStorageKey);
    set({ questionSource: null, selectedQuestions: [] });
  },
  clearCandidateName: () => {
    localStorage.removeItem(candidateNameStorageKey);
    set({ candidateName: "" });
  },
}));
