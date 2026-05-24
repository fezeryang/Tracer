import { describe, expect, it } from 'vitest';
import {
  createAcademyInteractionEvent,
  sanitizeAcademyRuntimeSnapshot,
  trimAcademyInteractionEvents,
} from '../academyRuntimeService';

describe('academyRuntimeService', () => {
  it('creates interaction events and scrubs secret-like metadata', () => {
    const event = createAcademyInteractionEvent({
      lessonId: 'delta-direction',
      type: 'slider_changed',
      source: 'pricing',
      summary: 'Changed implied volatility',
      metadata: {
        safeValue: 'kept',
        token: 'secret-token',
        nested: {
          apiKey: 'secret-key',
          selectedPoint: 42,
        },
        rawProviderResponse: { body: 'do not keep' },
      },
    });

    const serialized = JSON.stringify(event);
    expect(event.id).toMatch(/^academy-event-/);
    expect(event.timestamp).toMatch(/T/);
    expect(serialized).toContain('safeValue');
    expect(serialized).toContain('selectedPoint');
    expect(serialized).not.toContain('secret-token');
    expect(serialized).not.toContain('secret-key');
    expect(serialized).not.toContain('rawProviderResponse');
  });

  it('sanitizes runtime snapshots and caps recent events', () => {
    const recentEvents = Array.from({ length: 30 }, (_, index) => createAcademyInteractionEvent({
      lessonId: 'theta-time-decay',
      type: 'chart_hovered',
      source: 'pricing',
      summary: `hover ${index}`,
      metadata: { index, cookie: 'private-cookie' },
    }));

    const snapshot = sanitizeAcademyRuntimeSnapshot({
      lessonId: 'theta-time-decay',
      tool: 'pricing',
      dataMode: 'real',
      selectedChartPoint: {
        label: 'DTE 7',
        value: 1.25,
        authorization: 'bearer secret',
      },
      pricing: {
        stock: 100,
        strike: 105,
        dte: 7,
        volatility: 0.45,
        type: 'call',
      },
      recentEvents,
      providerResponse: { apiKey: 'secret-key' },
    });

    const serialized = JSON.stringify(snapshot);
    expect(snapshot.lessonId).toBe('theta-time-decay');
    expect(snapshot.dataMode).toBe('real');
    expect(snapshot.recentEvents).toHaveLength(20);
    expect(serialized).toContain('DTE 7');
    expect(serialized).not.toContain('private-cookie');
    expect(serialized).not.toContain('secret-key');
    expect(serialized).not.toContain('bearer secret');
  });

  it('keeps the most recent interaction events', () => {
    const events = Array.from({ length: 4 }, (_, index) => createAcademyInteractionEvent({
      lessonId: 'vertical-spread-risk',
      type: 'strategy_leg_added',
      source: 'lab',
      summary: `leg ${index}`,
    }));

    expect(trimAcademyInteractionEvents(events, 2).map((event) => event.summary)).toEqual(['leg 2', 'leg 3']);
  });

  it('promotes the latest chart point from interaction events into runtime context', () => {
    const snapshot = sanitizeAcademyRuntimeSnapshot({
      lessonId: 'vertical-spread-risk',
      tool: 'lab',
      dataMode: 'simulation',
      recentEvents: [
        {
          lessonId: 'vertical-spread-risk',
          type: 'chart_hovered',
          source: 'chart',
          summary: 'Hovered payoff point at 101',
          timestamp: '2026-05-16T00:00:00.000Z',
          metadata: {
            point: {
              label: 'Spot 101',
              price: 101,
              profit: -40,
            },
          },
        },
        {
          lessonId: 'vertical-spread-risk',
          type: 'chart_clicked',
          source: 'chart',
          summary: 'Selected payoff point at 110',
          timestamp: '2026-05-16T00:01:00.000Z',
          metadata: {
            point: {
              label: 'Spot 110',
              price: 110,
              profit: 260,
              cookie: 'private-cookie',
            },
          },
        },
      ],
    });

    expect(snapshot.selectedChartPoint).toEqual(expect.objectContaining({
      label: 'Spot 110',
      price: 110,
      profit: 260,
    }));
    expect(JSON.stringify(snapshot.selectedChartPoint)).not.toContain('private-cookie');
  });
});
