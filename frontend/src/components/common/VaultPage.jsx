import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Award, BookOpen } from 'lucide-react';

const pageLinks = {
  'Hồ sơ & CV': ['/achievements', 'Kho thành tích', Award],
  'Hồ sơ cá nhân': ['/me/profile?tab=cv', 'Thiết kế CV', Sparkles],
  'Đối chiếu quy chế': ['/regulations', 'Xem kho quy chế', BookOpen],
  'Mục tiêu': ['/me/ai-forecast', 'Đối chiếu quy chế', Sparkles],
  'Kho quy chế': ['/me/ai-forecast', 'Đối chiếu quy chế', Sparkles],
  'CV cá nhân': ['/achievements', 'Kho thành tích', Award],
  'Tổng quan cá nhân': ['/achievements', 'Kho thành tích', Award],
};

export function Page({ title, description, children, actions }) {
  const linkInfo = pageLinks[title];
  const LinkIcon = linkInfo?.[2] || ArrowRight;

  return (
    <main className="vault-page" data-page={title}>
      <header className="vault-page-header">
        <div>
          <h1>{title}</h1>
          {description && <p className="vault-page-description">{description}</p>}
        </div>
        <div className="vault-page-actions">
          {linkInfo && (
            <Link
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 text-brand-700 border border-blue-200/80 hover:bg-blue-100 hover:border-blue-300 transition-all shadow-sm shadow-brand-700/5 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800"
              to={linkInfo[0]}
            >
              <LinkIcon size={14} className="text-brand-600 dark:text-blue-400" />
              <span>{linkInfo[1]}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          )}
          {actions}
        </div>
      </header>
      <div className="vault-content">{children}</div>
    </main>
  );
}
