import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { driver } from 'driver.js';
import { Compass, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  PAGE_TOUR_LABELS,
  PAGE_TOURS,
  getDemoFlowSteps,
  getOverviewSteps,
  resolvePageTourKey,
} from './tourSteps';
import {
  dismissFirstTimePrompt,
  markOverviewDone,
  markPageSeen,
  resetTourState,
  shouldPromptFirstTimeTour,
} from './tourStorage';
import './tour.css';

const TourContext = createContext(null);

function isElementVisible(selector) {
  if (!selector) return false;
  const el = document.querySelector(selector);
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function waitForElement(selector, timeoutMs = 2500) {
  return new Promise(resolve => {
    if (!selector || isElementVisible(selector)) {
      resolve(true);
      return;
    }
    const deadline = Date.now() + timeoutMs;
    const check = () => {
      if (isElementVisible(selector) || Date.now() >= deadline) {
        resolve(isElementVisible(selector));
        return;
      }
      window.requestAnimationFrame(() => window.setTimeout(check, 60));
    };
    check();
  });
}

function normalizeStepForViewport(step, isMobile) {
  if (!isMobile || !step?.popover) return step;
  const side = step.popover.side;
  const mobileSide = side === 'left' || side === 'right' ? 'bottom' : side;
  return {
    ...step,
    popover: {
      ...step.popover,
      ...(mobileSide ? { side: mobileSide } : {}),
      align: 'center',
    },
  };
}

function createDriverConfig(extra = {}) {
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
  const userOnPopoverRender = extra.onPopoverRender;
  return {
    showProgress: true,
    animate: true,
    allowClose: true,
    overlayOpacity: 0.62,
    stagePadding: isMobile ? 4 : 8,
    stageRadius: 16,
    popoverClass: 'lhu-tour-popover',
    nextBtnText: 'Tiếp theo',
    prevBtnText: 'Quay lại',
    doneBtnText: 'Hoàn tất',
    progressText: 'Bước {{current}} / {{total}}',
    ...extra,
    onPopoverRender: (popover, opts) => {
      if (userOnPopoverRender) userOnPopoverRender(popover, opts);
      if (!isMobile || !popover?.wrapper) return;
      window.requestAnimationFrame(() => {
        const wrapper = popover.wrapper;
        if (!wrapper) return;
        const nav = document.querySelector('[data-tour="nav-mobile"]');
        const safeBottom = nav ? nav.getBoundingClientRect().top - 12 : window.innerHeight - 92;
        const rect = wrapper.getBoundingClientRect();
        if (rect.bottom > safeBottom) {
          const shift = rect.bottom - safeBottom;
          const currentTop = parseFloat(wrapper.style.top || '0') || rect.top;
          wrapper.style.top = `${Math.max(12, currentTop - shift)}px`;
        }
      });
    },
  };
}

export function TourProvider({ children }) {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const driverRef = useRef(null);
  const demoNavigatingRef = useRef(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  const destroyActiveDriver = useCallback(() => {
    if (driverRef.current) {
      try {
        driverRef.current.destroy();
      } catch {
        // Ignore cleanup errors
      }
      driverRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (demoNavigatingRef.current) return;
    destroyActiveDriver();
  }, [location.pathname, location.search, destroyActiveDriver]);

  useEffect(() => () => destroyActiveDriver(), [destroyActiveDriver]);

  // Tự động mời xem hướng dẫn nếu tài khoản vào Trang chủ lần đầu
  useEffect(() => {
    if (!user?.id) return undefined;
    if (location.pathname !== '/me/dashboard') return undefined;
    if (!shouldPromptFirstTimeTour(user.id)) return undefined;

    const timer = window.setTimeout(() => {
      setWelcomeOpen(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [user?.id, location.pathname]);

  const getCurrentPageInfo = useCallback(() => {
    const scopeEl = document.querySelector('[data-discovery-scope]');
    const discoveryScope = scopeEl?.getAttribute('data-discovery-scope') || undefined;
    const key = resolvePageTourKey(location.pathname, location.search, { discoveryScope });
    return { key, label: PAGE_TOUR_LABELS[key] || 'Trang hiện tại' };
  }, [location.pathname, location.search]);

  const startOverviewTour = useCallback(async () => {
    setWelcomeOpen(false);
    destroyActiveDriver();
    if (location.pathname !== '/me/dashboard') {
      navigate('/me/dashboard');
    }
    await waitForElement('[data-tour="dash-summary"]', 2500);

    const isMobile = window.matchMedia('(max-width: 1023px)').matches;
    const isAdmin = hasRole('SYSTEM_ADMIN');
    const rawSteps = getOverviewSteps({ isAdmin, isMobile });
    const steps = rawSteps
      .filter(step => !step.element || isElementVisible(step.element))
      .map(step => normalizeStepForViewport(step, isMobile));

    const instance = driver(
      createDriverConfig({
        steps,
        onDestroyed: () => {
          if (user?.id) markOverviewDone(user.id);
          driverRef.current = null;
        },
      })
    );
    driverRef.current = instance;
    instance.drive();
  }, [destroyActiveDriver, hasRole, location.pathname, navigate, user?.id]);

  const startCurrentPageTour = useCallback(() => {
    setWelcomeOpen(false);
    destroyActiveDriver();
    const isMobile = window.matchMedia('(max-width: 1023px)').matches;
    const { key, label } = getCurrentPageInfo();
    const rawSteps = PAGE_TOURS[key] || [];
    const steps = rawSteps
      .map(step => {
        if (!step.element || isElementVisible(step.element)) return step;
        if (step.fallbackElement && isElementVisible(step.fallbackElement)) {
          return { ...step, element: step.fallbackElement };
        }
        return null;
      })
      .filter(Boolean)
      .map(step => normalizeStepForViewport(step, isMobile));

    const finalSteps = steps.length
      ? steps
      : [
          {
            popover: {
              title: label,
              description: 'Màn hình hiện tại chưa có dữ liệu hoặc vùng hướng dẫn đang thu gọn.',
            },
          },
        ];

    const instance = driver(
      createDriverConfig({
        steps: finalSteps,
        onDestroyed: () => {
          if (user?.id) markPageSeen(user.id, key);
          driverRef.current = null;
        },
      })
    );
    driverRef.current = instance;
    instance.drive();
  }, [destroyActiveDriver, getCurrentPageInfo, user?.id]);

  const startDemoTour = useCallback(async () => {
    setWelcomeOpen(false);
    destroyActiveDriver();

    const canCheckOrg = Boolean(
      hasRole('SYSTEM_ADMIN') || (user?.orgGrants || []).some(g => g.permission_code === 'ASSESSMENTS_RUN')
    );
    const flow = getDemoFlowSteps({ canCheckOrg });

    const goToStep = async (instance, targetIndex) => {
      if (targetIndex < 0 || targetIndex >= flow.length) {
        demoNavigatingRef.current = false;
        instance.destroy();
        return;
      }
      const stepSpec = flow[targetIndex];
      demoNavigatingRef.current = true;
      navigate(stepSpec.route);
      await waitForElement(stepSpec.element, 2600);
      const activeSelector = isElementVisible(stepSpec.element)
        ? stepSpec.element
        : isElementVisible(stepSpec.fallbackElement)
          ? stepSpec.fallbackElement
          : undefined;
      if (activeSelector) {
        stepSpec.element = activeSelector;
      } else {
        delete stepSpec.element;
      }
      demoNavigatingRef.current = false;
      instance.moveTo(targetIndex);
    };

    demoNavigatingRef.current = true;
    navigate(flow[0].route);
    await waitForElement(flow[0].element, 2600);
    demoNavigatingRef.current = false;

    const instance = driver(
      createDriverConfig({
        steps: flow.map((step, idx) => ({
          element: isElementVisible(step.element) ? step.element : undefined,
          popover: {
            ...step.popover,
            onNextClick: () => {
              if (idx >= flow.length - 1) {
                instance.destroy();
              } else {
                goToStep(instance, idx + 1);
              }
            },
            onPrevClick: () => {
              if (idx > 0) {
                goToStep(instance, idx - 1);
              }
            },
          },
        })),
        onDestroyed: () => {
          demoNavigatingRef.current = false;
          if (user?.id) markOverviewDone(user.id);
          driverRef.current = null;
        },
      })
    );
    driverRef.current = instance;
    instance.drive(0);
  }, [destroyActiveDriver, hasRole, navigate, user?.id, user?.orgGrants]);

  const dismissWelcome = useCallback(() => {
    if (user?.id) dismissFirstTimePrompt(user.id);
    setWelcomeOpen(false);
  }, [user?.id]);

  const resetAndShowWelcome = useCallback(() => {
    destroyActiveDriver();
    if (user?.id) resetTourState(user.id);
    if (location.pathname !== '/me/dashboard') {
      navigate('/me/dashboard');
    }
    setWelcomeOpen(true);
  }, [destroyActiveDriver, location.pathname, navigate, user?.id]);

  const value = {
    startOverviewTour,
    startCurrentPageTour,
    startDemoTour,
    resetAndShowWelcome,
    getCurrentPageInfo,
  };

  return (
    <TourContext.Provider value={value}>
      {children}
      {welcomeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lhu-welcome-tour-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#eaf1fb] text-[#154696] dark:bg-blue-950 dark:text-blue-300">
                <Compass size={22} />
              </div>
              <button
                type="button"
                onClick={dismissWelcome}
                aria-label="Đóng lời chào"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            <h2 id="lhu-welcome-tour-title" className="mt-4 text-lg font-extrabold text-[#154696] dark:text-blue-300">
              Chào mừng bạn đến với LHU Vault!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Bạn muốn xem nhanh hướng dẫn các khu vực trên Trang chủ hay đi một vòng toàn bộ quy trình từ nhập minh chứng đến đối chiếu quy chế &amp; xuất CV?
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={startDemoTour}
                className="soft-btn-primary w-full justify-center"
              >
                <Sparkles size={15} className="text-amber-300" />
                <span>Khám phá toàn hệ thống (7 bước)</span>
              </button>
              <button
                type="button"
                onClick={startOverviewTour}
                className="soft-btn-secondary w-full justify-center"
              >
                Bắt đầu hướng dẫn Trang chủ (~1 phút)
              </button>
              <button
                type="button"
                onClick={dismissWelcome}
                className="mt-1 rounded-xl py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Để sau (có thể mở lại ở nút ? trên thanh công cụ)
              </button>
            </div>
          </div>
        </div>
      )}
    </TourContext.Provider>
  );
}

export function useTour() {
  return useContext(TourContext);
}
