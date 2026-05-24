export type AcademyTutorLanguage = 'zh' | 'en';
export type AcademyTutorIntent = 'explain' | 'hint' | 'grade' | 'coach';
export type AcademyTutorProvider = 'gemini' | 'deepseek' | 'local' | 'none';

export interface SanitizedAcademyTutorRequest {
  language: AcademyTutorLanguage;
  lessonId: string;
  intent: AcademyTutorIntent;
  userAnswer: string;
  academySnapshot: Record<string, unknown>;
  progressSummary: Record<string, unknown>;
}

export interface AcademyTutorFeedback {
  explanation: string;
  hint: string;
  score: number;
  passed: boolean;
  misconceptions: string[];
  nextAction: string;
  safetyNotes: string[];
}

export interface AcademyTutorResult {
  ok: boolean;
  feedback: AcademyTutorFeedback;
  modelRoute: {
    provider: AcademyTutorProvider;
    model?: string;
    role: 'academy_tutor';
    reason: string;
    requiresApiKey: boolean;
  };
  warnings: string[];
  error?: string;
}

export interface AcademyTutorProviderResult {
  ok: boolean;
  provider: 'gemini' | 'deepseek' | 'none';
  model?: string;
  text: string;
  warnings: string[];
  error?: string;
}

export function sanitizeAcademyTutorRequest(body?: unknown): SanitizedAcademyTutorRequest;

export function handleAcademyTutor(body?: unknown, deps?: {
  callChatModelProvider?: (
    input: Record<string, unknown>,
    deps?: Record<string, unknown>,
  ) => Promise<AcademyTutorProviderResult>;
  providerDeps?: Record<string, unknown>;
}): Promise<AcademyTutorResult>;
