import { useCallback, useEffect, useId, useState } from 'react'
import { CheckCircle2, FileSearch, RotateCcw, ShieldAlert, ShieldCheck, UserPlus, XCircle } from 'lucide-react'
import {
  decideAdminVerification, fetchAuthDocument, getAdminVerification, listAdminVerifications, provisionStaff,
} from './ui/accountApi.js'
import AiDraftButton from './ui/AiDraftButton.jsx'
import DocumentViewer from './ui/DocumentViewer.jsx'
import { AriaListbox, DoubleBezelCard, RadixDialog, RadixTabs, RiskBadge } from './ui/RadixUI.jsx'

export default function VerificationsQueue({ runtime }) {
  const token = runtime.token
  const idPrefix = useId()
  const [statusTab, setStatusTab] = useState('under_review')
  const [roleFilter, setRoleFilter] = useState('')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [docAsset, setDocAsset] = useState(null)
  const [decisionNote, setDecisionNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [drawerStatus, setDrawerStatus] = useState(null)

  const [staffOpen, setStaffOpen] = useState(false)
  const [staffForm, setStaffForm] = useState({ email: '', fullName: '', role: 'reviewer', department: '', designation: '', preVerify: true })
  const [staffStatus, setStaffStatus] = useState(null)

  const loadQueue = useCallback(() => {
    if (!token) {
      setRows([])
      setLoading(false)
      return
    }
    setLoading(true)
    listAdminVerifications(token, {
      status: statusTab === 'all' ? '' : statusTab,
      role: roleFilter,
      search: search.trim(),
    })
      .then(data => setRows(data?.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }, [token, statusTab, roleFilter, search, runtime.epoch])

  useEffect(() => {
    loadQueue()
  }, [loadQueue])

  async function openInspector(userId) {
    if (!token) return
    setDrawerOpen(true)
    setSelected(null)
    if (docAsset?.url) URL.revokeObjectURL(docAsset.url)
    setDocAsset(null)
    setDecisionNote('')
    setDrawerStatus(null)
    try {
      const full = await getAdminVerification(token, userId)
      setSelected(full)
      if (full?.onboarding?.documentUrl) {
        const fetched = await fetchAuthDocument(token, full.onboarding.documentUrl, {
          fileName: full.onboarding.fileName,
          mimeType: full.onboarding.mimeType,
        })
        setDocAsset(fetched)
      }
    } catch (err) {
      setDrawerStatus({ kind: 'error', text: err.message })
    }
  }

  async function handleDecision(action) {
    if (!token || !selected || busy) return
    if (action === 'REJECT' && !decisionNote.trim()) {
      setDrawerStatus({ kind: 'error', text: 'Provide a clear reason when rejecting a verification submission.' })
      return
    }
    setBusy(true)
    setDrawerStatus(null)
    try {
      const updated = await decideAdminVerification(token, selected.id, {
        action,
        reason: decisionNote.trim() || (
          action === 'REQUEST_REUPLOAD'
            ? 'Administrator granted document re-upload access. Please submit a clear, complete scan.'
            : 'Verified against uploaded institutional document.'
        ),
        notes: decisionNote.trim(),
      })
      setSelected(updated)
      const statusMsg = action === 'REQUEST_REUPLOAD'
        ? `Re-upload access granted and notification email queued for ${selected.email}.`
        : action === 'APPROVE'
          ? `Account approved and activation email queued for ${selected.email}.`
          : `Verification updated: ${updated.onboarding?.status}`
      setDrawerStatus({ kind: 'success', text: statusMsg })
      loadQueue()
      runtime.refresh?.()
    } catch (err) {
      setDrawerStatus({ kind: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  async function handleProvision(e) {
    e.preventDefault()
    if (!token) return
    setStaffStatus(null)
    try {
      const created = await provisionStaff(token, staffForm)
      setStaffStatus({ kind: 'success', text: `Created account for ${created.role}: ${created.email}` })
      setStaffForm({ email: '', fullName: '', role: 'reviewer', department: '', designation: '', preVerify: true })
      loadQueue()
    } catch (err) {
      setStaffStatus({ kind: 'error', text: err.message })
    }
  }

  const ob = selected?.onboarding || {}
  const ocr = ob.ocrSummary || {}
  const extracted = ocr?.aiVerification?.extractedFields || {}

  return (
    <div className="cs-section" style={{ display: 'grid', gap: 18 }}>
      <DoubleBezelCard
        title="Account & Document Verification Queue"
        subtitle="Inspect uploaded student IDs, partner trust deeds, and staff credentials before activating accounts"
        action={
          <button type="button" className="cs-button cs-primary cs-small" onClick={() => setStaffOpen(true)}>
            <UserPlus size={14} /> Add Staff Member
          </button>
        }
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <RadixTabs
              value={statusTab}
              onValueChange={setStatusTab}
              items={[
                { value: 'under_review', label: 'Under Review' },
                { value: 'pending', label: 'Pending Upload' },
                { value: 'verified', label: 'Verified' },
                { value: 'rejected', label: 'Rejected' },
                { value: 'all', label: 'All Records' },
              ]}
            />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ width: 170 }}>
                <AriaListbox
                  value={roleFilter}
                  options={[
                    { value: '', label: 'All Roles' },
                    { value: 'student', label: 'Students' },
                    { value: 'agency', label: 'CSR Agencies' },
                    { value: 'reviewer', label: 'Reviewers' },
                    { value: 'committee', label: 'Committee' },
                  ]}
                  onChange={setRoleFilter}
                />
              </div>
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Filter by name or email..."
                style={{ minHeight: 38, padding: '6px 12px', borderRadius: 12, border: '1px solid var(--cs-line)', background: '#ffffff' }}
              />
            </div>
          </div>

          {loading ? (
            <p className="cs-muted">Loading verification records...</p>
          ) : rows.length ? (
            <div style={{ display: 'grid', gap: 8 }}>
              {rows.map(row => (
                <div
                  key={row.userId}
                  onClick={() => openInspector(row.userId)}
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: 'var(--cs-bg)',
                    border: '1px solid var(--cs-line)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong style={{ display: 'block', fontSize: 14.5 }}>{row.user?.fullName} ({row.user?.role})</strong>
                    <span style={{ fontSize: 12.5, color: 'var(--cs-muted)' }}>
                      {row.user?.email} | Doc: {row.documentType || 'Not uploaded'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <RiskBadge score={row.riskScore} level={row.riskLevel} />
                    <span className={`cs-status ${row.isVerified ? 'cs-success' : row.status === 'rejected' ? 'cs-muted' : 'cs-attention'}`}>
                      {row.status}
                    </span>
                    <button type="button" className="cs-button cs-small">
                      <FileSearch size={14} /> Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="cs-muted">
              {token ? 'No verification records match the active filter.' : 'Sign in with an Institutional Admin account to load pending verification requests.'}
            </p>
          )}
        </div>
      </DoubleBezelCard>

      <RadixDialog
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        drawer
        title={selected ? `${selected.fullName} (${selected.role})` : 'Loading verification details...'}
        subtitle={selected?.email || ''}
      >
        {selected && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span className={`cs-status ${ob.isVerified ? 'cs-success' : 'cs-attention'}`}>{ob.status}</span>
              <RiskBadge score={ob.riskScore ?? 0} level={ob.riskLevel || 'LOW'} />
            </div>

            {docAsset ? (
              <DocumentViewer
                blob={docAsset.blob}
                blobUrl={docAsset.url}
                fileName={docAsset.fileName}
                mimeType={docAsset.mimeType}
                minHeight={260}
              />
            ) : (
              <div className="cs-notice">No uploaded document file attached yet.</div>
            )}

            <div style={{ padding: 12, borderRadius: 12, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)', display: 'grid', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>Document Readout &amp; Consistency</strong>
              <span style={{ fontSize: 12.5 }}>
                Reading confidence: {Math.round((ocr.aggregateConfidence || 0) * 100)}%
              </span>
              <span style={{ fontSize: 12.5 }}>{ocr?.aiVerification?.summary || 'Ready for manual review.'}</span>
              {Object.keys(extracted).length > 0 && (
                <dl className="cs-record">
                  {Object.entries(extracted).map(([k, v]) => (
                    <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>
                  ))}
                </dl>
              )}
            </div>

            {(ob.riskFactors || []).length > 0 && (
              <div style={{ display: 'grid', gap: 4 }}>
                <strong style={{ fontSize: 13 }}>Review Alerts</strong>
                {ob.riskFactors.map((rf, i) => (
                  <span key={i} style={{ fontSize: 12.5, color: 'var(--cs-muted)' }}>- [{rf.impact}] {rf.label}</span>
                ))}
              </div>
            )}

            <div className="cs-input">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor={`${idPrefix}-note`}>Verification decision note</label>
                <AiDraftButton
                  token={token}
                  task="onboarding_verify_note"
                  label="Draft note"
                  context={{ name: selected.fullName, role: selected.role, notes: decisionNote }}
                  onDraft={setDecisionNote}
                />
              </div>
              <textarea id={`${idPrefix}-note`} rows={2} value={decisionNote} onChange={e => setDecisionNote(e.target.value)} placeholder="State approval confirmation or specific re-upload guidance..." />
            </div>

            {drawerStatus && (
              <div className={`cs-notice cs-${drawerStatus.kind}`}>
                {drawerStatus.kind === 'success' ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
                <span>{drawerStatus.text}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button type="button" className="cs-button cs-small" disabled={busy} onClick={() => handleDecision('REJECT')}>
                <XCircle size={14} /> Reject
              </button>
              <button
                type="button"
                className="cs-button cs-small"
                disabled={busy || !ob.hasDocument || ob.kycStatus === 'action_required'}
                title={!ob.hasDocument ? 'Student has not submitted a document yet' : ob.kycStatus === 'action_required' ? 'Re-upload access and email already sent' : 'Unlock re-upload and email the student automatically'}
                onClick={() => handleDecision('REQUEST_REUPLOAD')}
              >
                <RotateCcw size={14} /> {ob.kycStatus === 'action_required' ? 'Re-upload Mail Sent' : 'Allow Re-upload & Send Mail'}
              </button>
              <button type="button" className="cs-button cs-primary cs-small" disabled={busy} onClick={() => handleDecision('APPROVE')}>
                <ShieldCheck size={14} /> Approve & Activate
              </button>
            </div>
          </div>
        )}
      </RadixDialog>

      <RadixDialog
        open={staffOpen}
        onOpenChange={setStaffOpen}
        title="Add Reviewer or Committee Member"
        subtitle="Create a verified staff account directly without public sign-up"
      >
        <form onSubmit={handleProvision} style={{ display: 'grid', gap: 12 }}>
          <div className="cs-input">
            <label>Staff role<span className="cs-required-star" aria-hidden="true">*</span></label>
            <AriaListbox
              value={staffForm.role}
              options={[
                { value: 'reviewer', label: 'Verification Officer (Reviewer)' },
                { value: 'committee', label: 'Scholarship Committee Member' },
              ]}
              onChange={val => setStaffForm({ ...staffForm, role: val })}
            />
          </div>
          <div className="cs-input">
            <label>Full name<span className="cs-required-star" aria-hidden="true">*</span></label>
            <input required value={staffForm.fullName} onChange={e => setStaffForm({ ...staffForm, fullName: e.target.value })} />
          </div>
          <div className="cs-input">
            <label>Institutional email<span className="cs-required-star" aria-hidden="true">*</span></label>
            <input type="email" required value={staffForm.email} onChange={e => setStaffForm({ ...staffForm, email: e.target.value })} />
          </div>
          <div className="cs-fields">
            <div className="cs-input">
              <label>Department</label>
              <input value={staffForm.department} onChange={e => setStaffForm({ ...staffForm, department: e.target.value })} />
            </div>
            <div className="cs-input">
              <label>Designation</label>
              <input value={staffForm.designation} onChange={e => setStaffForm({ ...staffForm, designation: e.target.value })} />
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={staffForm.preVerify} onChange={e => setStaffForm({ ...staffForm, preVerify: e.target.checked })} />
            <span>Pre-verify staff identity immediately</span>
          </label>
          {staffStatus && <div className={`cs-notice cs-${staffStatus.kind}`}>{staffStatus.text}</div>}
          <button type="submit" className="cs-button cs-primary">Create Staff Account</button>
        </form>
      </RadixDialog>
    </div>
  )
}
