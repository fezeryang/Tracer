import type { AcademyAgentRequest, AcademyAgentResponse } from './academyTypes';

export async function callAcademyAgent(
  input: AcademyAgentRequest,
  timeoutMs = 15000,
): Promise<AcademyAgentResponse | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/academy/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || !payload.guidance) return null;
    return payload as AcademyAgentResponse;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}
