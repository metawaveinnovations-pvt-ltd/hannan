import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  LogOut,
  Menu,
  Shield,
  X,
  type LucideIcon,
} from 'lucide-react';
import { IdhBrandMark } from '../IdhBrandMark';
import { usePortalAuth } from '../../context/PortalAuthContext';

export interface PortalNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface PortalLayoutProps {
  portalTitle: string;
  portalSubtitle: string;
  navItems: PortalNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  unreadCount?: number;
  onOpenAnnouncements?: () => void;
  children: ReactNode;
}

type InfoModalType = 'help' | 'privacy' | 'terms' | null;

export function PortalLayout({
  portalTitle,
  portalSubtitle,
  navItems,
  activeTab,
  onSelectTab,
  unreadCount = 0,
  onOpenAnnouncements,
  children,
}: PortalLayoutProps) {
  const { user, settings, logout } = usePortalAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [pktNow, setPktNow] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-PK', {
          timeZone: 'Asia/Karachi',
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(new Date());
        setPktNow(`${formatted} PKT`);
      } catch {
        setPktNow('PKT (UTC+5)');
      }
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  const activeNav = navItems.find((n) => n.id === activeTab);

  async function handleLogout() {
    await logout();
    navigate('/portal', { replace: true });
  }

  return (
    <div className="min-h-screen flex bg-[#F5F5F3] text-[#080808]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#080808] text-white border-r border-white/10 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-white/10 bg-[#080808]">
          <Link
            to="/"
            className="flex items-center gap-2.5 min-w-0 overflow-hidden"
            title="Return to IDH Public Website"
          >
            <IdhBrandMark variant="light" className="h-8 w-8 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-display text-sm font-bold tracking-tight text-white truncate">
                  IDH Portal
                </p>
                <p className="text-[11px] font-medium text-[#B8B8B5] truncate">
                  {portalTitle}
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#B8B8B5] hover:bg-white/10 hover:text-white transition-colors shrink-0"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#414340] text-white shadow-sm'
                    : 'text-[#B8B8B5] hover:bg-white/[0.08] hover:text-white'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="flex-1 text-left truncate">{item.label}</span>
                )}
                {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-md bg-white px-1.5 text-[11px] font-bold text-[#080808] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-white/10 bg-[#080808] space-y-2">
          {!collapsed && user && (
            <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-white/[0.05]">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover border border-white/20 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#414340] flex items-center justify-center text-xs font-bold text-white shrink-0">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {user.fullName}
                </p>
                <p className="text-[11px] text-[#B8B8B5] truncate">
                  {user.studentCode || user.facultyCode || user.username}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-red-500/20 hover:text-red-200 transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Sign out"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#080808]/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#080808] text-white shadow-2xl">
            <div className="flex h-16 items-center justify-between px-4 border-b border-white/10 bg-[#080808]">
              <div className="flex items-center gap-2.5">
                <IdhBrandMark variant="light" className="h-8 w-8" />
                <div>
                  <p className="font-display text-sm font-bold text-white">
                    IDH Portal
                  </p>
                  <p className="text-[11px] text-[#B8B8B5]">{portalTitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[#B8B8B5] hover:bg-white/10"
                aria-label="Close portal menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#414340] text-white'
                        : 'text-[#B8B8B5] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#080808] tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="p-3 border-t border-white/10 bg-[#080808]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Portal Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#B8B8B5]/60 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#B8B8B5]/60 text-[#080808] hover:bg-[#F5F5F3]"
              aria-label="Open navigation drawer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-[#414340]">
                <span className="truncate">{portalSubtitle}</span>
                <span>/</span>
                <span className="text-[#414340] font-semibold truncate">
                  {activeNav?.label || 'Dashboard'}
                </span>
              </div>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#080808] truncate">
                {activeNav?.label || portalTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {pktNow && (
              <div className="hidden md:flex items-center gap-1.5 rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 px-3 py-1.5 text-xs font-semibold text-[#080808] tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#414340]" />
                <span>{pktNow}</span>
              </div>
            )}

            {onOpenAnnouncements && (
              <button
                type="button"
                onClick={onOpenAnnouncements}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8B8B5]/60 bg-white text-[#080808] hover:bg-[#F5F5F3] transition-colors"
                title="View Announcements"
                aria-label="View Announcements"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#080808] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#B8B8B5]/60 bg-white px-3 py-1.5 text-xs font-semibold text-[#080808] hover:bg-[#F5F5F3] transition-colors"
            >
              <span>Public Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#414340] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Active Portal Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Minimal Portal Footer (Section 6) */}
        <footer className="border-t border-[#B8B8B5]/60 bg-white px-4 sm:px-6 py-4">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#414340]">
            <p className="font-medium text-[#080808]">
              © 2026 Innovative Design Hub. All Rights Reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onSelectTab('overview')}
                className="hover:text-[#080808] font-medium transition-colors"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('schedule')}
                className="hover:text-[#080808] font-medium transition-colors"
              >
                Schedule
              </button>
              <Link
                to="/"
                className="hover:text-[#080808] font-medium transition-colors"
              >
                IDH Home
              </Link>
              <button
                type="button"
                onClick={() => setInfoModal('help')}
                className="hover:text-[#080808] font-medium transition-colors"
              >
                Help / Support
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('privacy')}
                className="hover:text-[#080808] font-medium transition-colors"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('terms')}
                className="hover:text-[#080808] font-medium transition-colors"
              >
                Terms & Conditions
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Portal Footer Info Modal */}
      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#080808] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                {infoModal === 'help' ? (
                  <HelpCircle className="h-5 w-5 text-[#B8B8B5]" />
                ) : (
                  <Shield className="h-5 w-5 text-[#B8B8B5]" />
                )}
                <h3 className="font-display text-base font-bold">
                  {infoModal === 'help' && 'IDH Portal Help & Support'}
                  {infoModal === 'privacy' && 'Privacy Policy — IDH Academy Portal'}
                  {infoModal === 'terms' && 'Terms & Conditions — IDH Academy Portal'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm text-[#080808] leading-relaxed">
              {infoModal === 'help' && (
                <>
                  <p>
                    Need assistance with your schedule, attendance, assignments, or
                    portal credentials? Reach out to the Innovative Design Hub
                    administration team during PKT academic hours:
                  </p>
                  <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3.5 space-y-1 text-xs">
                    <p>
                      <strong className="text-[#080808]">Primary Support:</strong>{' '}
                      {settings.support_phone_primary || '03103816085'}
                    </p>
                    <p>
                      <strong className="text-[#080808]">Admissions & Academic Desk:</strong>{' '}
                      {settings.support_phone_secondary || '0316 3042347'}
                    </p>
                    <p>
                      <strong className="text-[#080808]">Timezone Standard:</strong>{' '}
                      {settings.timezone_label || 'Pakistan Standard Time (PKT, UTC+5)'}
                    </p>
                  </div>
                </>
              )}
              {infoModal === 'privacy' && (
                <p>
                  Innovative Design Hub (IDH) collects and processes student and
                  faculty academic records solely for course instruction, class
                  scheduling, attendance tracking, assessments, and academic
                  communication. Portal access is strictly role-restricted and
                  authenticated on the server.
                </p>
              )}
              {infoModal === 'terms' && (
                <p>
                  Portal accounts are issued strictly for authorized Innovative
                  Design Hub students, faculty members, and administrators. Users
                  must protect their credentials, respect academic integrity across
                  assignments and assessments, and refrain from sharing private
                  class links or study materials outside enrolled cohorts.
                </p>
              )}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
