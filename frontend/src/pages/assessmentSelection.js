export function assessmentContexts(contexts) {
  // Multiple memberships can expose the same adoption. The API runs one
  // assessment per adoption, so only distinct executable contexts are selectable.
  return [...new Map(contexts.map(context => [
    String(context.regulation_version_id) + ':' + (context.adoption_id ?? 'owner'),
    context,
  ])).entries()];
}

function contextPriority(context) {
  if (context.context_type === 'ORGANIZATION') {
    const isAncestor = context.organization_id != null
      && context.member_organization_id != null
      && String(context.organization_id) !== String(context.member_organization_id);
    return isAncestor ? 4 : 3;
  }
  if (context.context_type === 'PERSONAL') return 2;
  return 1;
}

/**
 * Gộp các context trùng cùng một regulation_version_id (ví dụ khi Khoa share lên Trường
 * và Trường chấp nhận thành quy chế nội bộ), ưu tiên giữ bản cấp cao hơn và gắn danh sách nguồn.
 */
export function deduplicateAssessmentContexts(contexts) {
  const byVersion = new Map();
  for (const [, context] of assessmentContexts(contexts)) {
    const versionKey = String(context.regulation_version_id);
    const existing = byVersion.get(versionKey);
    const sourceEntry = {
      context_type: context.context_type,
      organization_id: context.organization_id ?? null,
      source_type: context.source_type ?? null,
    };
    if (!existing) {
      byVersion.set(versionKey, { ...context, merged_sources: [sourceEntry] });
      continue;
    }
    const merged_sources = [...existing.merged_sources, sourceEntry];
    const preferred = contextPriority(context) > contextPriority(existing) ? context : existing;
    byVersion.set(versionKey, { ...preferred, merged_sources });
  }
  return [...byVersion.values()].map(item => [
    String(item.regulation_version_id) + ':' + (item.adoption_id ?? 'owner'),
    item,
  ]);
}

export function effective(version, day) {
  return version.publication_status === 'PUBLISHED'
    && Boolean(version.effective_from)
    && String(version.effective_from).slice(0, 10) <= day
    && (!version.effective_to || String(version.effective_to).slice(0, 10) >= day);
}
