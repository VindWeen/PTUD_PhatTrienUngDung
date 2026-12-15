import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import RegulationRuleDescription from './RegulationRuleDescription';
import { deduplicateAssessmentContexts, effective } from './assessmentSelection';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/common/VaultDialog';
import VaultTabs from '../components/common/VaultTabs';
import NumberedPagination from '../components/common/NumberedPagination';
import { Plus, FileArchive, Sparkles, RotateCcw, Paperclip } from 'lucide-react';
import { api, array, saveBlob } from '../services/vaultApi';
import { useLoad } from '../hooks/useLoad';
import { Page } from '../components/common/VaultPage';
import { ErrorMessage, Field, Empty, Load, DateText, SkeletonDetail, conclusionLabel } from '../components/common/VaultPrimitives';
import { input, button, secondary, panel } from '../components/common/vaultStyles';
import { localDay } from '../components/calendar/calendarDates';

const PERSON_TYPE_LABELS = {
  STUDENT: 'Sinh viên',
  LECTURER: 'Giảng viên',
  STAFF: 'Nhân viên',
  OTHER: 'Khác',
};

function notApplicableHint(versionData) {
  let raw = versionData?.applicability;
  if (!raw && versionData?.applicability_json) {
    try { raw = typeof versionData.applicability_json === 'string' ? JSON.parse(versionData.applicability_json) : versionData.applicability_json; }
    catch { raw = null; }
  }
  const types = Array.isArray(raw?.person_types) ? raw.person_types : [];
  const labels = types.map(code => PERSON_TYPE_LABELS[code] || code).filter(Boolean);
  return labels.length ? `Không thuộc đối tượng áp dụng: ${labels.join(', ')}` : 'Không thuộc đối tượng áp dụng';
}

function missingText(details) {
  if (!details) return '';
  if (typeof details === 'string') return details;
  const missingBranch = Array.isArray(details.children) && !details.children.some(child => child.conclusion === 'MET')
    && details.children.some(child => child.conclusion === 'INSUFFICIENT_DATA' && missingText(child.missing));
  if (details.unknown_attributes || missingBranch) return 'Một số thông tin thành tích còn thiếu; hãy kiểm tra và bổ sung hồ sơ.';
  if (typeof details.remaining === 'number' && details.remaining > 0) return `Còn thiếu ${details.remaining} so với yêu cầu.`;
  return '';
}

function canAssessOrganization(organizations, grants, admin, organizationId) {
  if (admin) return true;
  return ['ASSESSMENTS_RUN', 'ASSESSMENTS_VIEW', 'MEMBERS_VIEW'].every(code =>
    grants.some(grant => {
      if (grant.permission_code !== code) return false;
      let org = organizations.find(item => String(item.id) === String(organizationId));
      const seen = new Set();
      while (org && !seen.has(org.id)) {
        seen.add(org.id);
        if (String(org.id) === String(grant.organization_id)) {
          return String(org.id) === String(organizationId) || !!grant.include_descendants;
        }
        org = organizations.find(item => String(item.id) === String(org.parent_id));
      }
      return false;
    })
  );
}

function AssessmentPicker({ label, items, selected, onChange, disabled }) {
  const ref = useRef(null);
  const [search, setSearch] = useState('');
  const options = items.filter(item => matchesAssessmentSearch(item.search || item.label, search));
  const checked = options.filter(item => selected.includes(item.id)).length;
  useEffect(() => {
    const close = event => {
      if (ref.current?.open && !ref.current.contains(event.target)) ref.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  return <details ref={ref} className="org-assessment-picker" onKeyDown={event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      ref.current.open = false;
      ref.current.querySelector('summary')?.focus();
    }
  }}>
    <summary className="soft-btn-secondary" aria-disabled={disabled} onClick={event => { if (disabled) event.preventDefault(); }}>
      {label}: {selected.length}/{items.length} đã chọn
    </summary>
    <div className="org-assessment-options">
      <Field label={'Tìm ' + label.toLocaleLowerCase('vi')}><input type="search" className={input} value={search} onChange={event => setSearch(event.target.value)} /></Field>
      <label className="vault-selection-target vault-inline-choice">
        <input type="checkbox" disabled={disabled || !options.length} checked={!!options.length && checked === options.length}
          ref={node => { if (node) node.indeterminate = checked > 0 && checked < options.length; }}
          onChange={event => {
            const shown = new Set(options.map(item => item.id));
            onChange(event.target.checked ? [...new Set([...selected, ...shown])] : selected.filter(id => !shown.has(id)));
          }} />
        Chọn tất cả kết quả ({options.length})
      </label>
      <div className="max-h-64 overflow-auto">
        {options.map(item => <label className="vault-selection-target vault-inline-choice" key={item.id}>
          <input type="checkbox" disabled={disabled} checked={selected.includes(item.id)}
            onChange={event => onChange(event.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))} />
          <span>{item.label}{item.meta && <span className="vault-meta block">{item.meta}</span>}</span>
        </label>)}
        {!options.length && <p className="vault-meta px-3 py-2">Không có mục phù hợp.</p>}
      </div>
    </div>
  </details>;
}

function matchesAssessmentSearch(value, search) {
  const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('vi').replaceAll('đ', 'd');
  return normalize(value || '').includes(normalize(search.trim()));
}

const assessmentNeedsReview = result => ['NOT_MET', 'INSUFFICIENT_DATA'].includes(result.conclusion);
const notificationMissingCount = run => array(run.results).filter(assessmentNeedsReview).length;

