import React, { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import { useAuth } from '../context/AuthContext';
import { Moon, Sun, UserRound } from 'lucide-react';
import NotificationDropdown from '../components/common/NotificationDropdown';
import { useTheme } from '../hooks/useTheme';
import GlobalSearch from '../components/common/GlobalSearch';
import { TourProvider } from '../tour/TourContext';
import TourMenuButton from '../tour/TourMenuButton';
import { getAvatarUrl } from '../utils/profileData';

const roleLabels = { 
  MEMBER: 'Thành viên', 
  SYSTEM_ADMIN: 'Quản trị hệ thống', 
  REGULATION_MANAGER: 'Quản lý quy chế' 
};

export default function MainLayout() {
  return (
    <TourProvider>
      <MainLayoutContent />
    </TourProvider>
  );
}

function MainLayoutContent() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  useEffect(() => { 
    window.scrollTo(0, 0); 
  }, [pathname]);

  return (
    <div className="vault-shell min-h-screen bg-[#f3f6f9] dark:bg-[#0f172a] text-slate-800 dark:text-slate-100 transition-colors duration-200">
      {/* Sidebar (Desktop Floating Capsule Dock + Mobile Bottom Nav) */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="lg:pl-[272px] pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-10 transition-all duration-200">
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto">
          {user && (
            <div aria-label="Tài khoản đang đăng nhập" className="workspace-topbar">
              <div className="min-w-0 flex-1 max-w-lg" data-tour="topbar-search">
                <GlobalSearch />
              </div>
              <div className="workspace-topbar-actions" data-tour="topbar-actions">
                <NotificationDropdown />
                <TourMenuButton />
                <button 
                  type="button" 
                  className="workspace-icon-button" 
                  onClick={toggleTheme} 
                  aria-label={theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
                >
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <Link to="/me/profile" className="workspace-user">
                  <span className="workspace-avatar">
                    {(user.avatarStorageKey || user.avatar_storage_key) ? (
                      <img
                        src={getAvatarUrl(user.avatarStorageKey || user.avatar_storage_key)}
                        alt={user.fullName || 'Ảnh đại diện'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound size={18} />
                    )}
                  </span>
                  <span>
                    <strong>{user.fullName || user.email}</strong>
                    <small>
                      {(() => {
                        const globalRoleCodes = (user.roles || []).map(r => (typeof r === 'string' ? r : r.code)).filter(c => c && c !== 'MEMBER');
                        const managedOrgs = [...new Set((user.orgGrants || []).map(g => g.organization_name).filter(Boolean))];
                        const labels = [
                          ...globalRoleCodes.map(c => roleLabels[c] || c),
                          ...managedOrgs.map(name => `Quản lý ${name}`),
                        ];
                        return labels.join(' · ') || 'Thành viên';
                      })()}
                    </small>
                  </span>
                </Link>
              </div>
            </div>
          )}
          
          <Suspense fallback={<div className="p-8 text-center text-slate-500">Đang mở trang…</div>}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
