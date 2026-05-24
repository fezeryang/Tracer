export type AcademyAgentLanguage = 'zh' | 'en';
export type AcademyAgentIntent = 'observe' | 'hint' | 'demo' | 'debrief';
export type AcademyAgentProvider = 'gemini' | 'deepseek' | 'local' | 'none';

export interface SanitizedAcademyAgentRequest {
  language: AcademyAgentLanguage;
  lessonId: string;
  intent: AcademyAgentIntent;
  lessonManifest: Record<string, unknown>;
  runtimeSnapshot: Record<string, unknown>;
  recentEvents: unknown[];
  progressSummary: Record<string, unknown>;
}

export interface AcademyAgentDemoAction {
  kind: string;
  label: string;
  rationale: string;
  payload?: Record<string, unknown>;
}

export interface AcademyAgentGuidance {
  observations: string[];
  diagnosis: string;
  nextTeachingMove: string;
  demoAction?: AcademyAgentDemoAction;
  safetyNotes: string[];
}

export interface AcademyAgentResult {
  ok: boolean;
  guidance: AcademyAgentGuidance;
  modelRoute: {
    provider: AcademyAgentProvider;
    model?: string;
    role: 'academy_agent';
    reason: string;
    requiresApiKey: boolean;
  };
  warnings: string[];
  error?: string;
}

export interface AcademyAgentProviderResult {
  ok: boolean;
  provider: 'gemini' | 'deepseek' | 'none';
  model?: string;
  text: string;
  warnings: string[];
  error?: string;
}

export function sanitizeAcademyAgentRequest(body?: unknown): SanitizedAcademyAgentRequest;

export function handleAcademyAgent(body?: unknown, deps?: {
  callChatModelProvider?: (
    input: Record<string, unknown>,
    deps?: Record<string, unknown>,
  ) => Promise<AcademyAgentProviderResult>;
  providerDeps?: Record<string, unknown>;
}): Promise<AcademyAgentResult>;
