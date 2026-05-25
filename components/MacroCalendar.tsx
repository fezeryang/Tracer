import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { Language, t } from '../i18n';
import { MacroCalendarEvent } from '../types';
import { NuxNotice } from './NuxPage';

interface MacroCalendarProps {
    language: Language;
    events: MacroCalendarEvent[];
}

const MacroCalendar: React.FC<MacroCalendarProps> = ({ language, events }) => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    const sorted = [...events].sort((a, b) => b.date.localeCompare(a.date));
    const upcoming = sorted.filter(e => e.date >= today);
    const past = sorted.filter(e => e.date < today).slice(0, 10);

    const formatDate = (dateStr: string) => {
        try {
            const d = new Date(dateStr + 'T00:00:00');
            return d.toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            });
        } catch {
            return dateStr;
        }
    };

    if (events.length === 0) {
        return (
            <NuxNotice tone="info">
                {t(language, 'macro.calendar.empty')}
            </NuxNotice>
        );
    }

    const renderEvent = (event: MacroCalendarEvent, isPast: boolean) => (
        <div
            key={`${event.release_id}-${event.date}`}
            className="flex items-center gap-4 p-3 rounded-xl transition-colors"
            style={{
                background: isPast ? 'transparent' : 'var(--primary-muted)',
                border: isPast ? '1px solid var(--card-border-soft)' : '1px solid var(--primary)',
                opacity: isPast ? 0.6 : 1,
            }}
        >
            <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'var(--card)' }}>
                <Calendar className="w-4 h-4" style={{ color: isPast ? 'var(--muted-foreground)' : 'var(--primary)' }} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>
                    {event.release_name}
                </p>
                <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                    {formatDate(event.date)}
                </p>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{
                background: isPast ? 'var(--card)' : 'var(--success-soft)',
                color: isPast ? 'var(--muted-foreground)' : 'var(--success)',
            }}>
                {isPast ? t(language, 'macro.calendar.past') : t(language, 'macro.calendar.upcoming')}
            </span>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
                    {t(language, 'macro.calendar.title')}
                </h3>
            </div>

            {upcoming.length > 0 && (
                <div className="space-y-2">
                    {upcoming.map(e => renderEvent(e, false))}
                </div>
            )}

            {past.length > 0 && (
                <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--muted-foreground)' }}>
                        {t(language, 'macro.calendar.past')}
                    </p>
                    {past.map(e => renderEvent(e, true))}
                </div>
            )}
        </div>
    );
};

export default MacroCalendar;