function OrganizationAssessment() {
  const organizations = useLoad('/organizations');
  const profile = useLoad('/me/profile');
  const { hasRole } = useAuth();
  const [organizationId, setOrganizationId] = useState('');
  const [includeChildren, setIncludeChildren] = useState(false);
  const [unitFilter, setUnitFilter] = useState('');
  const [selectedPeople, setSelectedPeople] = useState([]);
  const [selectedRules, setSelectedRules] = useState([]);
  const [evaluationDate, setEvaluationDate] = useState(localDay);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState([]);
  const [sent, setSent] = useState({});
  const [draft, setDraft] = useState(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const orgs = array(organizations.data);
  function permitted(id, code, descendants = false) {
    if (hasRole('SYSTEM_ADMIN')) return true;
    return (profile.data?.orgGrants || []).some(grant => {
      if (grant.permission_code !== code || (descendants && !grant.include_descendants)) return false;
      let org = orgs.find(item => String(item.id) === String(id));
      const seen = new Set();
      while (org && !seen.has(org.id)) {
        seen.add(org.id);
        if (String(org.id) === String(grant.organization_id)) return String(org.id) === String(id) || !!grant.include_descendants;
        org = orgs.find(item => String(item.id) === String(org.parent_id));
      }
      return false;
    });
  }
  const manageable = orgs.filter(org => canAssessOrganization(orgs, profile.data?.orgGrants || [], hasRole('SYSTEM_ADMIN'), org.id));
  const members = useLoad(organizationId ? '/organizations/' + organizationId + '/members?includeDescendants=' + includeChildren : null);
  const options = useLoad(organizationId ? '/organizations/units/' + organizationId + '/assessment-options' : null);
  const ready = Boolean(organizationId && !members.loading && !members.error && !options.loading && !options.error);
  const memberList = array(members.data);
  const subUnits = [...new Map(memberList.filter(p => p.organization_id && p.organization_name).map(p => [String(p.organization_id), { id: String(p.organization_id), name: p.organization_name }])).values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const filteredMembers = unitFilter ? memberList.filter(p => String(p.organization_id) === unitFilter) : memberList;
  const people = new Map(filteredMembers.map(person => [String(person.user_id), person]));
  const rules = array(options.data).filter(version => effective(version, evaluationDate));
  const peopleIds = selectedPeople.filter(id => people.has(id));
  const chosen = rules.filter(rule => selectedRules.includes(String(rule.id)));
  const parentName = orgs.find(org => String(org.id) === organizationId)?.name || 'Tổ chức';
  const notifyAllowed = Boolean(organizationId) && permitted(organizationId, 'MEMBERS_NOTIFY', includeChildren);
  const grouped = new Map();
  for (const run of results) {
    const id = String(run.subject_user_id);
    if (!grouped.has(id)) {
      const person = people.get(id);
      grouped.set(id, { id, name: person?.full_name || person?.email || 'Thành viên #' + id, unit: person?.organization_name, runs: [] });
    }
    grouped.get(id).runs.push(run);
  }
  const scoreRow = row => {
    const met = row.runs.filter(r => r.conclusion === 'MET').length;
    const avgPct = row.runs.length ? row.runs.reduce((s, r) => s + Number(r.completion_percent || 0), 0) / row.runs.length : 0;
    return [met, avgPct];
  };
  const rows = Array.from(grouped.values()).map(row => ({
    ...row,
    runs: [...row.runs].sort((a, b) => (b.conclusion === 'MET' ? 1 : 0) - (a.conclusion === 'MET' ? 1 : 0) || Number(b.completion_percent || 0) - Number(a.completion_percent || 0)),
  })).sort((a, b) => {
    const [aMet, aPct] = scoreRow(a);
    const [bMet, bPct] = scoreRow(b);
    return (bMet - aMet) || (bPct - aPct) || a.name.localeCompare(b.name, 'vi');
  });
  const passed = row => row.runs.some(run => run.conclusion === 'MET');
  const needsReview = row => row.runs.some(assessmentNeedsReview);
  const visible = rows.filter(row => (filter === 'all' || (filter === 'passed' ? passed(row) : needsReview(row)))
    && matchesAssessmentSearch([row.name, row.unit].filter(Boolean).join(' '), search));
  const eligible = visible.filter(row => !sent[row.id] && !row.runs.some(run => run.stale));
  const selectedRecipients = eligible.filter(row => picked.includes(row.id));
  const pageSize = 20;
  const maxPage = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, maxPage);
  const pageRows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function clearResults() {
    setResults([]); setProgress(null); setPicked([]); setSent({}); setFilter('all'); setSearch(''); setPage(1);
    setMessage('');
  }

  async function check() {
    if (busy || !ready || peopleIds.length < 1 || peopleIds.length > 500 || !chosen.length) return;
    clearResults();
    setBusy(true);
    const failures = [];
    let finished = 0;
    setProgress({ finished, total: chosen.length, failures: [] });
    try {
      for (const rule of chosen) {
        try {
          const response = await api('/organizations/units/' + organizationId + '/ai-scan', 'POST', {
            regulation_version_id: Number(rule.id), evaluation_date: evaluationDate,
            include_descendants: includeChildren, user_ids: peopleIds.map(Number),
          });
          setResults(previous => [...previous, ...array(response).map(run => ({ ...run, regulation_name: rule.name }))]);
        } catch (failure) { failures.push({ name: rule.name, error: failure }); }
        finished++;
        setProgress({ finished, total: chosen.length, failures: [...failures] });
      }
    } finally { setBusy(false); }
  }

  function startMessage(recipients, resend = false) {
    setMessage('');
    setDraft({ recipients, note: '', deadline: '', previewIndex: 0, resendKey: resend ? crypto.randomUUID() : undefined, errors: [] });
  }

  async function send(event) {
    event.preventDefault();
    if (sending || !notifyAllowed || !draft?.recipients.length) return;
    setSending(true);
    const failed = [];
    const errors = [];
    let count = 0;
    try {
      for (const row of draft.recipients) {
        try {
          const result = await api('/organizations/units/' + organizationId + '/assessment-notifications', 'POST', {
            runIds: row.runs.map(run => Number(run.id)), note: draft.note,
            ...(draft.deadline ? { deadline: draft.deadline } : {}),
            ...(draft.resendKey ? { resendKey: draft.resendKey } : {}),
          });
          setSent(previous => ({ ...previous, [row.id]: result.sentAt }));
          setPicked(previous => previous.filter(id => id !== row.id));
          count++;
        } catch (failure) {
          failed.push(row); errors.push({ name: row.name, error: failure });
        }
      }
      setMessage('Đã xác nhận gửi cho ' + count + '/' + draft.recipients.length + ' thành viên.');
      setDraft(failed.length ? { ...draft, recipients: failed, errors, previewIndex: 0 } : null);
    } finally { setSending(false); }
  }

  const preview = draft?.recipients[draft.previewIndex];
  return <>
    <section className={panel + ' space-y-3'}>
      <details open className="org-assessment-filters" data-tour="discovery-org-controls">
        <summary className="cursor-pointer font-bold">Bộ lọc đối chiếu hàng loạt</summary>
        <fieldset disabled={busy || sending} className="mt-3 min-w-0">
          <div className="org-assessment-toolbar">
            <Field label="Đơn vị"><select className={input} value={organizationId} onChange={event => {
              setOrganizationId(event.target.value); setIncludeChildren(false); setUnitFilter(''); setSelectedPeople([]); setSelectedRules([]); clearResults();
            }}><option value="">Chọn đơn vị</option>{manageable.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}</select></Field>
            <Field label="Ngày đối chiếu"><input type="date" className={input} value={evaluationDate} onChange={event => {
              const day = event.target.value || localDay();
              setEvaluationDate(day);
              setSelectedRules(previous => previous.filter(id => array(options.data).some(rule => String(rule.id) === id && effective(rule, day))));
              clearResults();
            }} /></Field>
            {organizationId && ['ASSESSMENTS_RUN', 'ASSESSMENTS_VIEW', 'MEMBERS_VIEW'].every(code => permitted(organizationId, code, true)) &&
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={includeChildren} onChange={event => {
                setIncludeChildren(event.target.checked); setUnitFilter(''); setSelectedPeople([]); clearResults();
              }} />Gồm đơn vị trực thuộc</label>}
            {includeChildren && subUnits.length > 1 && <Field label="Lọc theo khoa / đơn vị con">
              <select className={input} value={unitFilter} onChange={event => { setUnitFilter(event.target.value); setSelectedPeople([]); }}>
                <option value="">Tất cả đơn vị ({subUnits.length})</option>
                {subUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </Field>}
          </div>
          <div className="org-assessment-toolbar mt-2" data-tour="discovery-org-pickers">
            <AssessmentPicker key={'people:' + organizationId + ':' + includeChildren} label="Thành viên" disabled={!ready || busy}
              items={Array.from(people, ([id, person]) => ({ id, label: person.full_name || person.email, meta: person.organization_name, search: [person.full_name, person.email, person.organization_name].filter(Boolean).join(' ') }))}
              selected={peopleIds} onChange={setSelectedPeople} />
            <AssessmentPicker key={'rules:' + organizationId} label="Quy chế" disabled={!ready || busy}
              items={rules.map(rule => ({ id: String(rule.id), label: rule.name, meta: rule.version_label }))}
              selected={chosen.map(rule => String(rule.id))} onChange={setSelectedRules} />
            <button type="button" className={button} disabled={!ready || busy || !peopleIds.length || peopleIds.length > 500 || !chosen.length} onClick={check}>
              {busy ? 'Đang đối chiếu…' : `Chạy đối chiếu (${peopleIds.length} người × ${chosen.length} quy chế)`}
            </button>
          </div>
          {peopleIds.length > 500 && <p className="vault-meta mt-2">Chọn tối đa 500 thành viên mỗi lượt.</p>}
        </fieldset>
      </details>
      <ErrorMessage error={organizations.error || profile.error || members.error || options.error} />
      {progress && <div role="status" className="vault-meta">
        Đã xử lý {progress.finished}/{progress.total} quy chế.
        {progress.failures.map(item => <div key={item.name}><strong>{item.name}</strong><ErrorMessage error={item.error} /></div>)}
      </div>}
    </section>

    {!!rows.length && <section className={panel + ' space-y-4'} data-tour="discovery-org-results">
      <h2 className="text-lg font-bold">Kết quả đối chiếu ({rows.length} thành viên)</h2>
      <VaultTabs label="Lọc kết quả đối chiếu" value={filter} onChange={value => { setFilter(value); setPage(1); setPicked([]); }}
        items={[
          ['all', 'Tất cả (' + rows.length + ')'],
          ['passed', 'Đạt ít nhất 1 quy chế (' + rows.filter(passed).length + ')'],
          ['missing', 'Còn thiếu hoặc chưa đạt (' + rows.filter(needsReview).length + ')'],
        ]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field label="Tìm thành viên trong kết quả"><input type="search" className={input} value={search} onChange={event => {
          setSearch(event.target.value); setPage(1); setPicked([]);
        }} /></Field>
        {notifyAllowed && <div className="flex flex-wrap gap-2">
          {rows.filter(r => passed(r) && !sent[r.id] && !r.runs.some(run => run.stale)).length > 0 &&
            <button type="button" className={secondary} disabled={busy || sending}
              onClick={() => startMessage(rows.filter(r => passed(r) && !sent[r.id] && !r.runs.some(run => run.stale)))}>
              Gửi cho người đạt ({rows.filter(r => passed(r) && !sent[r.id] && !r.runs.some(run => run.stale)).length})
            </button>}
          <button type="button" className={button} disabled={busy || sending || !selectedRecipients.length}
            onClick={() => startMessage(selectedRecipients)}>Gửi thông báo hàng loạt ({selectedRecipients.length})</button>
        </div>}
      </div>
      {message && <p role="status" className="vault-meta">{message}</p>}
      {visible.length ? <div className="vault-table-wrap">
        <table className="vault-table org-assessment-table">
          <thead><tr>
            {notifyAllowed && <th scope="col"><input type="checkbox" aria-label="Chọn tất cả thành viên đủ điều kiện gửi trong kết quả lọc"
              disabled={busy || !eligible.length} checked={!!eligible.length && eligible.every(row => picked.includes(row.id))}
              ref={node => { if (node) node.indeterminate = !!selectedRecipients.length && selectedRecipients.length < eligible.length; }}
              onChange={event => setPicked(event.target.checked ? eligible.map(row => row.id) : [])} /></th>}
            <th scope="col">Thành viên / Đơn vị</th><th scope="col">Tổng quan</th><th scope="col">Kết quả theo quy chế</th>
            {notifyAllowed && <th scope="col">Thông báo</th>}
          </tr></thead>
          <tbody>{pageRows.map(row => <tr key={row.id}>
            {notifyAllowed && <td><input type="checkbox" aria-label={'Chọn gửi cho ' + row.name} checked={picked.includes(row.id)}
              disabled={busy || Boolean(sent[row.id]) || row.runs.some(run => run.stale)}
              onChange={event => setPicked(previous => event.target.checked ? [...previous, row.id] : previous.filter(id => id !== row.id))} /></td>}
            <td><strong>{row.name}</strong>{row.unit && <p className="vault-meta">{row.unit}</p>}</td>
            <td><strong>Đạt {row.runs.filter(run => run.conclusion === 'MET').length}/{row.runs.length}</strong><p className="vault-meta">quy chế</p></td>
            <td><div className="org-result-rules">{row.runs.map(run => <details key={run.id}>
              <summary><span>{run.regulation_name}</span><AssessmentBadge run={run} /></summary>
              <ul>{array(run.results).filter(assessmentNeedsReview).map(result => <li key={result.id}>
                {result.criterion?.title || 'Tiêu chí'}{missingText(result.missing_details) && ' · ' + missingText(result.missing_details)}
              </li>)}</ul>
              {!notificationMissingCount(run) && <p className="vault-meta">{conclusionLabel(run.conclusion)}</p>}
            </details>)}</div></td>
            {notifyAllowed && <td>
              {sent[row.id] && <p className="vault-meta">Đã gửi lúc {new Date(sent[row.id]).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>}
              <button type="button" className={secondary} disabled={busy || sending || row.runs.some(run => run.stale)}
                onClick={() => startMessage([row], Boolean(sent[row.id]))}>{sent[row.id] ? 'Gửi lại' : 'Gửi thông báo'}</button>
              {row.runs.some(run => run.stale) && <p className="vault-meta">Cần đối chiếu lại</p>}
            </td>}
          </tr>)}</tbody>
        </table>
      </div> : <p className="vault-meta">Không có thành viên khớp bộ lọc.</p>}
      {maxPage > 1 && <NumberedPagination page={currentPage} totalPages={maxPage} onPageChange={setPage} />}
    </section>}

    <Modal open={Boolean(draft)} title={draft?.resendKey ? 'Gửi lại thông báo' : 'Xem trước thông báo'} onClose={() => { if (!sending) setDraft(null); }}>
      {draft && <form className="space-y-4" onSubmit={send}>
        <p className="vault-meta">Mỗi thành viên nhận một thông báo tổng hợp các quy chế đã xét.</p>
        {draft.recipients.length > 1 && <Field label="Xem trước theo người nhận"><select className={input} value={draft.previewIndex} disabled={sending}
          onChange={event => setDraft({ ...draft, previewIndex: Number(event.target.value) })}>
          {draft.recipients.map((row, index) => <option value={index} key={row.id}>{row.name}</option>)}
        </select></Field>}
        <div className="org-message-preview">
          <strong>{preview?.name}</strong>
          <p>{parentName} thông báo kết quả đối chiếu ngày <DateText value={evaluationDate} />.</p>
          <ul className="list-disc pl-5">{preview?.runs.map(run => <li key={run.id}>{run.regulation_name} — {conclusionLabel(run.conclusion)}{notificationMissingCount(run) > 0 && ' (' + notificationMissingCount(run) + ' tiêu chí cần xem)'}</li>)}</ul>
          {draft.deadline && <p>Hạn bổ sung hồ sơ: <DateText value={draft.deadline} />.</p>}
          {draft.note.trim() && <p className="whitespace-pre-wrap">{draft.note.trim()}</p>}
        </div>
        {draft.errors.map(item => <div key={item.name}><strong>{item.name}</strong><ErrorMessage error={item.error} /></div>)}
        <Field label="Hạn bổ sung (không bắt buộc)"><input className={input} type="date" value={draft.deadline} disabled={sending}
          onChange={event => setDraft({ ...draft, deadline: event.target.value })} /></Field>
        <Field label="Lời nhắn thêm (không bắt buộc)"><textarea className={input} rows={3} maxLength={2000} value={draft.note} disabled={sending}
          onChange={event => setDraft({ ...draft, note: event.target.value })} /></Field>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={secondary} disabled={sending} onClick={() => setDraft(null)}>Hủy</button>
          <button className={button} disabled={sending}>{sending ? 'Đang gửi…' : draft.resendKey ? 'Xác nhận gửi lại' : 'Gửi cho ' + draft.recipients.length + ' thành viên'}</button>
        </div>
      </form>}
    </Modal>
  </>;
}

export function Discovery() {
  const profile = useLoad('/me/profile');
  const organizations = useLoad('/organizations');
  const catalog = useLoad('/achievements/catalogs');
  const { hasRole } = useAuth();
  const orgs = array(organizations.data);
  const canCheckOrganization = !profile.loading && !profile.error && !organizations.loading && !organizations.error
    && orgs.some(org => canAssessOrganization(orgs, profile.data?.orgGrants || [], hasRole('SYSTEM_ADMIN'), org.id));
  const docs = useLoad('/regulations/library');
  const latest = useLoad('/ai/evaluations/structured/latest');
  const [params] = useSearchParams();
  const [scope, setScope] = useState('personal');
  const [date, setDate] = useState(localDay);
  const [selected, setSelected] = useState([]);
  const [activeKey, setActiveKey] = useState(null);
  const [previousRun, setPreviousRun] = useState(null);
  const [freshSummaries, setFreshSummaries] = useState({});
  const [mobileDetail, setMobileDetail] = useState(false);
  const [historyPage, setHistoryPage] = useState(0);
  const [batch, setBatch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(null);
  const [createdGoals, setCreatedGoals] = useState({});
  const [creatingGoal, setCreatingGoal] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [directResults, setDirectResults] = useState({});
  const [directBusy, setDirectBusy] = useState(false);
  const [detailTab, setDetailTab] = useState('structured');
  const [criteriaFilter, setCriteriaFilter] = useState('all');
  const [fallbackNotices, setFallbackNotices] = useState({});
  const [listSearch, setListSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedEvidence, setExpandedEvidence] = useState({});
  const cancelBatchRef = useRef(false);
  const runCacheRef = useRef(new Map());
  const versionCacheRef = useRef(new Map());
  const selectAll = useRef(null);
  const detailHeading = useRef(null);
  const listHeading = useRef(null);
  const summaries = new Map(array(latest.data).map(run => [String(run.regulation_version_id) + ':' + (run.adoption_id ?? 'owner'), run]));
  for (const [id, fresh] of Object.entries(freshSummaries)) {
    if (Number(fresh.id) > Number(summaries.get(id)?.id || 0)) summaries.set(id, fresh);
  }
  const versions = deduplicateAssessmentContexts(array(docs.data)).filter(([, context]) => effective({ ...context, publication_status: 'PUBLISHED' }, date));
  const visibleVersions = versions.filter(([id, item]) => {
    const q = listSearch.trim().toLocaleLowerCase('vi');
    if (q && !`${item.name || ''} ${item.code || ''}`.toLocaleLowerCase('vi').includes(q)) return false;
    const status = directResults[id]?.conclusion || summaries.get(id)?.conclusion || null;
    if (statusFilter === 'met') return status === 'MET';
    if (statusFilter === 'unmet') return status && status !== 'MET';
    if (statusFilter === 'unchecked') return !status;
    return true;
  });
  const selectedItems = versions.filter(([key]) => selected.includes(key));
  const linked = versions.find(([, item]) => String(item.regulation_version_id) === params.get('version')
    && (!params.get('adoption') || String(item.adoption_id) === params.get('adoption')));
  const [key, active] = versions.find(([id]) => id === activeKey) || linked || versions[0] || [];
  const summary = summaries.get(key);
  const runId = (previousRun && previousRun.key === key ? previousRun.id : null) || summary?.id;
  const details = useLoad(active ? '/regulations/versions/' + active.regulation_version_id : null);
  const result = useLoad(runId ? '/ai/evaluations/structured/' + runId : null);
  const history = useLoad(active && historyPage ? '/ai/evaluations/structured/history?' + new URLSearchParams({
    version: active.regulation_version_id,
    ...(active.adoption_id ? { adoption: active.adoption_id } : {}),
    page: historyPage, pageSize: 10,
  }) : null);
  const activeState = runId ? result : details;
  if (result.data?.id) runCacheRef.current.set(String(result.data.id), result.data);
  if (details.data?.id) versionCacheRef.current.set(String(details.data.id), details.data);
  const cachedRun = runId ? runCacheRef.current.get(String(runId)) || null : null;
  const cachedVersion = active?.regulation_version_id ? versionCacheRef.current.get(String(active.regulation_version_id)) || null : null;
  const run = (String(result.data?.id) === String(runId) && result.data) ? result.data : cachedRun;
  const version = (String(details.data?.id) === String(active?.regulation_version_id) && details.data) ? details.data : cachedVersion;
  const displayRun = run || (runId && activeState.loading ? result.data : null);
  const displayVersion = version || (!runId && activeState.loading ? details.data : null);
  const criteria = displayRun ? array(displayRun.results).map(row => ({ criterion: row.criterion, row })) : array(displayVersion?.criteria).map(criterion => ({ criterion }));
  const showInitialLoad = Boolean(activeState.error || (activeState.loading && !displayRun && !displayVersion));
  const isFetchingNew = Boolean(activeState.loading && ((runId && !run) || (!runId && !version)));
  const personalVisible = !canCheckOrganization || scope === 'personal';

  useEffect(() => {
    if (selectAll.current) selectAll.current.indeterminate = selectedItems.length > 0 && selectedItems.length < versions.length;
  }, [selectedItems.length, versions.length, personalVisible]);

  function setDay(value) {
    const nextDay = value || localDay();
    const remaining = selectedItems.filter(([, item]) => effective({ ...item, publication_status: 'PUBLISHED' }, nextDay));
    setSelected(remaining.map(([id]) => id));
    setNotice(remaining.length < selectedItems.length ? 'Đã bỏ chọn các quy chế ngoài thời gian hiệu lực.' : '');
    setDate(nextDay);
    setPreviousRun(null);
    setBatch(null);
  }

  function inspect(id) {
    setActiveKey(id);
    setPreviousRun(null);
    setMobileDetail(true);
    setCriteriaFilter('all');
    if (!directResults[id]) setDetailTab('structured');
    setError(null);
    if (window.matchMedia('(max-width: 767px)').matches) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => detailHeading.current?.focus({ preventScroll: true }));
    }
  }

  async function evaluate(items, previous = 0) {
    if (busy || !items.length) return;
    cancelBatchRef.current = false;
    setBusy(true);
    setError(null);
    setNotice('');
    const failures = [];
    const total = previous + items.length;
    let completed = previous;
    let firstSuccess;
    let usedRuleEngine = false;
    setBatch({ completed, total, failures: [], cancelled: false });
    try {
      for (const [id, item] of items) {
        if (cancelBatchRef.current) break;
        const payload = {
          regulation_version_id: Number(item.regulation_version_id),
          evaluation_date: date,
          ...(item.adoption_id ? { adoption_id: Number(item.adoption_id) } : {}),
        };
        let aiOk = false;
        let ruleOk = false;
        let lastErr = null;
        try {
          const direct = await api('/ai/evaluations/direct', 'POST', payload);
          setDirectResults(prev => ({ ...prev, [id]: direct }));
          aiOk = true;
        } catch (aiErr) {
          lastErr = aiErr;
        }
        try {
          const completedRun = await api('/ai/evaluations/structured', 'POST', payload);
          usedRuleEngine = true;
          ruleOk = true;
          setFreshSummaries(prev => ({ ...prev, [id]: {
            ...completedRun, history_count: Number(summaries.get(id)?.history_count || 0) + 1,
            criterion_count: array(completedRun.results).length, met_count: array(completedRun.results).filter(row => row.conclusion === 'MET').length,
          } }));
          if (!aiOk) {
            setFallbackNotices(prev => ({ ...prev, [id]: 'Đã đối chiếu theo tiêu chí chuẩn.' }));
          } else {
            setFallbackNotices(prev => { const next = { ...prev }; delete next[id]; return next; });
          }
        } catch (ruleErr) {
          lastErr = ruleErr;
        }
        if (aiOk || ruleOk) {
          firstSuccess ??= id;
          completed++;
          setBatch({ completed, total, failures: [...failures], cancelled: false });
        } else {
          failures.push({ item: [id, item], error: lastErr });
        }
      }
      if (usedRuleEngine) await latest.reload();
      if (firstSuccess) {
        setDetailTab('structured');
        inspect(firstSuccess);
      }
    } finally {
      setBatch({ completed, total, failures, cancelled: cancelBatchRef.current });
      setBusy(false);
    }
  }

  async function download(url, name, data) {
    setError(null);
    setDownloading(name);
    try { await saveBlob(url, name, data ? 'POST' : 'GET', data); }
    catch (err) { setError(err); }
    finally { setDownloading(null); }
  }

  async function createGoal(row) {
    setCreatingGoal(row.id);
    setError(null);
    try {
      const goal = await api('/kpi/from-ai-gap', 'POST', { source_result_id: row.id });
      setCreatedGoals(previous => ({ ...previous, [row.id]: goal?.id || true }));
    } catch (err) { setError(err); }
    finally { setCreatingGoal(null); }
  }

  async function evaluateDirect(item, itemKey) {
    if (!item || directBusy) return;
    setDirectBusy(true);
    setError(null);
    try {
      const data = await api('/ai/evaluations/direct', 'POST', {
        regulation_version_id: Number(item.regulation_version_id),
        evaluation_date: date,
        ...(item.adoption_id ? { adoption_id: Number(item.adoption_id) } : {}),
      });
      setDirectResults(previous => ({ ...previous, [itemKey]: data }));
      setDetailTab('ai');
    } catch (err) { setError(err); }
    finally { setDirectBusy(false); }
  }

  const directResult = key ? directResults[key] : null;
  const metCriteriaCount = displayRun ? criteria.filter(({ row }) => row?.conclusion === 'MET').length : 0;
  const unmetCriteriaCount = displayRun ? criteria.filter(({ row }) => row && row.conclusion !== 'MET').length : 0;
  const visibleCriteria = displayRun && criteriaFilter === 'unmet'
    ? criteria.filter(({ row }) => row && row.conclusion !== 'MET')
    : criteria;
  const hasEvidenceFiles = criteria.some(({ row }) => row?.evidence_files?.length > 0);

  return <Page title="Đối chiếu quy chế" description="Xem tiêu chí và kiểm tra hồ sơ theo ngày đối chiếu."
    actions={personalVisible ? <div data-tour="discovery-date"><Field label="Ngày đối chiếu"><input className={input} type="date" value={date} disabled={busy} onChange={event => setDay(event.target.value)} /></Field></div> : null}>
    <div data-discovery-scope={personalVisible ? 'personal' : 'organization'}>
    {canCheckOrganization && <div data-tour="discovery-scope"><VaultTabs value={scope} onChange={setScope} items={[['personal', 'Cá nhân'], ['organization', 'Tổ chức']]} /></div>}
    {!personalVisible && <OrganizationAssessment />}
    {personalVisible && <>
      {latest.error && <div className="mb-3 flex flex-wrap items-center gap-2"><ErrorMessage error={latest.error} /><button type="button" className={secondary} onClick={latest.reload}>Tải lại kết quả</button></div>}
      <div className="assessment-workspace items-start" data-mobile-detail={mobileDetail && !!active}>
        <section className={panel + ' assessment-sidebar lg:sticky lg:top-4'} data-tour="discovery-sidebar">
          <h2 className="text-lg font-bold" ref={listHeading} tabIndex={-1}>Quy chế đang áp dụng</h2>
          <Load state={docs}>
            {versions.length ? <>
              <div className="mt-3 space-y-2.5">
                <input
                  type="search"
                  className={input}
                  placeholder="Tìm nhanh theo tên hoặc mã quy chế..."
                  value={listSearch}
                  onChange={e => setListSearch(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['all', `Tất cả (${versions.length})`],
                    ['met', 'Đạt'],
                    ['unmet', 'Chưa đạt'],
                    ['unchecked', 'Chưa xét'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStatusFilter(id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        statusFilter === id
                          ? 'bg-[#154696] text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="assessment-toolbar" data-tour="discovery-evaluate">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                  <input ref={selectAll} type="checkbox" className="accent-brand-600" disabled={busy} checked={visibleVersions.length > 0 && visibleVersions.every(([id]) => selected.includes(id))}
                    onChange={event => setSelected(event.target.checked ? [...new Set([...selected, ...visibleVersions.map(([id]) => id)])] : selected.filter(id => !visibleVersions.some(([vid]) => vid === id)))} />
                  Chọn tất cả ({visibleVersions.length})
                </label>
                <div className="flex items-center gap-1.5">
                  {busy && (
                    <button type="button" className="px-3 py-2 rounded-xl text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 transition-colors" onClick={() => { cancelBatchRef.current = true; }}>
                      Dừng
                    </button>
                  )}
                  <button type="button" className={button} disabled={busy || !selectedItems.length} onClick={() => evaluate(selectedItems)}>
                    {busy ? 'Đang đối chiếu…' : selectedItems.length ? 'Đối chiếu (' + selectedItems.length + ')' : 'Đối chiếu'}
                  </button>
                </div>
              </div>
              {batch && (
                <div className="mt-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 p-2.5 space-y-1.5" aria-live="polite">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span>{busy ? 'Đang đối chiếu hàng loạt…' : batch.cancelled ? 'Đã dừng đối chiếu:' : 'Hoàn tất đối chiếu:'}</span>
                    <span className="font-mono text-[#154696] dark:text-blue-300">{batch.completed}/{batch.total} quy chế</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#154696] transition-all duration-300"
                      style={{ width: `${batch.total ? Math.round((batch.completed / batch.total) * 100) : 0}%` }}
                    />
                  </div>
                  {!busy && batch.failures.map(({ item: [id, item], error: failure }) => <div key={id} className="text-xs"><strong>{item.name}</strong><ErrorMessage error={failure} /></div>)}
                  {!busy && batch.failures.length > 0 && <button type="button" className={secondary + ' !py-1.5 !text-xs'} onClick={() => evaluate(batch.failures.map(entry => entry.item), batch.completed)}>Thử lại mục lỗi</button>}
                </div>
              )}
              {!visibleVersions.length ? (
                <p className="py-6 text-center text-xs text-slate-500">Không có quy chế nào khớp bộ lọc.</p>
              ) : (
              <ul className="assessment-list max-h-[calc(100vh-320px)] min-h-[320px] overflow-y-auto pr-1">
                {visibleVersions.map(([id, item]) => {
                  const last = summaries.get(id);
                  const formatSource = src => src.context_type === 'ORGANIZATION'
                    ? orgs.find(org => String(org.id) === String(src.organization_id))?.name || 'Tổ chức #' + src.organization_id
                    : src.context_type === 'OWNER' ? 'Do tôi tạo' : 'Kho cá nhân';
                  const scopeLabel = item.merged_sources?.length > 1
                    ? [...new Set(item.merged_sources.map(formatSource))].join(' + ')
                    : formatSource(item);
                  const pct = last && Number(last.criterion_count) > 0
                    ? Math.round((Number(last.met_count || 0) / Number(last.criterion_count)) * 100)
                    : null;
                  return <li key={id} className="assessment-row" data-active={id === key}>
                    <label className="assessment-check" title={'Chọn để đối chiếu: ' + item.name}>
                      <input type="checkbox" className="accent-brand-600" aria-label={'Chọn ' + item.name + ' · ' + scopeLabel}
                        checked={selected.includes(id)} disabled={busy}
                        onChange={event => setSelected(event.target.checked ? [...selected, id] : selected.filter(value => value !== id))} />
                    </label>
                    <button type="button" className="assessment-open" aria-current={id === key ? 'true' : undefined} onClick={() => inspect(id)}>
                      <span className="flex items-start justify-between gap-2">
                        <strong className="min-w-0 break-words leading-snug">{item.name}</strong>
                        <span className="assessment-view-label shrink-0" style={{ visibility: id === key ? 'visible' : 'hidden' }} aria-hidden={id !== key}>Đang xem</span>
                      </span>
                      <span className="vault-meta block mt-0.5 truncate" title={`${item.version_label} · ${scopeLabel}`}>{scopeLabel} · {item.version_label}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-1.5">
                        {last ? <>
                          <AssessmentBadge run={last} />
                          <span className="vault-meta">{last.met_count}/{last.criterion_count} đạt</span>
                          {directResults[id] && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300">
                              <Sparkles size={10} /> Có AI
                            </span>
                          )}
                        </> : directResults[id] ? <>
                          <AssessmentBadge run={directResults[id]} />
                          <span className="vault-meta">AI tham khảo</span>
                        </> : <span className="vault-meta">{latest.loading ? 'Đang tải kết quả…' : latest.error ? 'Chưa tải được kết quả' : 'Chưa đối chiếu'}</span>}
                      </span>
                      {pct !== null && last?.conclusion !== 'NOT_APPLICABLE' && (
                        <span className="mt-1.5 block h-1 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                          <span
                            className={`block h-full rounded-full ${last.conclusion === 'MET' ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                      )}
                    </button>
                  </li>;
                })}
              </ul>
              )}
            </> : <Empty action={<Link className={secondary} to="/regulations">Xem kho quy chế</Link>}>Chưa có quy chế nào có hiệu lực vào ngày này.</Empty>}
          </Load>
          {notice && <p role="status" className="vault-meta mt-3">{notice}</p>}
        </section>
        <section className={panel + ' assessment-detail min-h-[680px]'} aria-labelledby="assessment-detail-heading" data-tour="discovery-detail">
          <button type="button" className={secondary + ' assessment-back mb-3'} onClick={() => {
            setMobileDetail(false);
            requestAnimationFrame(() => listHeading.current?.focus());
          }}>Về danh sách quy chế</button>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <h2 id="assessment-detail-heading" className="min-w-0 break-words text-lg font-bold" ref={detailHeading} tabIndex={-1}>{active?.name || 'Chi tiết đối chiếu'}</h2>
              {summary && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <button type="button" className="font-semibold text-slate-600 hover:text-[#154696] dark:text-slate-300 dark:hover:text-blue-300 underline-offset-2 hover:underline transition-colors" onClick={() => setHistoryPage(1)}>
                    Lịch sử chạy ({summary.history_count})
                  </button>
                  {previousRun?.key === key && (
                    <button type="button" className="inline-flex items-center gap-1 font-semibold text-[#154696] hover:underline dark:text-blue-300" onClick={() => setPreviousRun(null)}>
                      <RotateCcw size={13} /> Về kết quả mới nhất
                    </button>
                  )}
                </div>
              )}
            </div>
            {active && (
              <button type="button" className={button + ' shrink-0'} disabled={busy || directBusy} onClick={() => evaluate([[key, active]])}>
                {busy ? 'Đang đối chiếu…' : 'Đối chiếu ngay'}
              </button>
            )}
          </div>
          <ErrorMessage error={error} />
          {active && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700" role="tablist">
              <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailTab === 'structured'}
                  onClick={() => setDetailTab('structured')}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 sm:gap-2 pb-2.5 px-1 -mb-px text-sm font-bold border-b-2 transition-colors ${
                    detailTab === 'structured'
                      ? 'border-[#154696] text-[#154696] dark:border-blue-400 dark:text-blue-300'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <span>Đối chiếu chuẩn</span>
                  {displayRun && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${detailTab === 'structured' ? 'bg-[#eaf1fb] text-[#154696] dark:bg-blue-950 dark:text-blue-200' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                      {metCriteriaCount}/{criteria.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailTab === 'ai'}
                  onClick={() => setDetailTab('ai')}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 pb-2.5 px-1 -mb-px text-sm font-bold border-b-2 transition-colors ${
                    detailTab === 'ai'
                      ? 'border-amber-600 text-amber-700 dark:border-amber-400 dark:text-amber-300'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Sparkles size={14} className={detailTab === 'ai' ? 'shrink-0 text-amber-600 dark:text-amber-400' : 'shrink-0 text-amber-500'} />
                  <span>AI phân tích<span className="hidden sm:inline"> (Tham khảo)</span></span>
                  {directResult && (
                    <span className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200">
                      {conclusionLabel(directResult.conclusion)}
                    </span>
                  )}
                </button>
              </div>
              {detailTab === 'ai' && directResult && (
                <button
                  type="button"
                  className="mb-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200 transition-colors disabled:opacity-50"
                  disabled={directBusy || busy}
                  onClick={() => evaluateDirect(active, key)}
                >
                  <Sparkles size={12} /> {directBusy ? 'Đang chạy lại…' : 'Chạy lại AI'}
                </button>
              )}
            </div>
          )}

          {detailTab === 'ai' && active && (
            directResult ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="flex items-center gap-1.5 text-sm text-amber-900 dark:text-amber-200"><Sparkles size={15} /> Nhận định tổng quan từ AI (tham khảo)</strong>
                    <AssessmentBadge run={directResult} />
                  </div>
                  <p className="mt-2 text-sm text-slate-800 dark:text-slate-100 leading-relaxed">{directResult.summary}</p>
                  <p className="vault-meta mt-1.5">Nguồn đọc: {directResult.source_mode === 'SOURCE_DOCUMENT' ? 'Văn bản quy chế gốc' : 'Tóm tắt tiêu chí'} · Đã xét {directResult.achievements_evaluated} thành tích</p>
                </div>

                {!!directResult.criteria_assessment?.length && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Phân tích từng điều khoản ({directResult.criteria_assessment.length})</h3>
                    <ul className="space-y-2">
                      {directResult.criteria_assessment.map((c, idx) => (
                        <li
                          key={idx}
                          className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-3.5 text-sm border-l-4 ${
                            c.status === 'MET' ? 'border-l-emerald-500' : c.status === 'NOT_MET' ? 'border-l-rose-500' : 'border-l-amber-500'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{c.criterion_title}</span>
                            <AssessmentBadge run={{ conclusion: c.status }} />
                          </div>
                          {c.evidence_from_achievements && <p className="vault-meta mt-1.5">Minh chứng: {c.evidence_from_achievements}</p>}
                          {c.gap && <p className="mt-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">Còn thiếu: {c.gap}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!!directResult.matched_achievements?.length && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">Thành tích phù hợp ({directResult.matched_achievements.length})</h3>
                    <ul className="space-y-1.5 text-sm">
                      {directResult.matched_achievements.map((m, idx) => (
                        <li key={idx}><strong className="text-slate-900 dark:text-slate-100">{m.title}:</strong> <span className="text-slate-700 dark:text-slate-300">{m.reason}</span></li>
                      ))}
                    </ul>
                  </div>
                )}

                {!!directResult.missing_or_next_steps?.length && (
                  <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#154696] dark:text-blue-300 mb-1.5">Gợi ý bước tiếp theo</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 dark:text-slate-200">
                      {directResult.missing_or_next_steps.map((step, idx) => <li key={idx}>{step}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 p-6 text-center space-y-3">
                <p className="text-sm text-slate-700 dark:text-slate-300">Chưa có bản phân tích AI cho quy chế này.</p>
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border border-[#f6dc8a] bg-[#fef7e0] text-[#9a6b00] hover:bg-[#fdeeb9] transition-colors disabled:opacity-50"
                  disabled={directBusy || busy}
                  onClick={() => evaluateDirect(active, key)}
                >
                  <Sparkles size={15} /> {directBusy ? 'AI đang đọc hồ sơ…' : 'Chạy AI đọc & đánh giá ngay'}
                </button>
              </div>
            )
          )}

          {detailTab === 'structured' && (!active ? <p className="vault-meta mt-3">Tiêu chí và kết quả sẽ hiện ở đây khi có quy chế để xem.</p> :
            showInitialLoad ? <Load state={activeState} variant="detail">{null}</Load> :
            <div className={isFetchingNew ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              {!(displayRun || displayVersion) ? (
                <div className="mt-4" role="status" aria-busy="true">
                  <SkeletonDetail />
                  <span className="sr-only">Đang tải chi tiết…</span>
                </div>
              ) : <>
              {displayRun && <div className="assessment-run-header mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AssessmentBadge run={displayRun} />
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {metCriteriaCount}/{criteria.length} tiêu chí đạt
                    </span>
                  </div>
                  {displayRun.conclusion === 'NOT_APPLICABLE' && (
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {notApplicableHint(displayVersion || version)}
                    </p>
                  )}
                  <p className="vault-meta">Ngày xét <DateText value={displayRun.evaluation_date} />{displayRun.completed_at && ' · Chạy lúc ' + new Date(displayRun.completed_at).toLocaleString('vi-VN')}</p>
                  {(String(displayRun.evaluation_date).slice(0, 10) !== date || displayRun.stale || previousRun?.key === key) && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                    {displayRun.stale ? 'Hồ sơ đã thay đổi. Hãy bấm "Đối chiếu ngay" để cập nhật kết quả.' : 'Đang hiển thị kết quả lần trước.'}
                  </p>}
                </div>
                {displayRun.conclusion !== 'NOT_APPLICABLE' && hasEvidenceFiles && (
                  <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-[#eaf1fb] text-[#154696] border border-[#93b4e8] hover:bg-[#d4e2f7] dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-200 transition-colors disabled:opacity-50 shrink-0" disabled={downloading !== null}
                    onClick={() => download('/ai/export-dossier-zip', 'minh-chung.zip', { runId: displayRun.id })}><FileArchive size={16} /> Tải minh chứng (ZIP)</button>
                )}
              </div>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {displayRun ? 'Kết quả từng tiêu chí' : 'Tiêu chí cần đạt'} ({displayRun ? `${metCriteriaCount}/${criteria.length} đạt` : criteria.length})
                </h3>
                {displayRun && unmetCriteriaCount > 0 && metCriteriaCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCriteriaFilter('all')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${criteriaFilter === 'all' ? 'bg-[#154696] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}
                    >
                      Tất cả ({criteria.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCriteriaFilter('unmet')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${criteriaFilter === 'unmet' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'}`}
                    >
                      Cần bổ sung ({unmetCriteriaCount})
                    </button>
                  </div>
                )}
              </div>
              {!visibleCriteria.length && <p className="vault-meta mt-2">{criteria.length ? 'Không có tiêu chí chưa đạt.' : 'Phiên bản này chưa có tiêu chí.'}</p>}
              <ul className="assessment-criteria mt-2.5 space-y-2.5">
                {visibleCriteria.map(({ criterion, row }, index) => {
                  const missing = row && ['NOT_MET', 'INSUFFICIENT_DATA'].includes(row.conclusion);
                  const needsLess = row && ['lte', 'eq'].includes(row.missing_details?.comparator)
                    && row.target_value != null && Number(row.actual_value) > Number(row.target_value);
                  const manualReview = row?.conclusion === 'INSUFFICIENT_DATA' && criterion?.coverage_status === 'MANUAL';
                  const canAdd = missing && !criterion?.is_exclusion && !needsLess;
                  const type = criterion?.rule?.filters?.find(filter => filter.field === 'achievement_type_id' && filter.operator === 'eq');
                  const addParams = new URLSearchParams({ add: '1', criterion: criterion?.title || '', ...(type ? { type: type.value } : {}) });
                  const borderAccent = manualReview
                    ? 'border-l-amber-500'
                    : row?.conclusion === 'MET'
                    ? 'border-l-emerald-500'
                    : row?.conclusion === 'NOT_MET'
                    ? 'border-l-rose-500'
                    : row?.conclusion === 'INSUFFICIENT_DATA'
                    ? 'border-l-amber-500'
                    : 'border-l-slate-300 dark:border-l-slate-700';
                  return <li key={row?.id || criterion?.id || index} className={`!pl-4 !pr-4 !py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 !border-l-4 ${borderAccent}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <strong className="text-sm text-slate-900 dark:text-slate-100 leading-snug">{criterion?.title || 'Tiêu chí'}</strong>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {row?.actual_value != null && (
                          <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {row.actual_value}{row.target_value != null ? `/${row.target_value}` : ''} {row.measure_unit}
                          </span>
                        )}
                        {manualReview ? <span className="vault-status assessment-warning">Cần hội đồng rà soát</span> : row && <AssessmentBadge run={row} />}
                      </div>
                    </div>
                    {row && row.conclusion !== 'MET' && missingText(row.missing_details) && <p className="mt-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">{missingText(row.missing_details)}</p>}
                    {!!row?.evidence_files?.length && (() => {
                      const files = row.evidence_files;
                      const isExpanded = Boolean(expandedEvidence[row.id]);
                      const visibleFiles = isExpanded ? files : files.slice(0, 3);
                      const hiddenCount = files.length - visibleFiles.length;
                      return <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {visibleFiles.map(file => (
                          <button
                            key={file.id}
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-[#154696] hover:border-[#93b4e8] hover:bg-[#eaf1fb] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700 transition-colors max-w-full disabled:opacity-50"
                            disabled={downloading !== null}
                            onClick={() => download('/evidence-files/' + file.id + '/download', file.original_filename)}
                          >
                            <Paperclip size={12} className="shrink-0" />
                            <span className="truncate max-w-[240px]" title={file.original_filename}>{file.original_filename}</span>
                          </button>
                        ))}
                        {files.length > 3 && (
                          <button
                            type="button"
                            className="inline-flex items-center rounded-lg border border-[#bfd4f5] bg-[#eaf1fb] px-2.5 py-1.5 text-xs font-semibold text-[#154696] hover:bg-[#d4e2f7] dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-200 transition-colors"
                            onClick={() => setExpandedEvidence(prev => ({ ...prev, [row.id]: !isExpanded }))}
                          >
                            {hiddenCount > 0 ? `+${hiddenCount} minh chứng khác` : 'Thu gọn'}
                          </button>
                        )}
                      </div>;
                    })()}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {criterion?.source_reference ? <span>Căn cứ: {criterion.source_reference}</span> : <span />}
                      <details className="w-full">
                        <summary className="cursor-pointer select-none text-xs font-medium text-slate-500 hover:text-[#154696] dark:text-slate-400 dark:hover:text-blue-300">
                          Xem điều kiện chi tiết
                        </summary>
                        <div className="vault-meta mt-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 p-2.5 border border-slate-200/70 dark:border-slate-800">
                          <RegulationRuleDescription rule={criterion?.rule || criterion?.rule_json} catalog={catalog.data?.achievementTypes} coverageStatus={criterion?.coverage_status} />
                        </div>
                      </details>
                    </div>
                    {missing && !manualReview && <div className="mt-2.5 flex flex-wrap gap-2">
                      {canAdd && <Link className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-[#eaf1fb] text-[#154696] border border-[#bfd4f5] hover:bg-[#d4e2f7] dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-200 transition-colors" to={'/achievements?' + addParams}><Plus size={14} /> Bổ sung thành tích</Link>}
                      {(row.conclusion === 'INSUFFICIENT_DATA' || needsLess || criterion?.is_exclusion) && <Link className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 transition-colors" to="/achievements">Kiểm tra dữ liệu đã nhập</Link>}
                      {(() => {
                        const linkedGoalId = createdGoals[row.id] || row.linked_goal_id;
                        if (linkedGoalId) {
                          return <Link className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-[#fef7e0] text-[#9a6b00] border border-[#f6dc8a] hover:bg-[#fdeeb9] dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300 transition-colors" to={linkedGoalId === true ? '/kpi' : '/kpi?goal=' + linkedGoalId}>Xem mục tiêu</Link>;
                        }
                        if (!displayRun?.stale && ['NOT_MET', 'INSUFFICIENT_DATA'].includes(row?.conclusion) && !criterion?.is_exclusion && !needsLess && (Number(row.missing_details?.remaining) > 0 || Number(row.target_value ?? 0) > Number(row.actual_value ?? 0))) {
                          return <button type="button" className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-[#fef7e0] text-[#9a6b00] border border-[#f6dc8a] hover:bg-[#fdeeb9] dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300 transition-colors disabled:opacity-50" disabled={creatingGoal !== null} onClick={() => createGoal(row)}>{creatingGoal === row.id ? 'Đang tạo…' : 'Tạo mục tiêu'}</button>;
                        }
                        return null;
                      })()}
                    </div>}
                  </li>;
                })}
              </ul>
              </>}
            </div>)}
        </section>
      </div>
      <Modal open={historyPage > 0} title="Lịch sử đối chiếu" subtitle={active?.name} onClose={() => setHistoryPage(0)}>
        <Load state={history}>
          <ul className="space-y-2">{array(history.data).map(entry => <li key={entry.id}>
            <button type="button" className={secondary + ' w-full flex-wrap !justify-between'} onClick={() => {
              setPreviousRun({ key, id: entry.id }); setHistoryPage(0);
            }}><span>Xét <DateText value={entry.evaluation_date} />{entry.completed_at && ' · ' + new Date(entry.completed_at).toLocaleString('vi-VN')}</span><AssessmentBadge run={entry} /></button>
          </li>)}</ul>
          {!array(history.data).length && <Empty>Chưa có lượt đối chiếu.</Empty>}
          {Number(summary?.history_count) > 10 && <NumberedPagination page={historyPage} totalPages={Math.ceil(Number(summary.history_count) / 10)} onPageChange={setHistoryPage} />}
        </Load>
      </Modal>
    </>}
    </div>
  </Page>;
}

function AssessmentBadge({ run }) {
  return <span className={'vault-status ' + (run.conclusion === 'MET' ? 'is-positive' : run.conclusion === 'NOT_MET' ? 'is-muted' : run.conclusion === 'INSUFFICIENT_DATA' ? 'assessment-warning' : '')}>
    {conclusionLabel(run.conclusion)}{run.completion_percent != null ? ' · ' + run.completion_percent + '%' : ''}
  </span>;
}
