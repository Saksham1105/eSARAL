import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Microscope,
  LayoutDashboard,
  Upload,
  History,
  MessageSquareHeart,
  User,
  Menu,
  X,
  Building2,
  Users,
  ShieldCheck,
  ClipboardList,
  LogOut,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import AccessibilityControls from './AccessibilityControls.jsx';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useAccessibility();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPublicPage =
    location.pathname === '/' ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/hospital/login' ||
    location.pathname === '/hospital/register' ||
    location.pathname === '/admin/login' ||
    location.pathname === '/privacy-policy' ||
    location.pathname === '/terms';

  const role = user?.role || 'USER';

  const patientLinks = [
    { to: '/dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    { to: '/upload', label: t('navUpload'), icon: Upload },
    { to: '/history', label: t('navHistory'), icon: History },
    { to: '/assistant', label: t('navAssistant'), icon: MessageSquareHeart },
    { to: '/profile', label: t('navProfile'), icon: User },
  ];

  const hospitalLinks = [
    { to: '/hospital/dashboard', label: 'Hospital Overview', icon: LayoutDashboard },
    { to: '/hospital/patients', label: 'Patients', icon: Users },
    { to: '/hospital/audit-logs', label: 'Audit Logs', icon: ClipboardList },
    { to: '/hospital/profile', label: 'Hospital Profile', icon: Building2 },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', label: 'Admin Overview', icon: LayoutDashboard },
    { to: '/admin/hospitals', label: 'Hospitals', icon: Building2 },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
  ];

  const navLinks = isPublicPage
    ? [
        { to: '/login', label: 'Patient Login', icon: User },
        { to: '/hospital/login', label: 'Hospital Login', icon: Building2 },
        { to: '/admin/login', label: 'Admin Login', icon: ShieldCheck },
      ]
    : role === 'SUPER_ADMIN'
      ? adminLinks
      : role === 'HOSPITAL'
        ? hospitalLinks
        : patientLinks;

  const handleLogout = async () => {
    navigate('/', { replace: true });
    await logout();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1F33]/95 text-white shadow-md backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="lab-pulse-glow flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677C8] to-[#14B8A6] text-white shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
            <Microscope className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-white">eSaral</span>
            {!isPublicPage && user?.isGuest && (
              <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-200">
                DEMO GUEST MODE
              </span>
            )}
            {!isPublicPage && !user?.isGuest && (
              <span className="hidden rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#DFF6F7] xl:inline-block">
                {role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : role === 'HOSPITAL' ? 'HOSPITAL' : 'PATIENT'}
              </span>
            )}
          </div>
        </Link>

        {/* Desktop Navigation + Accessibility Controls */}
        <div className="hidden items-center gap-2 lg:flex">
          <nav className="flex items-center gap-1">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`group relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-all duration-200 xl:px-3 xl:text-sm ${
                    active
                      ? 'bg-gradient-to-r from-[#1677C8]/30 to-[#14B8A6]/25 text-[#DFF6F7] shadow-[inset_0_0_0_1px_rgba(20,184,166,0.4)]'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      active ? 'text-[#14B8A6]' : 'text-slate-400 group-hover:text-[#14B8A6]'
                    }`}
                  />
                  <span className="whitespace-nowrap">{label}</span>
                </Link>
              );
            })}
          </nav>

          {!isPublicPage && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/15"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5 text-[#14B8A6]" />
              <span>{user?.isGuest ? 'Exit Demo' : 'Logout'}</span>
            </button>
          )}

          <div className="ml-1 border-l border-white/15 pl-2.5">
            <AccessibilityControls />
          </div>
        </div>

        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0B1F33] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active ? 'bg-[#14B8A6]/20 text-[#DFF6F7]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#14B8A6]" />
                  {label}
                </Link>
              );
            })}
            {!isPublicPage && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="mt-1 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-300 hover:bg-white/10"
              >
                <LogOut className="h-4 w-4 text-[#14B8A6]" />
                {user?.isGuest ? 'Exit Demo Guest' : 'Logout'}
              </button>
            )}
            <div className="mt-2 border-t border-white/10 pt-2">
              <AccessibilityControls compact />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
