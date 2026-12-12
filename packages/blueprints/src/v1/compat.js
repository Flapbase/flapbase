export function caseProjection(kind, status, purpose) {
  const primary = {
    request: 'request',
    next_step: 'task',
    decision: 'decision',
    deliverable: 'deliverable',
    exception: 'exception',
  }[kind]
  const secondary =
    kind === 'decision' && purpose === 'approval'
      ? 'approval'
      : kind === 'request' && purpose === 'review'
        ? 'review'
        : kind === 'exception' && purpose === 'escalation'
          ? 'escalation'
          : null
  return {
    primary,
    secondary,
    source_status: status,
    approval_result: secondary === 'approval' && ['approved', 'declined'].includes(status) ? status : null,
    received: kind === 'deliverable' && status === 'received',
    acceptance_result: null,
  }
}

export function offerKeys(s) {
  const base = [s.workspace_id, s.project_id, s.origin, s.origin === 'booking' ? s.offer_id : s.listing_id]
  const v = s.origin === 'booking' ? 'rev:' + s.revision : 'release:' + s.release_id
  return { offering: base, revision: [...base, v] }
}
