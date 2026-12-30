import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  LogOut,
  Menu,
  X,
  UserCircle,
  Globe,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import NotificationBell from '../components/NotificationBell';
import ProfileModal from '../components/ProfileModal';

export default function DashboardLayout({ title, navItems = [], activeTab, onTabChange, children }) {
  const { user, logout } = useAuth();
  const { lang, changeLanguage } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleBadgeMap = {
    citizen: 'User Relief Portal',
    volunteer: 'Volunteer Portal',
    ngo: 'NGO Relief Portal',
    admin: 'Admin Command Center',
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* White Background Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white text-slate-800 border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center shadow-sm">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900 block leading-none">RescueNet</span>
              <span className="text-[11px] font-medium text-blue-900">{roleBadgeMap[user?.role] || 'Dashboard'}</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {Icon && <Icon className="w-4 h-4 shrink-0" />}
                <span className="truncate">{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className={`ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-white/20 text-white' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1 bg-white">
          <Link
            to="/"
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100 transition"
          >
            <Home className="w-4 h-4" />
            <span>Public Home</span>
          </Link>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <UserCircle className="w-4 h-4" />
            <span className="truncate">{user?.name}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">{title}</h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Signed in as <span className="font-semibold text-blue-900">{user?.name}</span> (
                {user?.role === 'citizen' ? 'USER' : user?.role?.toUpperCase()})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
              <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
              <button
                type="button"
                onClick={() => changeLanguage('en')}
                className={`px-2 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'en' ? 'bg-blue-900 text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('ta')}
                className={`px-2 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'ta' ? 'bg-blue-900 text-white' : 'text-slate-600'
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('hi')}
                className={`px-2 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'hi' ? 'bg-blue-900 text-white' : 'text-slate-600'
                }`}
              >
                हिंदी
              </button>
            </div>

            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto bg-white">{children}</main>
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
