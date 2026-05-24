import React, { useEffect, useState } from 'react';
import {
  FileText,
  Globe,
  GraduationCap,
  History,
  LayoutDashboard,
  Layers,
  MessageCircle,
  MessageSquare,
  Radio,
  ShieldCheck,
  ShoppingCart,
  Users,
  Clock3,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import TopBar from './TopBar';
import { Language, t } from '../i18n';
import { theme } from '../designTokens';
import { ShellViewMode } from '../types';

interface AppShellProps {
  language: Language;
  currentView: ShellViewMode;
  onChangeView: (view: ShellViewMode) => void;
  onToggleLanguage: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const navItems: Array<{
  view: ShellViewMode;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { view: 'overview', labelKey: 'nav.overview', icon: LayoutDashboard },
  { view: 'report', labelKey: 'nav.report', icon: FileText },
  { view: 'chat', labelKey: 'nav.chat', icon: MessageSquare },
  { view: 'chain', labelKey: 'nav.chain', icon: Layers },
  { view: 'backtest', labelKey: 'nav.backtest', icon: History },
  { view: 'news-impact', labelKey: 'nav.impact', icon: Radio },
  { view: 'macro', labelKey: 'nav.macro', icon: Globe },
  { view: 'trading', labelKey: 'nav.trade', icon: ShoppingCart },
  { view: 'timemachine', labelKey: 'nav.timemachine', icon: Clock3 },
  { view: 'whisper', labelKey: 'nav.whisper', icon: Users },
  { view: 'academy', labelKey: 'nav.academy', icon: GraduationCap },
  { view: 'feedback', labelKey: 'nav.feedback', icon: MessageCircle },
  { view: 'admin', labelKey: 'nav.admin', icon: ShieldCheck },
];

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'nux_sidebar_collapsed_v1';

const AppShell: React.FC<AppShellProps> = ({
  language,
  currentView,
  onChangeView,
  onToggleLanguage,
  children,
  footer,
}) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      setIsSidebarCollapsed(window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true');
    } catch {
      setIsSidebarCollapsed(false);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(isSidebarCollapsed));
    } catch {
      // Persistence is non-critical; keep the shell usable when storage is blocked.
    }
  }, [isSidebarCollapsed]);

  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileSidebarOpen]);

  const handleToggleSidebar = () => {
    if (window.matchMedia('(max-width: 1023px)').matches) {
      setIsMobileSidebarOpen((open) => !open);
      return;
    }
    setIsSidebarCollapsed((collapsed) => !collapsed);
  };

  const handleChangeView = (view: ShellViewMode) => {
    onChangeView(view);
    setIsMobileSidebarOpen(false);
  };

  const renderSidebar = (variant: 'desktop' | 'mobile') => {
    const collapsed = variant === 'desktop' && isSidebarCollapsed;
    return (
      <aside
        className={`flex h-full flex-shrink-0 flex-col overflow-hidden border-r transition-[width] duration-300 ${
          collapsed ? 'w-[76px] p-3' : variant === 'mobile' ? 'w-[292px] p-4' : 'w-[250px] p-4'
        }`}
        style={{ backgroundColor: theme.colors.sidebar.bg, borderColor: theme.colors.sidebar.border }}
      >
        <div className={`mb-5 flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-3 px-1'}`}>
          <div className={`flex min-w-0 items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
            <div
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[16px] text-xl font-bold"
              style={{ background: `linear-gradient(135deg, ${theme.colors.gold.default}, ${theme.colors.primary.default})`, color: theme.colors.textPrimary }}
            >
              N
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-lg font-semibold tracking-[0.08em]">NUX</div>
                <div className="truncate text-[11px] uppercase tracking-[0.24em]" style={{ color: theme.colors.textMuted }}>
                  AI Research Terminal
                </div>
              </div>
            )}
          </div>

          {variant === 'mobile' && (
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-[14px] border transition-colors hover:bg-white/5"
              style={{ borderColor: theme.colors.borderSubtle, color: theme.colors.textSecondary }}
              aria-label={t(language, 'common.close')}
              title={t(language, 'common.close')}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className={`min-h-0 flex-1 overflow-y-auto ${collapsed ? 'space-y-2' : 'space-y-1.5'}`}>
          {navItems.map((item) => {
            const active = currentView === item.view;
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                onClick={() => handleChangeView(item.view)}
                className={`flex w-full items-center rounded-[16px] text-left text-sm font-medium transition-all ${
                  collapsed ? 'h-11 justify-center px-0' : 'gap-3 px-4 py-3'
                }`}
                style={{
                  backgroundColor: active ? theme.colors.sidebar.active : 'transparent',
                  color: active ? theme.colors.textPrimary : theme.colors.sidebar.text,
                  boxShadow: active ? theme.colors.shadowGlow : 'none',
                  border: active ? `1px solid ${theme.colors.sidebar.activeBorder}` : '1px solid transparent',
                }}
                title={t(language, item.labelKey)}
                aria-label={t(language, item.labelKey)}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">{t(language, item.labelKey)}</span>}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
          className={`mt-5 hidden items-center rounded-[16px] border text-sm font-medium transition-colors hover:bg-white/5 lg:flex ${
            collapsed ? 'h-11 justify-center px-0' : 'gap-3 px-4 py-3'
          }`}
          style={{ borderColor: theme.colors.borderSubtle, color: theme.colors.textSecondary }}
          title={collapsed ? t(language, 'common.expandSidebar') : t(language, 'common.collapseSidebar')}
          aria-label={collapsed ? t(language, 'common.expandSidebar') : t(language, 'common.collapseSidebar')}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && <span>{t(language, 'common.collapseSidebar')}</span>}
        </button>

        {!collapsed && (
          <div
            className="mt-5 rounded-[20px] border p-4"
            style={{ borderColor: theme.colors.borderSubtle, backgroundColor: theme.colors.cardAltBg }}
          >
            <div className="text-sm" style={{ color: theme.colors.textMuted }}>
              {t(language, 'overview.riskOverview')}
            </div>
            <div className="mt-2 text-2xl font-semibold" style={{ color: theme.colors.textPrimary }}>
              42
            </div>
            <div className="mt-1 text-sm" style={{ color: theme.colors.warn }}>
              {t(language, 'overview.riskStatus')}
            </div>
          </div>
        )}
      </aside>
    );
  };

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{
        background: `radial-gradient(circle at top left, ${theme.colors.primary.muted}, transparent 24%), ${theme.colors.appBg}`,
        color: theme.colors.textPrimary,
      }}
    >
      <div className="hidden lg:block">{renderSidebar('desktop')}</div>

      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label={t(language, 'common.close')}
          />
          <div className="relative h-full shadow-2xl shadow-black/40">
            {renderSidebar('mobile')}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
          <div className="mx-auto flex w-full max-w-[1920px] flex-col gap-5 md:gap-6">
            <TopBar
              language={language}
              onToggleLanguage={onToggleLanguage}
              onToggleSidebar={handleToggleSidebar}
              showSidebarToggle
              isSidebarCollapsed={isSidebarCollapsed}
            />
            <div className="min-h-0">{children}</div>
          </div>
        </div>
        {footer}
      </div>
    </div>
  );
};

export default AppShell;
