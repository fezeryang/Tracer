import type { AcademyTutorRequest, AcademyTutorResponse } from './academyTypes';

export async function callAcademyTutor(
  input: AcademyTutorRequest,
  timeoutMs = 15000,
): Promise<AcademyTutorResponse | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/academy/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || !payload.feedback) return null;
    return payload as AcademyTutorResponse;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}
