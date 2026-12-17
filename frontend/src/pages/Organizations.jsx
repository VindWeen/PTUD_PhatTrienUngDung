import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/common/VaultDialog';
import VaultTabs from '../components/common/VaultTabs';
import {
  ArrowRight,
  ArrowUpRight,
  Plus,
  X,
  Pencil,
  Trash2,
  Network,
  CornerDownRight,
  Building2,
  ChevronRight,
  ArrowUp,
} from 'lucide-react';
import { api, array } from '../services/vaultApi';
import { useLoad } from '../hooks/useLoad';
import { Page } from '../components/common/VaultPage';
import {
  ErrorMessage,
  Field,
  Empty,
  Load,
  Item,
  StatusBadge,
  SkeletonBlock,
  displayLabel,
} from '../components/common/VaultPrimitives';
import { input, button, secondary, panel } from '../components/common/vaultStyles';
import {
  filterJoinableOrganizations,
  filterCandidateParents,
  filterCandidateChildren,
  getOrganizationPath,
} from './organizationJoin';

/* =====================================================================
   Cơ cấu tổ chức trực quan (Mở sẵn & bấm chuyển đơn vị trực tiếp)
   ===================================================================== */
function OrgHierarchyTree({ org, parentOrg, childUnits, onOpenOrganization, onAddChild }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/50 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Network size={16} className="text-brand-600 dark:text-blue-400" aria-hidden="true" />
          <span>Cơ cấu phân tầng tổ chức</span>
        </h3>
        {onAddChild && (
          <button
            type="button"
            className={secondary + ' !min-h-9 !px-3 !py-1.5 !text-xs'}
            onClick={onAddChild}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Thêm đơn vị trực thuộc</span>
          </button>
        )}
      </div>

      <div className="space-y-2 text-xs">
        {parentOrg && (
          <button
            type="button"
            onClick={() => onOpenOrganization(parentOrg.id)}
            className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-left text-slate-700 hover:border-brand-600/50 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-blue-400/60 dark:hover:text-blue-200 transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 shrink-0 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                <ArrowUp size={12} aria-hidden="true" />
              </span>
              <span className="truncate">
                Cấp trên: <strong className="font-semibold">{parentOrg.name}</strong>
              </span>
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold">
                {displayLabel(parentOrg.organization_type)}
              </span>
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-brand-600 dark:text-blue-300">
              Mở <ArrowUpRight size={13} aria-hidden="true" />
            </span>
          </button>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-600/30 border-l-4 border-l-[#154696] bg-white px-3 py-2.5 dark:border-blue-500/40 dark:border-l-blue-400 dark:bg-slate-800">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#154696] dark:bg-blue-400 shrink-0" />
            <strong className="text-sm font-bold text-brand-700 dark:text-blue-200 truncate">{org.name}</strong>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-brand-700 border border-blue-200/80 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800 text-[11px] font-semibold">
              Đang xem · {displayLabel(org.organization_type)}
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{org.code}</span>
        </div>

        <div className="pl-3 sm:pl-5 pt-1 border-l-2 border-slate-200 dark:border-slate-700 ml-2 space-y-2">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block uppercase tracking-wider">
            Đơn vị trực thuộc ({childUnits.length})
          </span>
          {childUnits.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic py-1">
              Chưa có đơn vị trực thuộc nào.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {childUnits.map(child => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onOpenOrganization(child.id)}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:border-[#154696] hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-blue-400 dark:hover:bg-blue-950/30 transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <CornerDownRight size={13} className="text-slate-400 group-hover:text-brand-600 dark:group-hover:text-blue-300 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-semibold text-slate-800 dark:text-slate-100 group-hover:text-brand-700 dark:group-hover:text-blue-200 truncate">
                        {child.name}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {displayLabel(child.organization_type)} · {child.code}
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={14} className="shrink-0 text-slate-400 group-hover:text-brand-600 dark:group-hover:text-blue-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   Trang Tổ chức
   ===================================================================== */
export function Organizations() {
  const state = useLoad('/organizations');
  const invites = useLoad('/me/invitations');
  const profile = useLoad('/me/profile');
  const applications = useLoad('/me/join-requests');
  const { hasRole } = useAuth();
  const admin = hasRole('SYSTEM_ADMIN');

  const [detailParams, setDetailParams] = useSearchParams();
  const selected = detailParams.get('organization') ? Number(detailParams.get('organization')) : null;
  const setSelected = useCallback(
    id => setDetailParams(id ? { organization: String(id) } : {}),
    [setDetailParams]
  );

  const [showApplications, setShowApplications] = useState(false);
  const [joinOrg, setJoinOrg] = useState('');
  const [joinReason, setJoinReason] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showInvites, setShowInvites] = useState(false);
  const [error, setError] = useState(null);

  // Create organization form
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [codeTouched, setCodeTouched] = useState(false);
  const [type, setType] = useState('TEAM');
  const [parent, setParent] = useState('');
  const [managerEmail, setManagerEmail] = useState('');

  const allOrgs = useMemo(() => array(state.data), [state.data]);
  const membership = useMemo(() => profile.data?.memberships || [], [profile.data]);
  const grants = useMemo(() => profile.data?.orgGrants || [], [profile.data]);

  const permitted = useCallback(
    (id, permission) => {
      if (admin) return true;
      return grants.some(grant => {
        if (grant.permission_code !== permission) return false;
        if (String(grant.organization_id) === String(id)) return true;
        if (!grant.include_descendants) return false;
        let cursor = allOrgs.find(org => String(org.id) === String(id));
        const seen = new Set();
        while (cursor?.parent_id && !seen.has(cursor.id)) {
          seen.add(cursor.id);
          if (String(cursor.parent_id) === String(grant.organization_id)) return true;
          cursor = allOrgs.find(org => String(org.id) === String(cursor.parent_id));
        }
        return false;
      });
    },
    [admin, grants, allOrgs]
  );

  const mine = useMemo(
    () =>
      allOrgs.filter(
        org =>
          admin ||
          membership.some(m => String(m.organization_id) === String(org.id)) ||
          grants.some(g => String(g.organization_id) === String(org.id))
      ),
    [allOrgs, admin, membership, grants]
  );

  const joinableOrganizations = useMemo(
    () =>
      filterJoinableOrganizations({
        organizations: allOrgs,
        memberships: membership,
        orgGrants: grants,
        joinRequests: array(applications.data),
        isSystemAdmin: admin,
      }),
    [allOrgs, membership, grants, applications.data, admin]
  );

  const manageableStructureOrgs = useMemo(
    () => allOrgs.filter(org => permitted(org.id, 'STRUCTURE_MANAGE')),
    [allOrgs, permitted]
  );

  const createButtonLabel = admin
    ? 'Tạo tổ chức'
    : manageableStructureOrgs.length > 0
      ? 'Tạo đơn vị mới'
      : 'Tạo nhóm độc lập';

  const openCreateModal = useCallback(
    (defaultParentId = '') => {
      const parentVal = defaultParentId ? String(defaultParentId) : '';
      const parentOrg = allOrgs.find(o => String(o.id) === parentVal);
      setError(null);
      setName('');
      setCode('');
      setCodeTouched(false);
      setManagerEmail('');
      setParent(parentVal);
      if (parentVal) {
        setType(parentOrg?.organization_type === 'UNIVERSITY' ? 'FACULTY' : 'DEPARTMENT');
      } else {
        setType('TEAM');
      }
      setShowForm(true);
    },
    [allOrgs]
  );

  const select = useCallback(
    id => {
      setError(null);
      setSelected(id);
      if (id && typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [setSelected]
  );

  async function respond(id, accept) {
    setError(null);
    try {
      await api(`/invitations/${id}/respond`, 'POST', { accept });
      await invites.reload();
      await state.reload();
      await profile.reload();
    } catch (err) {
      setError(err);
    }
  }

  const selectedOrg = allOrgs.find(o => String(o.id) === String(selected));
  const breadcrumbPath = useMemo(
    () => (selected && selectedOrg ? getOrganizationPath(allOrgs, selected) : []),
    [allOrgs, selected, selectedOrg]
  );
  const pendingInviteCount = array(invites.data).filter(i => i.status === 'PENDING').length;

  return (
    <Page
      title="Tổ chức"
      description="Không gian của các tổ chức bạn tham gia và những đơn vị bạn được giao quản lý."
      actions={
        !selected ? (
          <div className="flex flex-wrap items-center gap-2" data-tour="orgs-actions">
            <button type="button" className={secondary} onClick={() => setShowApplications(true)}>
              Xin gia nhập
            </button>
            <button type="button" className={secondary} onClick={() => setShowInvites(true)}>
              Lời mời đến{pendingInviteCount > 0 ? ` (${pendingInviteCount})` : ''}
            </button>
            <button type="button" className={button} onClick={() => openCreateModal('')}>
              <Plus size={16} aria-hidden="true" />
              <span>{createButtonLabel}</span>
            </button>
          </div>
        ) : null
      }
    >
      <ErrorMessage error={error} />

      {/* Modal Xin gia nhập */}
      <Modal open={showApplications} onClose={() => setShowApplications(false)} title="Xin gia nhập tổ chức">
        <ErrorMessage error={error} />
        <Load state={profile}>
          <Load state={state}>
            {!joinableOrganizations.length ? (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Hiện không có tổ chức nào ngoài phạm vi của bạn để xin gia nhập.
              </p>
            ) : (
              <form
                className="space-y-3"
                onSubmit={async event => {
                  event.preventDefault();
                  setError(null);
                  try {
                    await api(
                      `/organizations/${joinOrg}/join-requests`,
                      'POST',
                      joinReason.trim() ? { reason: joinReason.trim() } : {}
                    );
                    setJoinOrg('');
                    setJoinReason('');
                    await applications.reload();
                  } catch (err) {
                    setError(err);
                  }
                }}
              >
                <Field label="Đơn vị">
                  <select className={input} required value={joinOrg} onChange={e => setJoinOrg(e.target.value)}>
                    <option value="">Chọn đơn vị</option>
                    {joinableOrganizations.map(o => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.code})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Lý do (không bắt buộc)">
                  <input className={input} maxLength={500} value={joinReason} onChange={e => setJoinReason(e.target.value)} />
                </Field>
                <button className={button} disabled={!joinOrg}>
                  Gửi yêu cầu
                </button>
              </form>
            )}
          </Load>
        </Load>
        <Load state={applications}>
          {array(applications.data).length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Yêu cầu đã gửi
              </p>
              <ul className="space-y-1.5 text-sm">
                {array(applications.data).map(r => (
                  <li key={r.id} className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">{r.organization_name}</span>
                    <StatusBadge value={r.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Load>
      </Modal>

      {/* Đường dẫn phân cấp thực tế — chỉ hiện khi đang mở chi tiết tổ chức */}
      {selected && selectedOrg && (
        <nav aria-label="Đường dẫn tổ chức" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
          <button
            type="button"
            className="rounded-lg px-2 py-1 font-medium text-brand-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-slate-800 transition-colors"
            onClick={() => select(null)}
          >
            Tổ chức
          </button>
          {breadcrumbPath.map((node, index) => {
            const isLast = index === breadcrumbPath.length - 1;
            return (
              <React.Fragment key={node.id}>
                <ChevronRight size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                {isLast ? (
                  <span aria-current="page" className="px-1.5 py-1 font-semibold text-slate-800 dark:text-slate-100">
                    {node.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="rounded-lg px-2 py-1 font-medium text-brand-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-slate-800 transition-colors"
                    onClick={() => select(node.id)}
                  >
                    {node.name}
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      {/* KHÔNG GIAN TỔ CHỨC ĐƯỢC CHỌN */}
      {selected && selectedOrg && (
        <SelectedOrganizationWorkspace
          key={selected}
          organization={selectedOrg}
          organizations={allOrgs}
          admin={admin}
          permitted={permitted}
          onBack={() => select(null)}
          onOpenOrganization={select}
          onAddChild={() => openCreateModal(selectedOrg.id)}
          onReloadAll={async () => {
            await state.reload();
            await profile.reload();
          }}
          onProfileReload={profile.reload}
        />
      )}

      {/* DANH SÁCH CÁC TỔ CHỨC CỦA BẠN */}
      {!selected && (
        <section className={panel}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Tổ chức của bạn</h2>
            {mine.length > 0 && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {mine.length} đơn vị trực tiếp
              </span>
            )}
          </div>
          <Load state={profile} variant="cards">
            <Load state={state} variant="cards">
              {!mine.length ? (
                <Empty
                  action={
                    <button type="button" className={secondary} onClick={() => setShowInvites(true)}>
                      Xem lời mời tham gia
                    </button>
                  }
                >
                  Bạn chưa tham gia tổ chức nào. Hãy kiểm tra lời mời, xin gia nhập hoặc tạo nhóm độc lập.
                </Empty>
              ) : (
                <div className="space-y-3" data-tour="orgs-list">
                  {mine.map(org => {
                    const role = membership.find(m => String(m.organization_id) === String(org.id));
                    const parentOrg = allOrgs.find(o => String(o.id) === String(org.parent_id));
                    const childUnits = allOrgs.filter(o => String(o.parent_id) === String(org.id));
                    const roleLabel = admin
                      ? 'Quản trị hệ thống'
                      : role?.title ||
                        (grants.some(g => String(g.organization_id) === String(org.id))
                          ? 'Quản lý đơn vị'
                          : 'Thành viên');

                    return (
                      <article
                        key={org.id}
                        className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                            <div className="w-11 h-11 shrink-0 rounded-xl bg-blue-50 text-brand-700 border border-blue-100 dark:bg-blue-950/70 dark:text-blue-200 dark:border-blue-900 flex items-center justify-center">
                              <Building2 size={20} aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 truncate">
                                  {org.name}
                                </h3>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                  {displayLabel(org.organization_type)}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-brand-700 dark:bg-blue-950/70 dark:text-blue-200">
                                  {roleLabel}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                <span className="font-mono">{org.code}</span>
                                {parentOrg ? ` · Cấp trên: ${parentOrg.name}` : ''}
                                {childUnits.length > 0 ? ` · ${childUnits.length} đơn vị trực thuộc` : ''}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            className={secondary + ' shrink-0'}
                            onClick={() => select(org.id)}
                          >
                            <span>Mở không gian</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </button>
                        </div>

                        {childUnits.length > 0 && (
                          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-700/80">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-2">
                              Truy cập nhanh đơn vị trực thuộc ({childUnits.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {childUnits.map(child => (
                                <button
                                  key={child.id}
                                  type="button"
                                  onClick={() => select(child.id)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#154696] hover:bg-blue-50/70 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-200 transition-colors"
                                >
                                  <CornerDownRight size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                                  <span>{child.name}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </Load>
          </Load>
        </section>
      )}

      {/* Modal Tạo tổ chức / đơn vị */}
      <Modal open={showForm} onClose={() => setShowForm(false)} title={parent ? 'Thêm đơn vị trực thuộc' : createButtonLabel}>
        <ErrorMessage error={error} />
        {!admin && !parent && (
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Bạn có thể tạo nhóm độc lập, hoặc chọn một tổ chức cha mà bạn quản lý cơ cấu để thêm đơn vị trực thuộc.
          </p>
        )}
        <form
          className="space-y-4"
          onSubmit={async e => {
            e.preventDefault();
            setError(null);
            try {
              await api('/organizations', 'POST', {
                name,
                code,
                organizationType: type,
                parentId: parent ? Number(parent) : null,
                ...(managerEmail.trim() ? { managerEmail: managerEmail.trim() } : {}),
              });
              setName('');
              setCode('');
              setCodeTouched(false);
              setManagerEmail('');
              setShowForm(false);
              await state.reload();
              await profile.reload();
            } catch (err) {
              setError(err);
            }
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Tên đơn vị">
              <input
                required
                className={input}
                value={name}
                onChange={e => {
                  const val = e.target.value;
                  const autoCode = val
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/đ/gi, 'd')
                    .toUpperCase()
                    .replace(/[^A-Z0-9]+/g, '-')
                    .replace(/^-|-$/g, '')
                    .slice(0, 32);
                  setName(val);
                  if (!codeTouched) setCode(val.trim() ? autoCode : '');
                }}
              />
            </Field>
            <Field label="Mã đơn vị (tự sinh theo tên, có thể sửa)">
              <input
                required
                className={input}
                value={code}
                onChange={e => {
                  setCode(e.target.value);
                  setCodeTouched(true);
                }}
              />
            </Field>
            <Field label="Loại">
              <select className={input} value={type} onChange={e => setType(e.target.value)}>
                {(admin
                  ? ['OTHER', 'UNIVERSITY', 'FACULTY', 'DEPARTMENT', 'CLASS', 'COMPANY', 'TEAM']
                  : parent
                    ? ['FACULTY', 'DEPARTMENT', 'CLASS', 'TEAM', 'OTHER']
                    : ['TEAM', 'OTHER']
                ).map(t => (
                  <option key={t} value={t}>
                    {displayLabel(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tổ chức cha">
              <select
                className={input}
                value={parent}
                onChange={e => {
                  setParent(e.target.value);
                  if (!admin && !e.target.value) setType('TEAM');
                }}
              >
                <option value="">Không có (đơn vị độc lập)</option>
                {manageableStructureOrgs.map(org => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </Field>
            {parent && (
              <div className="md:col-span-2">
                <Field label="Email quản lý đơn vị mới (không bắt buộc)">
                  <input className={input} type="email" value={managerEmail} onChange={e => setManagerEmail(e.target.value)} />
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Để trống để bạn quản lý trực tiếp đơn vị mới.
                  </p>
                </Field>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className={secondary} onClick={() => setShowForm(false)}>
              Hủy
            </button>
            <button className={button}>{parent ? 'Tạo đơn vị trực thuộc' : 'Tạo tổ chức'}</button>
          </div>
        </form>
      </Modal>

      {/* Modal Lời mời đến */}
      <Modal open={showInvites} onClose={() => setShowInvites(false)} title="Lời mời đến">
        <Load state={invites}>
          {!array(invites.data).length ? (
            <Empty>Chưa có lời mời. Người quản lý tổ chức có thể mời bạn bằng email tài khoản.</Empty>
          ) : (
            <div className="space-y-2.5">
              {array(invites.data).map(inv => (
                <Item key={inv.id}>
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{inv.organization_name}</strong>
                    <StatusBadge value={inv.status} />
                  </p>
                  {inv.status === 'PENDING' && (
                    <div className="mt-3 flex gap-2">
                      <button type="button" className={button} onClick={() => respond(inv.id, true)}>
                        Chấp nhận lời mời
                      </button>
                      <button type="button" className={secondary} onClick={() => respond(inv.id, false)}>
                        Từ chối
                      </button>
                    </div>
                  )}
                </Item>
              ))}
            </div>
          )}
        </Load>
      </Modal>
    </Page>
  );
}

/* =====================================================================
   Không gian làm việc chi tiết của 1 tổ chức (Keyed by organization.id)
   ===================================================================== */
function SelectedOrganizationWorkspace({
  organization,
  organizations,
  admin,
  permitted,
  onBack,
  onOpenOrganization,
  onAddChild,
  onReloadAll,
  onProfileReload,
}) {
  const organizationId = organization.id;
  const canViewMembers = permitted(organizationId, 'MEMBERS_VIEW');
  const canManageMembers = permitted(organizationId, 'MEMBERS_MANAGE');
  const canEditAccess = permitted(organizationId, 'ACCESS_MANAGE');
  const canManageStructure = permitted(organizationId, 'STRUCTURE_MANAGE');
  const canManageManagers = admin || (organization.parent_id && permitted(organization.parent_id, 'ACCESS_MANAGE'));

  const [workspaceTab, setWorkspaceTab] = useState('members');
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(canViewMembers);
  const [membersError, setMembersError] = useState(null);
  const [membersRevision, setMembersRevision] = useState(0);

  const [renameOpen, setRenameOpen] = useState(false);
  const [organizationName, setOrganizationName] = useState(organization.name);
  const [renameError, setRenameError] = useState(null);

  const [showMemberInvite, setShowMemberInvite] = useState(false);
  const [email, setEmail] = useState('');
  const [inviteFailures, setInviteFailures] = useState([]);
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviteError, setInviteError] = useState(null);

  const joinRequests = useLoad(canManageMembers ? `/organizations/${organizationId}/join-requests` : null);
  const linkRequests = useLoad(canManageStructure ? `/organizations/${organizationId}/link-requests` : null);

  useEffect(() => {
    let cancelled = false;
    if (!canViewMembers) {
      setMembers([]);
      setMembersLoading(false);
      return;
    }
    setMembersLoading(true);
    setMembersError(null);
    api(`/organizations/${organizationId}/members?includeDescendants=auto`)
      .then(value => {
        if (!cancelled) {
          setMembers(array(value));
          setMembersLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setMembers([]);
          setMembersError(err);
          setMembersLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [organizationId, canViewMembers, membersRevision]);

  const parentOrg = organizations.find(o => String(o.id) === String(organization.parent_id));
  const childUnits = organizations.filter(o => String(o.parent_id) === String(organizationId));

  const pendingJoinCount = array(joinRequests.data).filter(r => r.status === 'PENDING').length;
  const pendingLinkCount = array(linkRequests.data).filter(
    r =>
      r.status === 'PENDING' &&
      new Date(r.expires_at) > new Date() &&
      ((String(r.child_organization_id) === String(organizationId) && !r.child_consented_by_user_id) ||
        (String(r.target_parent_id) === String(organizationId) && !r.parent_consented_by_user_id))
  ).length;

  const workspaceTabs = [
    ['members', 'Thành viên'],
    ...(canManageMembers
      ? [['requests', pendingJoinCount > 0 ? `Yêu cầu gia nhập (${pendingJoinCount})` : 'Yêu cầu gia nhập']]
      : []),
    ...(canManageStructure
      ? [['structure', pendingLinkCount > 0 ? `Cơ cấu tổ chức (${pendingLinkCount})` : 'Cơ cấu tổ chức']]
      : []),
  ];
  const activeTab = workspaceTabs.some(([id]) => id === workspaceTab) ? workspaceTab : 'members';

  const refreshWorkspace = async () => {
    await onReloadAll();
    setMembersRevision(rev => rev + 1);
  };

  return (
    <section id="active-org-workspace" className={panel + ' mb-6 space-y-5'}>
      {/* Header đơn vị đang mở */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700"
        data-tour="orgs-workspace-header"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 shrink-0 rounded-2xl bg-blue-50 text-brand-700 border border-blue-100 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-900 flex items-center justify-center">
            <Building2 size={22} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {organization.name}
              </h2>
              {canManageStructure && (
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-700/70 dark:hover:text-blue-300 transition-colors"
                  aria-label="Đổi tên tổ chức"
                  title="Đổi tên tổ chức"
                  onClick={() => {
                    setOrganizationName(organization.name);
                    setRenameError(null);
                    setRenameOpen(true);
                  }}
                >
                  <Pencil size={16} aria-hidden="true" />
                </button>
              )}
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-brand-700 border border-blue-200/80 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800">
                {displayLabel(organization.organization_type)}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-mono">Mã đơn vị: {organization.code}</span>
              {parentOrg && (
                <>
                  <span>·</span>
                  <span>
                    Cấp trên:{' '}
                    <button
                      type="button"
                      className="font-semibold text-brand-600 hover:underline dark:text-blue-300"
                      onClick={() => onOpenOrganization(parentOrg.id)}
                    >
                      {parentOrg.name}
                    </button>
                  </span>
                </>
              )}
              {childUnits.length > 0 && (
                <>
                  <span>·</span>
                  <span>{childUnits.length} đơn vị trực thuộc</span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          className={secondary + ' !text-xs !px-3.5 !py-2 shrink-0'}
          onClick={onBack}
        >
          <X size={15} aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </button>
      </div>

      {/* Thanh tab chuẩn hệ thống */}
      <div data-tour="orgs-workspace-tabs">
        <VaultTabs
          items={workspaceTabs}
          value={activeTab}
          onChange={setWorkspaceTab}
          label="Nội dung chi tiết tổ chức"
        />
      </div>

      {/* TAB 1: THÀNH VIÊN */}
      <div hidden={activeTab !== 'members'} data-tour="orgs-members">
        <ErrorMessage error={membersError} />
        <OrganizationMembers
          members={members}
          loading={membersLoading}
          organizationId={organizationId}
          organizations={organizations}
          childUnits={childUnits}
          onOpenOrganization={onOpenOrganization}
          canView={canViewMembers}
          canEdit={canEditAccess}
          canManage={canManageMembers}
          onInvite={() => {
            setInviteMessage('');
            setInviteFailures([]);
            setInviteError(null);
            setShowMemberInvite(true);
          }}
          onRemove={async member => {
            if (!window.confirm('Xóa “' + (member.full_name || member.email) + '” khỏi “' + organization.name + '”?')) {
              return false;
            }
            await api('/organizations/' + organizationId + '/members/' + member.id, 'DELETE');
            setMembersRevision(rev => rev + 1);
            return true;
          }}
          onSaved={onProfileReload}
          canManageManagers={canManageManagers}
        />

        {canManageMembers && (
          <Modal
            open={showMemberInvite}
            onClose={event => {
              if (inviting) event?.preventDefault();
              else {
                setShowMemberInvite(false);
                setInviteFailures([]);
                setInviteError(null);
              }
            }}
            title="Mời thành viên"
          >
            <form
              className="space-y-3"
              onSubmit={async e => {
                e.preventDefault();
                setInviteError(null);
                try {
                  const raw = [...new Set(email.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean))];
                  if (!raw.length) return;
                  setInviting(true);
                  setInviteFailures([]);
                  const failures = [];
                  for (const address of raw) {
                    try {
                      await api('/organizations/' + organizationId + '/invitations', 'POST', { email: address });
                    } catch (err) {
                      failures.push({ address, message: err.message || 'Không thể gửi lời mời.' });
                    }
                  }
                  const count = raw.length - failures.length;
                  setInviteFailures(failures);
                  setEmail(failures.map(item => item.address).join(', '));
                  if (!failures.length) setShowMemberInvite(false);
                  setInviteMessage('Đã gửi ' + count + '/' + raw.length + ' lời mời.');
                } catch (err) {
                  setInviteError(err);
                } finally {
                  setInviting(false);
                }
              }}
            >
              <ErrorMessage error={inviteError} />
              <Field label="Email thành viên (cách nhau bằng dấu phẩy hoặc xuống dòng)">
                <textarea
                  rows={2}
                  required
                  placeholder="nguyenvana@lhu.edu.vn, tranvanb@lhu.edu.vn..."
                  className={input}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </Field>
              {inviteMessage && (
                <p className="text-sm text-brand-600 dark:text-blue-300" role="status">
                  {inviteMessage}
                </p>
              )}
              {inviteFailures.length > 0 && (
                <ul className="space-y-1 text-sm text-rose-700 dark:text-rose-300" role="alert">
                  {inviteFailures.map(item => (
                    <li key={item.address}>
                      {item.address} · {item.message}
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
                <span className="vault-meta">
                  Tài khoản sẽ nhận được thông báo lời mời và xuất hiện trong danh sách sau khi đồng ý.
                </span>
                <button className={button} disabled={inviting}>
                  {inviting ? 'Đang gửi…' : 'Gửi lời mời'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>

      {/* TAB 2: YÊU CẦU GIA NHẬP */}
      {canManageMembers && (
        <div hidden={activeTab !== 'requests'}>
          <OrganizationJoinRequestsTab
            organizationId={organizationId}
            joinRequests={joinRequests}
            onUpdated={refreshWorkspace}
          />
        </div>
      )}

      {/* TAB 3: CƠ CẤU TỔ CHỨC */}
      {canManageStructure && (
        <div hidden={activeTab !== 'structure'}>
          <OrganizationStructureTab
            organization={organization}
            parentOrg={parentOrg}
            childUnits={childUnits}
            organizations={organizations}
            links={linkRequests}
            onOpenOrganization={onOpenOrganization}
            onAddChild={onAddChild}
            onRefresh={refreshWorkspace}
          />
        </div>
      )}

      {/* Modal Đổi tên tổ chức */}
      <Modal open={renameOpen} onClose={() => setRenameOpen(false)} title="Đổi tên tổ chức">
        <ErrorMessage error={renameError} />
        <form
          className="space-y-4"
          onSubmit={async e => {
            e.preventDefault();
            setRenameError(null);
            try {
              await api('/organizations/' + organizationId, 'PATCH', { name: organizationName });
              await onReloadAll();
              setRenameOpen(false);
            } catch (err) {
              setRenameError(err);
            }
          }}
        >
          <Field label="Tên tổ chức">
            <input
              required
              maxLength={300}
              className={input}
              value={organizationName}
              onChange={e => setOrganizationName(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={() => setRenameOpen(false)}>
              Hủy
            </button>
            <button className={button}>Lưu thay đổi</button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

/* =====================================================================
   Tab Yêu cầu gia nhập (Tách rõ Đang chờ duyệt & Lịch sử đã xử lý)
   ===================================================================== */
function OrganizationJoinRequestsTab({ organizationId, joinRequests, onUpdated }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const items = array(joinRequests.data);
  const pending = items.filter(r => r.status === 'PENDING');
  const handled = items.filter(r => r.status !== 'PENDING');

  async function respond(requestId, accept) {
    setBusyId(requestId);
    setError(null);
    setMessage('');
    try {
      await api(`/organizations/${organizationId}/join-requests/${requestId}/respond`, 'POST', { accept });
      await joinRequests.reload();
      await onUpdated();
      setMessage(accept ? 'Đã chấp nhận yêu cầu gia nhập.' : 'Đã từ chối yêu cầu gia nhập.');
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <ErrorMessage error={error} />
      {message && (
        <p role="status" className="rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-brand-700 dark:bg-blue-950/50 dark:text-blue-200">
          {message}
        </p>
      )}

      <Load state={joinRequests}>
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Đang chờ duyệt ({pending.length})
          </h3>
          {!pending.length ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
              Không có yêu cầu gia nhập nào đang chờ duyệt.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pending.map(r => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/70"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {r.full_name || r.email}
                      </strong>
                      <StatusBadge value={r.status} />
                    </div>
                    {r.full_name && <p className="text-xs text-slate-500 dark:text-slate-400">{r.email}</p>}
                    {r.reason && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">Lý do: {r.reason}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      className={button}
                      disabled={busyId !== null}
                      onClick={() => respond(r.id, true)}
                    >
                      Chấp nhận
                    </button>
                    <button
                      type="button"
                      className="soft-btn-danger"
                      disabled={busyId !== null}
                      onClick={() => respond(r.id, false)}
                    >
                      Từ chối
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {handled.length > 0 && (
          <details className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40">
            <summary className="cursor-pointer select-none text-xs font-bold text-slate-600 dark:text-slate-300">
              Lịch sử đã xử lý ({handled.length})
            </summary>
            <div className="mt-3 divide-y divide-slate-200/80 dark:divide-slate-700/80">
              {handled.map(r => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {r.full_name || r.email}
                    </span>
                    {r.full_name && (
                      <span className="ml-2 text-slate-500 dark:text-slate-400">{r.email}</span>
                    )}
                    {r.reason && (
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{r.reason}</p>
                    )}
                  </div>
                  <StatusBadge value={r.status} />
                </div>
              ))}
            </div>
          </details>
        )}
      </Load>
    </div>
  );
}

/* =====================================================================
   Tab Cơ cấu tổ chức (Cây mở sẵn + 2 card liên kết gọn + Lịch sử)
   ===================================================================== */
function OrganizationStructureTab({
  organization,
  parentOrg,
  childUnits,
  organizations,
  links,
  onOpenOrganization,
  onAddChild,
  onRefresh,
}) {
  const organizationId = organization.id;
  const [parentSelection, setParentSelection] = useState('');
  const [childToInvite, setChildToInvite] = useState('');
  const [review, setReview] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const candidateParents = useMemo(
    () => filterCandidateParents(organizations, organizationId),
    [organizations, organizationId]
  );
  const candidateChildren = useMemo(
    () => filterCandidateChildren(organizations, organizationId),
    [organizations, organizationId]
  );

  const hasParentAction = Boolean(organization.parent_id) || candidateParents.length > 0;

  async function changeRequest(work) {
    setError(null);
    setMessage('');
    try {
      await work();
      await links.reload();
      await onRefresh();
      setMessage('Đã cập nhật yêu cầu liên kết.');
      return true;
    } catch (err) {
      setError(err);
      return false;
    }
  }

  const linkItems = array(links.data);
  const actionableLinks = linkItems.filter(
    r =>
      r.status === 'PENDING' &&
      new Date(r.expires_at) > new Date() &&
      ((String(r.child_organization_id) === String(organizationId) && !r.child_consented_by_user_id) ||
        (String(r.target_parent_id) === String(organizationId) && !r.parent_consented_by_user_id))
  );

  return (
    <div className="space-y-5">
      <ErrorMessage error={error} />
      {message && (
        <p role="status" className="rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-brand-700 dark:bg-blue-950/50 dark:text-blue-200">
          {message}
        </p>
      )}

      {/* 1. Cây phân tầng — Mở sẵn, click trực tiếp */}
      <OrgHierarchyTree
        org={organization}
        parentOrg={parentOrg}
        childUnits={childUnits}
        onOpenOrganization={onOpenOrganization}
        onAddChild={onAddChild}
      />

      {/* 2. Hai thao tác liên kết xếp gọn 2 cột */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Thay đổi tổ chức cấp trên
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {organization.parent_id
                ? 'Đề nghị chuyển sang đơn vị cấp trên khác hoặc tách thành đơn vị độc lập.'
                : 'Đề nghị trực thuộc một tổ chức cấp trên bên ngoài.'}
            </p>
          </div>

          {!hasParentAction ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900/50">
              Chưa có tổ chức bên ngoài nào phù hợp để đề nghị làm đơn vị cấp trên.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[200px]">
                <Field label="Tổ chức cha đề nghị">
                  <select
                    className={input}
                    value={parentSelection}
                    onChange={e => setParentSelection(e.target.value)}
                  >
                    <option value="">
                      {organization.parent_id ? 'Chọn thao tác hoặc tổ chức cha mới…' : 'Chọn tổ chức cha đề nghị…'}
                    </option>
                    {organization.parent_id && (
                      <option value="__DETACH__">
                        Tách khỏi {parentOrg?.name || 'tổ chức cha hiện tại'}
                      </option>
                    )}
                    {candidateParents.map(o => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.code})
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <button
                type="button"
                className={button + ' shrink-0'}
                disabled={!parentSelection}
                onClick={() => {
                  const isDetach = parentSelection === '__DETACH__';
                  const targetParentId = isDetach ? null : Number(parentSelection);
                  const from = parentOrg?.name || 'Không có (đơn vị độc lập)';
                  const to = isDetach
                    ? 'Không có (tách thành đơn vị độc lập)'
                    : organizations.find(o => String(o.id) === String(parentSelection))?.name || 'Không có';
                  setError(null);
                  setReview({ from, to, targetParentId });
                }}
              >
                Gửi yêu cầu
              </button>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Mời đơn vị trực thuộc
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Gửi đề nghị liên kết một đơn vị ngoài nhánh về trực thuộc {organization.name}.
            </p>
          </div>

          {!candidateChildren.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900/50">
              Không có đơn vị ngoài nhánh nào phù hợp để mời trực thuộc.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[200px]">
                <Field label="Đơn vị muốn mời">
                  <select
                    className={input}
                    value={childToInvite}
                    onChange={e => setChildToInvite(e.target.value)}
                  >
                    <option value="">Chọn đơn vị…</option>
                    {candidateChildren.map(o => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.code})
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <button
                type="button"
                className={button + ' shrink-0'}
                disabled={!childToInvite}
                onClick={() =>
                  changeRequest(async () => {
                    await api(`/organizations/${childToInvite}/link-requests`, 'POST', {
                      targetParentId: Number(organizationId),
                    });
                    setChildToInvite('');
                  })
                }
              >
                Gửi lời mời
              </button>
            </div>
          )}
        </section>
      </div>

      {/* 3. Yêu cầu liên kết đến và đi */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Yêu cầu liên kết đến và đi{actionableLinks.length > 0 ? ` (${actionableLinks.length} chờ bạn duyệt)` : ''}
          </h4>
        </div>
        <Load state={links}>
          {!linkItems.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Chưa có yêu cầu liên kết nào.</p>
          ) : (
            <div className="space-y-2">
              {linkItems.map(r => {
                const canRespond =
                  r.status === 'PENDING' &&
                  new Date(r.expires_at) > new Date() &&
                  ((String(r.child_organization_id) === String(organizationId) && !r.child_consented_by_user_id) ||
                    (String(r.target_parent_id) === String(organizationId) && !r.parent_consented_by_user_id));

                return (
                  <Item key={r.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm">
                        <strong>{r.child_name}</strong>{' '}
                        {r.target_parent_name ? `→ ${r.target_parent_name}` : '· Tách khỏi đơn vị cha'}
                      </p>
                      <StatusBadge value={r.status} />
                    </div>
                    {canRespond && (
                      <div className="mt-2.5 flex gap-2">
                        {[true, false].map(accept => (
                          <button
                            key={String(accept)}
                            type="button"
                            className={accept ? button : 'soft-btn-danger'}
                            onClick={() =>
                              changeRequest(() =>
                                api(`/organization-link-requests/${r.id}/respond`, 'POST', { accept })
                              )
                            }
                          >
                            {accept ? 'Chấp nhận' : 'Từ chối'}
                          </button>
                        ))}
                      </div>
                    )}
                  </Item>
                );
              })}
            </div>
          )}
        </Load>
      </section>

      <Modal
        open={!!review}
        title="Xác nhận yêu cầu đổi cấp trên"
        onClose={() => {
          if (!sending) setReview(null);
        }}
      >
        {review && (
          <div className="space-y-4">
            <p>
              <strong>{organization.name}</strong>
            </p>
            <p className="vault-meta">Cấp trên hiện tại: {review.from}</p>
            <p className="vault-meta">Cấp trên đề nghị: {review.to}</p>
            <ErrorMessage error={error} />
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={secondary} disabled={sending} onClick={() => setReview(null)}>
                Hủy
              </button>
              <button
                type="button"
                className={button}
                disabled={sending}
                onClick={async () => {
                  setSending(true);
                  try {
                    const ok = await changeRequest(() =>
                      api('/organizations/' + organizationId + '/link-requests', 'POST', {
                        targetParentId: review.targetParentId,
                      })
                    );
                    if (ok) {
                      setParentSelection('');
                      setReview(null);
                    }
                  } finally {
                    setSending(false);
                  }
                }}
              >
                {sending ? 'Đang gửi…' : 'Gửi yêu cầu'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* =====================================================================
   Nhóm quyền & Danh sách thành viên
   ===================================================================== */
const organizationPermissionGroups = [
  [
    'Thành viên & cơ cấu',
    {
      MEMBERS_VIEW: 'Xem thành viên',
      MEMBERS_MANAGE: 'Quản lý thành viên',
      STRUCTURE_MANAGE: 'Quản lý cơ cấu',
      ACCESS_MANAGE: 'Quản lý quyền',
    },
  ],
  [
    'Hồ sơ & thông báo',
    {
      ASSESSMENTS_VIEW: 'Xem kết quả đối chiếu',
      ASSESSMENTS_RUN: 'Đối chiếu hồ sơ',
      MEMBERS_NOTIFY: 'Gửi thông báo',
    },
  ],
  [
    'Quy chế',
    {
      REGULATIONS_CREATE: 'Tạo quy chế',
      REGULATIONS_MANAGE: 'Soạn quy chế',
      REGULATIONS_PUBLISH: 'Công bố quy chế',
      REGULATIONS_SHARE: 'Chia sẻ quy chế',
      REGULATIONS_ADOPT: 'Tiếp nhận quy chế',
      REGULATIONS_UPDATE: 'Đổi phiên bản quy chế',
    },
  ],
];
const organizationPermissionLabels = Object.assign(
  {},
  ...organizationPermissionGroups.map(([, labels]) => labels)
);

function OrganizationMembers({
  organizationId,
  members,
  loading,
  canView,
  canEdit,
  canManage,
  onInvite,
  onRemove,
  onSaved,
  canManageManagers,
  organizations,
  childUnits,
  onOpenOrganization,
}) {
  const accessUrl = '/organizations/' + organizationId + '/access';
  const access = useLoad(canEdit ? accessUrl : null);
  const [editor, setEditor] = useState(null);
  const [unitFilter, setUnitFilter] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const byUser = new Map();
  for (const grant of canEdit ? array(access.data) : []) {
    const id = String(grant.user_id);
    if (!byUser.has(id)) byUser.set(id, []);
    byUser.get(id).push(grant);
  }

  const memberIds = new Set(members.map(member => String(member.user_id)));
  const organizationManagers = [...byUser.entries()]
    .filter(([id, grants]) => !memberIds.has(id) && grants.some(g => g.permission_code === 'ACCESS_MANAGE'))
    .map(([, grants]) => ({ ...grants[0], title: 'Quản lý' }));
  const allMembers = [...members, ...organizationManagers];

  const units = [
    ...new Map(
      allMembers.map(member => [
        String(member.organization_id || organizationId),
        {
          id: String(member.organization_id || organizationId),
          name:
            member.organization_name ||
            organizations.find(org => String(org.id) === String(organizationId))?.name ||
            '',
        },
      ])
    ).values(),
  ];

  const filteredMembers = allMembers.filter(
    member =>
      (!unitFilter || String(member.organization_id || organizationId) === unitFilter) &&
      ((member.full_name || '') + ' ' + (member.email || ''))
        .toLocaleLowerCase('vi')
        .includes(memberSearch.trim().toLocaleLowerCase('vi'))
  );

  const groupedMembers = new Map();
  for (const member of filteredMembers) {
    const key = String(member.user_id);
    if (!groupedMembers.has(key)) groupedMembers.set(key, []);
    groupedMembers.get(key).push(member);
  }
  const visibleMembers = [...groupedMembers.values()].map(entries => ({ ...entries[0], memberships: entries }));
  const totalPeople = new Set(allMembers.map(member => String(member.user_id))).size;
  const managers = !canManageManagers
    ? []
    : canView
      ? [...byUser.entries()].filter(
          ([id, grants]) => !memberIds.has(id) && !grants.some(g => g.permission_code === 'ACCESS_MANAGE')
        )
      : [...byUser.entries()];
  const accessReady = canEdit && !access.loading && !access.error;
  const hasDescendantMembers = allMembers.some(
    member => member.organization_id && String(member.organization_id) !== String(organizationId)
  );
  const actionClass =
    'inline-flex items-center justify-center min-h-9 min-w-9 rounded-lg border border-transparent hover:border-current px-2 font-semibold disabled:opacity-50 transition-colors';

  async function remove(member) {
    setRemoving(member.id);
    setError(null);
    setMessage('');
    try {
      if (await onRemove(member)) {
        setMessage('Đã xóa thành viên khỏi tổ chức.');
        if (canEdit) await access.reload();
        await onSaved();
      }
    } catch (err) {
      setError(err);
    } finally {
      setRemoving(null);
    }
  }

  function renderUnitBadge(member) {
    const unitName =
      member.organization_name ||
      organizations.find(org => String(org.id) === String(organizationId))?.name;
    const isChildUnit = member.organization_id && String(member.organization_id) !== String(organizationId);
    if (!isChildUnit) {
      return <span className="text-slate-700 dark:text-slate-200">{unitName}</span>;
    }
    return (
      <button
        type="button"
        title={`Mở không gian ${unitName}`}
        className="inline-flex items-center gap-1 rounded-lg bg-blue-50/80 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-200 dark:hover:bg-blue-900/60 transition-colors text-left"
        onClick={() => onOpenOrganization(member.organization_id)}
      >
        <span>{unitName}</span>
        <ArrowUpRight size={12} className="shrink-0" aria-hidden="true" />
      </button>
    );
  }

  function renderTable(people, isMembership) {
    return (
      <>
        {/* Mobile card list */}
        <div className="sm:hidden space-y-2.5">
          {people.map(person => {
            const grants = byUser.get(String(person.user_id)) || [];
            const manager = grants.some(g => g.permission_code === 'ACCESS_MANAGE');
            const direct = !person.organization_id || String(person.organization_id) === String(organizationId);
            const editable = direct && (!manager || canManageManagers);
            const roleText = manager ? 'Quản lý' : person.title || 'Thành viên';
            return (
              <article
                key={person.user_id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2 dark:border-slate-700 dark:bg-slate-800/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <strong className="block text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                      {person.full_name || person.email}
                    </strong>
                    {person.full_name && (
                      <span className="block text-xs text-slate-500 dark:text-slate-400 break-all mt-0.5">
                        {person.email}
                      </span>
                    )}
                  </div>
                  {isMembership && (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {roleText}
                    </span>
                  )}
                </div>
                {isMembership && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {(person.memberships || [person]).map(member => (
                      <div key={member.organization_id || organizationId}>{renderUnitBadge(member)}</div>
                    ))}
                  </div>
                )}
                {(canEdit || (isMembership && canManage)) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-700/70">
                    {canEdit && (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {direct && accessReady
                          ? new Set(grants.map(grant => grant.permission_code)).size + ' quyền'
                          : '—'}
                      </span>
                    )}
                    <div className="flex items-center gap-1 ml-auto">
                      {canEdit && editable && (
                        <button
                          type="button"
                          aria-label={'Chỉnh sửa quyền của ' + (person.full_name || person.email)}
                          title="Chỉnh sửa quyền"
                          disabled={!accessReady || removing !== null}
                          className={actionClass + ' text-brand-600 dark:text-blue-300'}
                          onClick={() => setEditor({ person, grants })}
                        >
                          <Pencil size={16} />
                        </button>
                      )}
                      {isMembership && canManage && editable && memberIds.has(String(person.user_id)) && (
                        <button
                          type="button"
                          aria-label={'Xóa ' + (person.full_name || person.email) + ' khỏi tổ chức'}
                          title="Xóa khỏi tổ chức"
                          disabled={removing !== null}
                          className={actionClass + ' text-rose-700 dark:text-rose-300'}
                          onClick={() => remove(person)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Desktop / tablet table */}
        <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th scope="col" className="min-w-[200px] px-4 py-3 font-semibold">
                  Họ tên / Email
                </th>
                {isMembership && (
                  <th scope="col" className="min-w-[180px] px-4 py-3 font-semibold">
                    Khoa / Đơn vị
                  </th>
                )}
                {isMembership && (
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                    Vai trò
                  </th>
                )}
                {canEdit && (
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                    Quyền
                  </th>
                )}
                {(canEdit || (isMembership && canManage)) && (
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold text-right">
                    Thao tác
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {people.map(person => {
                const grants = byUser.get(String(person.user_id)) || [];
                const manager = grants.some(g => g.permission_code === 'ACCESS_MANAGE');
                const direct = !person.organization_id || String(person.organization_id) === String(organizationId);
                const editable = direct && (!manager || canManageManagers);
                return (
                  <tr key={person.user_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                        {person.full_name || person.email}
                      </strong>
                      {person.full_name && (
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{person.email}</span>
                      )}
                    </td>
                    {isMembership && (
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(person.memberships || [person]).map(member => (
                            <div key={member.organization_id || organizationId}>{renderUnitBadge(member)}</div>
                          ))}
                        </div>
                      </td>
                    )}
                    {isMembership && (
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-200">
                        {manager ? 'Quản lý' : person.title || 'Thành viên'}
                      </td>
                    )}
                    {canEdit && (
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {direct && accessReady
                          ? new Set(grants.map(grant => grant.permission_code)).size + ' quyền'
                          : '—'}
                      </td>
                    )}
                    {(canEdit || (isMembership && canManage)) && (
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {canEdit && editable && (
                            <button
                              type="button"
                              aria-label={'Chỉnh sửa quyền của ' + (person.full_name || person.email)}
                              title="Chỉnh sửa quyền"
                              disabled={!accessReady || removing !== null}
                              className={actionClass + ' text-brand-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50'}
                              onClick={() => setEditor({ person, grants })}
                            >
                              <Pencil size={16} />
                            </button>
                          )}
                          {isMembership && canManage && editable && memberIds.has(String(person.user_id)) && (
                            <button
                              type="button"
                              aria-label={'Xóa ' + (person.full_name || person.email) + ' khỏi tổ chức'}
                              title="Xóa khỏi tổ chức"
                              disabled={removing !== null}
                              className={actionClass + ' text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40'}
                              onClick={() => remove(person)}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Danh sách thành viên{canView && !loading ? ` (${totalPeople})` : ''}
          </h3>
          {hasDescendantMembers && canEdit && !loading && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Bấm vào tên khoa trực thuộc trong bảng để mở và phân quyền chi tiết cho giảng viên tại khoa đó.
            </p>
          )}
        </div>
        {canManage && (
          <button type="button" className={button} onClick={onInvite}>
            <Plus size={15} aria-hidden="true" />
            <span>Mời thành viên</span>
          </button>
        )}
      </div>

      {/* Truy cập nhanh khoa trực thuộc ngay trên bảng khi đang xem cấp trên */}
      {childUnits.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-700/80 dark:bg-slate-900/40">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Đơn vị trực thuộc:</span>
          {childUnits.map(child => (
            <button
              key={child.id}
              type="button"
              onClick={() => onOpenOrganization(child.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#154696] hover:text-brand-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-200 transition-colors"
            >
              <span>{child.name}</span>
              <ArrowUpRight size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {/* Thanh tìm kiếm & lọc gọn gàng */}
      {canView && !loading && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px] max-w-sm">
            <input
              aria-label="Tìm thành viên theo họ tên hoặc email"
              className={input}
              type="search"
              placeholder="Tìm theo họ tên hoặc email…"
              value={memberSearch}
              onChange={event => setMemberSearch(event.target.value)}
            />
          </div>
          {units.length > 1 && (
            <div className="w-full sm:w-64">
              <select
                aria-label="Lọc theo khoa hoặc đơn vị"
                className={input}
                value={unitFilter}
                onChange={event => setUnitFilter(event.target.value)}
              >
                <option value="">Tất cả đơn vị ({units.length})</option>
                {units.map(unit => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <p className="ml-auto text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Hiển thị {visibleMembers.length} / {totalPeople} thành viên
          </p>
        </div>
      )}

      <ErrorMessage error={error || (canEdit ? access.error : null)} />
      {message && (
        <p role="status" className="text-sm text-brand-600 dark:text-blue-300">
          {message}
        </p>
      )}

      {loading ? (
        <div className="space-y-2.5 py-2" role="status" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-700/70"
            >
              <div className="space-y-1.5 flex-1">
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBlock className="h-3 w-36" />
              </div>
              <SkeletonBlock className="h-6 w-28 rounded-lg" />
            </div>
          ))}
          <span className="sr-only">Đang tải danh sách thành viên…</span>
        </div>
      ) : canView && visibleMembers.length > 0 ? (
        renderTable(visibleMembers, true)
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
          {canView
            ? allMembers.length
              ? 'Không có thành viên phù hợp với bộ lọc.'
              : 'Chưa có thành viên trong tổ chức.'
            : 'Bạn cần quyền xem danh sách thành viên.'}
        </p>
      )}

      {!loading && managers.length > 0 && (
        <section className="space-y-2 pt-2">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {canView ? 'Người được cấp quyền quản lý ngoài danh sách thành viên' : 'Người được cấp quyền trong tổ chức'}
          </h3>
          {renderTable(managers.map(([, grants]) => grants[0]), false)}
        </section>
      )}

      {canEdit && editor && (
        <OrganizationPermissionDialog
          editor={editor}
          accessUrl={accessUrl}
          onClose={() => setEditor(null)}
          onSaved={async () => {
            setEditor(null);
            setMessage('Đã lưu thay đổi quyền.');
            await access.reload();
            await onSaved();
          }}
        />
      )}
    </div>
  );
}

/* =====================================================================
   Modal Chỉnh sửa phân quyền
   ===================================================================== */
function OrganizationPermissionDialog({ editor, accessUrl, onClose, onSaved }) {
  const { person, grants } = editor;
  const [choices, setChoices] = useState(() => {
    const initial = new Map();
    for (const grant of grants) {
      initial.set(grant.permission_code, !!grant.include_descendants || initial.get(grant.permission_code) === true);
    }
    return initial;
  });
  const [initialChoices] = useState(choices);
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const added = [...choices].filter(([code]) => !initialChoices.has(code)).length;
  const removed = [...initialChoices].filter(([code]) => !choices.has(code)).length;
  const changed = [...choices].filter(
    ([code, scope]) => initialChoices.has(code) && initialChoices.get(code) !== scope
  ).length;
  const [error, setError] = useState(null);

  function change(code, scope) {
    setChoices(previous => {
      const next = new Map(previous);
      if (scope === undefined) next.delete(code);
      else next.set(code, scope);
      return next;
    });
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    if (!reviewing) {
      setReviewing(true);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api(accessUrl + '/users/' + person.user_id, 'PUT', {
        grantIds: grants.map(grant => grant.id),
        permissions: [...choices].map(([permissionCode, includeDescendants]) => ({
          permissionCode,
          includeDescendants,
        })),
      });
      await onSaved();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={reviewing ? 'Xác nhận thay đổi quyền' : 'Chỉnh sửa quyền'}
      onClose={event => {
        if (saving) event?.preventDefault();
        else if (reviewing) setReviewing(false);
        else onClose();
      }}
    >
      <form onSubmit={save} className="space-y-4">
        <div>
          <p className="font-semibold">{person.full_name || person.email}</p>
          {person.full_name && <p className="text-sm text-slate-600 dark:text-slate-300">{person.email}</p>}
        </div>
        <ErrorMessage error={error} />
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Bao gồm đơn vị trực thuộc sẽ áp dụng quyền xuống các tổ chức con, ví dụ từ trường xuống các khoa.
        </p>
        {!reviewing && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Chọn nhanh vai trò:</span>
            <button
              type="button"
              className={secondary + ' !min-h-8 !px-2.5 !py-1 !text-xs'}
              onClick={() =>
                setChoices(
                  new Map([
                    ['MEMBERS_VIEW', true],
                    ['MEMBERS_MANAGE', true],
                    ['STRUCTURE_MANAGE', true],
                    ['ACCESS_MANAGE', true],
                    ['ASSESSMENTS_VIEW', true],
                    ['ASSESSMENTS_RUN', true],
                    ['MEMBERS_NOTIFY', true],
                    ['REGULATIONS_CREATE', true],
                    ['REGULATIONS_MANAGE', true],
                    ['REGULATIONS_PUBLISH', true],
                    ['REGULATIONS_SHARE', true],
                    ['REGULATIONS_ADOPT', true],
                    ['REGULATIONS_UPDATE', true],
                  ])
                )
              }
            >
              Quản lý đơn vị (toàn quyền)
            </button>
            <button
              type="button"
              className={secondary + ' !min-h-8 !px-2.5 !py-1 !text-xs'}
              onClick={() =>
                setChoices(
                  new Map([
                    ['MEMBERS_VIEW', true],
                    ['ASSESSMENTS_VIEW', true],
                    ['ASSESSMENTS_RUN', true],
                    ['MEMBERS_NOTIFY', true],
                  ])
                )
              }
            >
              Cán bộ đối chiếu &amp; thông báo
            </button>
            <button
              type="button"
              className={secondary + ' !min-h-8 !px-2.5 !py-1 !text-xs'}
              onClick={() =>
                setChoices(
                  new Map([
                    ['REGULATIONS_CREATE', false],
                    ['REGULATIONS_MANAGE', false],
                    ['REGULATIONS_PUBLISH', false],
                    ['REGULATIONS_SHARE', false],
                    ['REGULATIONS_ADOPT', false],
                    ['REGULATIONS_UPDATE', false],
                  ])
                )
              }
            >
              Quản lý quy chế
            </button>
          </div>
        )}
        {reviewing && (
          <div
            role="status"
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/60"
          >
            <div className="vault-summary">
              <span>Thêm {added} quyền</span>
              <span>Bỏ {removed} quyền</span>
              <span>Đổi phạm vi {changed} quyền</span>
            </div>
            {[...choices].filter(([c]) => !initialChoices.has(c)).length > 0 && (
              <p className="text-emerald-700 dark:text-emerald-300">
                <strong>+ Thêm:</strong>{' '}
                {[...choices]
                  .filter(([c]) => !initialChoices.has(c))
                  .map(([c]) => organizationPermissionLabels[c] || c)
                  .join(', ')}
              </p>
            )}
            {[...initialChoices].filter(([c]) => !choices.has(c)).length > 0 && (
              <p className="text-rose-700 dark:text-rose-300">
                <strong>- Bỏ:</strong>{' '}
                {[...initialChoices]
                  .filter(([c]) => !choices.has(c))
                  .map(([c]) => organizationPermissionLabels[c] || c)
                  .join(', ')}
              </p>
            )}
          </div>
        )}
        <div hidden={reviewing} className="max-h-[48dvh] overflow-y-auto pr-2 space-y-4">
          {organizationPermissionGroups.map(([group, labels]) => (
            <fieldset key={group} disabled={saving} className="rounded-xl border border-slate-200 px-3 dark:border-slate-700">
              <legend className="px-1 text-sm font-semibold">
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-brand-600"
                    ref={node => {
                      if (node)
                        node.indeterminate =
                          Object.keys(labels).some(code => choices.has(code)) &&
                          !Object.keys(labels).every(code => choices.has(code));
                    }}
                    checked={Object.keys(labels).every(code => choices.has(code))}
                    onChange={e => {
                      const enabled = e.target.checked;
                      setChoices(previous => {
                        const next = new Map(previous);
                        for (const code of Object.keys(labels)) {
                          if (enabled) next.set(code, previous.get(code) ?? false);
                          else next.delete(code);
                        }
                        return next;
                      });
                    }}
                  />
                  {group}
                </label>
              </legend>
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {Object.entries(labels).map(([code, label]) => (
                  <div key={code} className="flex flex-wrap items-center justify-between gap-x-4">
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="accent-brand-600"
                        checked={choices.has(code)}
                        onChange={e => change(code, e.target.checked ? false : undefined)}
                      />
                      {label}
                    </label>
                    {choices.has(code) && (
                      <label className="flex min-h-11 items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          className="accent-brand-600"
                          checked={choices.get(code)}
                          aria-label={label + ' — Bao gồm đơn vị trực thuộc'}
                          onChange={e => change(code, e.target.checked)}
                        />
                        Bao gồm đơn vị trực thuộc
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className={secondary}
            disabled={saving}
            onClick={() => (reviewing ? setReviewing(false) : onClose())}
          >
            {reviewing ? 'Quay lại' : 'Hủy'}
          </button>
          <button className={button} disabled={saving || (added === 0 && removed === 0 && changed === 0)}>
            {saving ? 'Đang lưu…' : reviewing ? 'Xác nhận lưu' : 'Tiếp tục'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
