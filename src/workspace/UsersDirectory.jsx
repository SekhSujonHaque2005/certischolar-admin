import { useEffect, useId, useState } from 'react'
import { KeyRound, ShieldCheck, UserCheck, UserPlus, Users, UserX } from 'lucide-react'
import { call } from './api.js'
import EmptyScenario from './ui/EmptyScenario.jsx'
import { AriaListbox, DoubleBezelCard, RadixDialog, RadixTabs } from './ui/RadixUI.jsx'

const ROLE_TABS = [
  { value: 'all', label: 'All Roles' },
  { value: 'student', label: 'Students' },
  { value: 'reviewer', label: 'Reviewers' },
  { value: 'committee', label: 'Committee' },
  { value: 'agency', label: 'CSR Partners' },
  { value: 'admin', label: 'Admins' },
]

const ROLE_OPTIONS = [
  { value: 'student', label: 'Student' },
  { value: 'reviewer', label: 'Reviewer' },
  { value: 'committee', label: 'Committee Member' },
  { value: 'agency', label: 'CSR Agency Partner' },
  { value: 'admin', label: 'Institutional Admin' },
]

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active accounts' },
  { value: 'suspended', label: 'Suspended accounts' },
  { value: 'verified', label: 'Verified onboarding' },
  { value: 'under_review', label: 'Under review' },
  { value: 'pending', label: 'Pending onboarding' },
  { value: 'rejected', label: 'Rejected' },
]

const VERIFICATION_CHOICES = [
  { value: 'verified', label: 'Verified & Approved' },
  { value: 'under_review', label: 'Under Admin Review' },
  { value: 'pending', label: 'Pending Onboarding' },
  { value: 'rejected', label: 'Rejected' },
]

const EDUCATION_CHOICES = [
  { value: '', label: 'Not specified' },
  { value: 'Undergraduate', label: 'Undergraduate' },
  { value: 'Postgraduate', label: 'Postgraduate' },
  { value: 'Doctoral', label: 'Doctoral' },
  { value: 'Diploma', label: 'Diploma' },
]

const CATEGORY_CHOICES = [
  { value: '', label: 'Not specified' },
  { value: 'GENERAL', label: 'General' },
  { value: 'EWS', label: 'EWS' },
  { value: 'OBC', label: 'OBC' },
  { value: 'SC', label: 'SC' },
  { value: 'ST', label: 'ST' },
]

function emptyCreateForm() {
  return {
    full_name: '',
    email: '',
    reg_id: '',
    role: 'student',
    password: '',
    department: '',
    designation: '',
    organisation_name: '',
    verification_status: 'verified',
    reason: 'Provisioned via Admin User Directory',
  }
}

export default function UsersDirectory({ runtime }) {
  const token = runtime.token
  const idPrefix = useId()
  const [roleTab, setRoleTab] = useState('all')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState(emptyCreateForm)
  const [creating, setCreating] = useState(false)

  const [selectedUser, setSelectedUser] = useState(null)
  const [selectedEtag, setSelectedEtag] = useState('')
  const [editForm, setEditForm] = useState(null)
  const [savingUser, setSavingUser] = useState(false)
  const [pwForm, setPwForm] = useState({ new_password: '', revoke_sessions: true, reason: 'Admin password update' })
  const [resettingPw, setResettingPw] = useState(false)
  const [drawerNotice, setDrawerNotice] = useState(null)

  async function loadUsers() {
    if (!token) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const query = {}
      if (roleTab !== 'all') query.role = roleTab
      if (statusFilter) query.status = statusFilter
      if (search.trim()) query.search = search.trim()
      const res = await call('listManagedUsers', { token, query })
      setRows(res.data?.results || [])
      setSummary(res.data?.summary || null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [token, runtime.epoch, roleTab, statusFilter])

  async function openManageDrawer(row) {
    if (!token) return
    setDrawerNotice(null)
    setPwForm({ new_password: '', revoke_sessions: true, reason: 'Admin password update' })
    try {
      const res = await call('getManagedUser', { token, params: { user_id: row.id } })
      const u = res.data
      setSelectedUser(u)
      setSelectedEtag(res.etag || '')
      setEditForm({
        full_name: u.fullName || '',
        email: u.email || '',
        reg_id: u.regId || '',
        role: u.role || 'student',
        active: Boolean(u.active),
        email_verified: Boolean(u.emailVerified),
        verification_status: u.onboardingStatus || 'pending',
        phone: u.phone || '',
        city: u.city || '',
        state: u.state || '',
        department: u.department || '',
        designation: u.designation || '',
        organisation_name: u.organisationName || '',
        education_level: u.educationLevel || '',
        category_code: u.categoryCode || '',
        default_percentage: u.defaultPercentage ?? '',
        default_annual_income: u.defaultAnnualIncome ?? '',
        bio: u.bio || '',
        reason: 'Updated via Admin User Directory',
      })
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault()
    if (!token || creating) return
    setCreating(true)
    setError('')
    setNotice('')
    try {
      const body = {
        full_name: createForm.full_name.trim(),
        email: createForm.email.trim().toLowerCase(),
        role: createForm.role,
        verification_status: createForm.verification_status,
        reason: createForm.reason.trim() || 'Provisioned by administrator',
      }
      if (createForm.reg_id.trim()) body.reg_id = createForm.reg_id.trim().toUpperCase()
      if (createForm.password) body.password = createForm.password
      if (createForm.department.trim()) body.department = createForm.department.trim()
      if (createForm.designation.trim()) body.designation = createForm.designation.trim()
      if (createForm.organisation_name.trim()) body.organisation_name = createForm.organisation_name.trim()
      const res = await call('createManagedUser', { token, body })
      setNotice(`Account provisioned for ${res.data?.fullName || body.email} (${res.data?.role || body.role}).`)
      setCreateOpen(false)
      setCreateForm(emptyCreateForm())
      await loadUsers()
      runtime.refresh?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault()
    if (!token || !selectedUser || !editForm || savingUser) return
    setSavingUser(true)
    setDrawerNotice(null)
    try {
      const body = {
        full_name: editForm.full_name.trim(),
        email: editForm.email.trim().toLowerCase(),
        reg_id: editForm.reg_id.trim().toUpperCase(),
        role: editForm.role,
        active: Boolean(editForm.active),
        email_verified: Boolean(editForm.email_verified),
        verification_status: editForm.verification_status,
        phone: editForm.phone.trim(),
        city: editForm.city.trim(),
        state: editForm.state.trim(),
        department: editForm.department.trim(),
        designation: editForm.designation.trim(),
        organisation_name: editForm.organisation_name.trim(),
        education_level: editForm.education_level,
        category_code: editForm.category_code,
        default_percentage: editForm.default_percentage === '' ? null : Number(editForm.default_percentage),
        default_annual_income: editForm.default_annual_income === '' ? null : Number(editForm.default_annual_income),
        bio: editForm.bio,
        reason: editForm.reason.trim() || 'Updated by institutional administrator',
      }
      const res = await call('updateManagedUser', {
        token,
        params: { user_id: selectedUser.id },
        etag: selectedEtag,
        body,
      })
      setSelectedUser(res.data)
      setSelectedEtag(res.etag || selectedEtag)
      setDrawerNotice({ kind: 'success', text: 'User profile, verification, and role permissions updated.' })
      await loadUsers()
      runtime.refresh?.()
    } catch (err) {
      setDrawerNotice({ kind: 'error', text: err.message })
    } finally {
      setSavingUser(false)
    }
  }

  async function handleToggleActive(nextActive) {
    if (!token || !selectedUser || savingUser) return
    setSavingUser(true)
    setDrawerNotice(null)
    try {
      const res = await call('updateManagedUser', {
        token,
        params: { user_id: selectedUser.id },
        etag: selectedEtag,
        body: {
          active: nextActive,
          reason: nextActive ? 'Account reactivated by admin' : 'Account suspended by admin',
        },
      })
      setSelectedUser(res.data)
      setSelectedEtag(res.etag || selectedEtag)
      setEditForm(prev => (prev ? { ...prev, active: nextActive } : prev))
      setDrawerNotice({ kind: 'success', text: nextActive ? 'Account reactivated.' : 'Account suspended and active sessions revoked.' })
      await loadUsers()
    } catch (err) {
      setDrawerNotice({ kind: 'error', text: err.message })
    } finally {
      setSavingUser(false)
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    if (!token || !selectedUser || resettingPw) return
    setResettingPw(true)
    setDrawerNotice(null)
    try {
      const res = await call('resetManagedUserPassword', {
        token,
        params: { user_id: selectedUser.id },
        etag: selectedEtag,
        body: {
          new_password: pwForm.new_password,
          revoke_sessions: Boolean(pwForm.revoke_sessions),
          reason: pwForm.reason.trim() || 'Password updated by admin',
        },
      })
      setSelectedUser(res.data)
      setSelectedEtag(res.etag || selectedEtag)
      setPwForm({ new_password: '', revoke_sessions: true, reason: 'Admin password update' })
      setDrawerNotice({ kind: 'success', text: 'Password updated cleanly.' })
    } catch (err) {
      setDrawerNotice({ kind: 'error', text: err.message })
    } finally {
      setResettingPw(false)
    }
  }

  const statItems = [
    { label: 'Total Users', value: summary?.totalUsers ?? rows.length, icon: Users, bg: '#eef2ff', color: '#4338ca' },
    { label: 'Students', value: summary?.totalStudents ?? 0, icon: ShieldCheck, bg: '#ecfdf5', color: '#059669' },
    { label: 'Active Access', value: summary?.activeUsers ?? 0, icon: UserCheck, bg: '#eff6ff', color: '#1d4ed8' },
    { label: 'Suspended', value: summary?.suspendedUsers ?? 0, icon: UserX, bg: '#fef2f2', color: '#b91c1c' },
  ]

  return (
    <div className="gz-admin-page">
      <section className="gz-stats-grid" aria-label="User directory summary">
        {statItems.map(item => {
          const Icon = item.icon
          return (
            <div key={item.label} className="gz-stat-card">
              <div className="gz-stat-head">
                <span className="gz-stat-icon" style={{ background: item.bg, color: item.color }}>
                  <Icon size={18} />
                </span>
                <span className="gz-stat-label">{item.label}</span>
              </div>
              <div className="gz-stat-body">
                <strong className="gz-stat-value">{item.value}</strong>
                <span className="gz-stat-change">
                  {item.label === 'Total Users'
                    ? `${(summary?.totalReviewers || 0) + (summary?.totalCommittee || 0)} staff · ${summary?.totalAgencies || 0} CSR`
                    : 'Directory count'}
                </span>
              </div>
            </div>
          )
        })}
      </section>

      <DoubleBezelCard
        title="Full-Control User & Student Directory"
        subtitle="Inspect, create, edit, verify, suspend, or reset credentials for every account in the institution"
        action={(
          <button type="button" className="cs-button cs-primary cs-small" disabled={!token} onClick={() => setCreateOpen(true)}>
            <UserPlus size={15} /> Add User
          </button>
        )}
      >
        <div style={{ display: 'grid', gap: 16 }}>
          {!token && (
            <div className="cs-notice" role="status">
              Sign in as an Administrator to manage live user accounts, verification overrides, and credentials.
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center' }}>
            <RadixTabs value={roleTab} onValueChange={setRoleTab} items={ROLE_TABS} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ minWidth: 195 }}>
                <AriaListbox
                  id={`${idPrefix}-status`}
                  value={statusFilter}
                  options={STATUS_FILTERS}
                  placeholder="All statuses"
                  onChange={setStatusFilter}
                />
              </div>
              <form
                onSubmit={e => {
                  e.preventDefault()
                  loadUsers()
                }}
                style={{ display: 'flex', gap: 6 }}
              >
                <input
                  type="search"
                  placeholder="Search name, email, reg ID..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ minWidth: 210, padding: '8px 12px', borderRadius: 12, border: '1px solid rgba(23,23,23,0.2)', font: 'inherit' }}
                />
                <button type="submit" className="cs-button cs-small">Search</button>
              </form>
            </div>
          </div>

          {notice && <div className="cs-notice cs-success" role="status">{notice}</div>}
          {error && <div className="cs-notice cs-error" role="alert">{error}</div>}

          {loading ? (
            <p className="cs-muted">Loading directory records...</p>
          ) : rows.length === 0 ? (
            <EmptyScenario
              icon={Users}
              title="No matching accounts found"
              description="Try clearing search filters or add a new student, staff officer, or CSR partner account."
              compact
            />
          ) : (
            <div className="gz-table-wrap">
              <table className="gz-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Role</th>
                    <th>Department / Org</th>
                    <th>Verification</th>
                    <th>Access</th>
                    <th>Control</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={row.id}>
                      <td>
                        <div style={{ display: 'grid', gap: 2 }}>
                          <strong>{row.fullName}</strong>
                          <small className="gz-table-meta">
                            {row.email}{row.regId ? ` · ${row.regId}` : ''}
                          </small>
                        </div>
                      </td>
                      <td><span className="cs-pill" style={{ textTransform: 'capitalize' }}>{row.role}</span></td>
                      <td className="gz-table-meta">{row.department || row.organisationName || 'Unassigned'}</td>
                      <td>
                        <span className={`cs-status ${row.isVerified ? 'cs-success' : row.onboardingStatus === 'rejected' ? 'cs-error' : 'cs-attention'}`}>
                          {(row.onboardingStatus || 'pending').replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`cs-status ${row.active ? 'cs-success' : 'cs-attention'}`}>
                          {row.active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="cs-button cs-small" onClick={() => openManageDrawer(row)}>
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DoubleBezelCard>

      <RadixDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Provision User Account"
        subtitle="Create any institutional role directly with optional password and immediate verification"
      >
        <form onSubmit={handleCreateSubmit} style={{ display: 'grid', gap: 14 }}>
          <div className="cs-fields">
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-c-name`}>Full Name<span className="cs-required-star" aria-hidden="true">*</span></label>
              <input id={`${idPrefix}-c-name`} required value={createForm.full_name} onChange={e => setCreateForm({ ...createForm, full_name: e.target.value })} />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-c-email`}>Institutional / Contact Email<span className="cs-required-star" aria-hidden="true">*</span></label>
              <input id={`${idPrefix}-c-email`} type="email" required value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
            </div>
            <div className="cs-input">
              <label id={`${idPrefix}-c-role-lbl`} htmlFor={`${idPrefix}-c-role`}>Account Role<span className="cs-required-star" aria-hidden="true">*</span></label>
              <AriaListbox
                id={`${idPrefix}-c-role`}
                labelId={`${idPrefix}-c-role-lbl`}
                value={createForm.role}
                options={ROLE_OPTIONS}
                onChange={val => setCreateForm({ ...createForm, role: val })}
              />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-c-reg`}>Registration / Employee ID</label>
              <input id={`${idPrefix}-c-reg`} value={createForm.reg_id} onChange={e => setCreateForm({ ...createForm, reg_id: e.target.value })} placeholder="Optional unique ID" />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-c-dept`}>Department / School</label>
              <input id={`${idPrefix}-c-dept`} value={createForm.department} onChange={e => setCreateForm({ ...createForm, department: e.target.value })} />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-c-pw`}>Initial Password</label>
              <input id={`${idPrefix}-c-pw`} type="password" minLength={8} value={createForm.password} onChange={e => setCreateForm({ ...createForm, password: e.target.value })} placeholder="Leave blank for SSO or reset later" />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-c-desig`}>Designation</label>
              <input id={`${idPrefix}-c-desig`} value={createForm.designation} onChange={e => setCreateForm({ ...createForm, designation: e.target.value })} />
            </div>
            <div className="cs-input">
              <label id={`${idPrefix}-c-ver-lbl`} htmlFor={`${idPrefix}-c-ver`}>Onboarding State</label>
              <AriaListbox
                id={`${idPrefix}-c-ver`}
                labelId={`${idPrefix}-c-ver-lbl`}
                value={createForm.verification_status}
                options={VERIFICATION_CHOICES}
                onChange={val => setCreateForm({ ...createForm, verification_status: val })}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="cs-button" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="cs-button cs-primary" disabled={creating}>
              {creating ? 'Provisioning...' : 'Create Account'}
            </button>
          </div>
        </form>
      </RadixDialog>

      <RadixDialog
        open={Boolean(selectedUser && editForm)}
        onOpenChange={nextOpen => { if (!nextOpen) { setSelectedUser(null); setEditForm(null) } }}
        drawer
        title={selectedUser?.fullName || 'Manage User'}
        subtitle={selectedUser ? `${selectedUser.email} · ${selectedUser.role}` : ''}
      >
        {selectedUser && editForm && (
          <div style={{ display: 'grid', gap: 18 }}>
            {drawerNotice && (
              <div role="status" className={`cs-notice cs-${drawerNotice.kind}`}>{drawerNotice.text}</div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
              <div>
                <strong style={{ display: 'block', fontSize: 13.5 }}>
                  Status: {selectedUser.active ? 'Active Access' : 'Suspended'}
                </strong>
                <small style={{ color: 'var(--cs-muted)' }}>
                  Suspending revokes existing portal sessions cleanly.
                </small>
              </div>
              <button
                type="button"
                className="cs-button cs-small"
                disabled={savingUser}
                onClick={() => handleToggleActive(!selectedUser.active)}
              >
                {selectedUser.active ? 'Suspend Account' : 'Reactivate Account'}
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: 12 }}>
              <div className="cs-fields">
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-name`}>Full Name<span className="cs-required-star" aria-hidden="true">*</span></label>
                  <input id={`${idPrefix}-e-name`} required value={editForm.full_name} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-email`}>Email<span className="cs-required-star" aria-hidden="true">*</span></label>
                  <input id={`${idPrefix}-e-email`} type="email" required value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-reg`}>Reg / Staff ID</label>
                  <input id={`${idPrefix}-e-reg`} value={editForm.reg_id} onChange={e => setEditForm({ ...editForm, reg_id: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label id={`${idPrefix}-e-role-lbl`} htmlFor={`${idPrefix}-e-role`}>Role</label>
                  <AriaListbox
                    id={`${idPrefix}-e-role`}
                    labelId={`${idPrefix}-e-role-lbl`}
                    value={editForm.role}
                    options={ROLE_OPTIONS}
                    onChange={val => setEditForm({ ...editForm, role: val })}
                  />
                </div>
                <div className="cs-input">
                  <label id={`${idPrefix}-e-ver-lbl`} htmlFor={`${idPrefix}-e-ver`}>Onboarding Verification Override</label>
                  <AriaListbox
                    id={`${idPrefix}-e-ver`}
                    labelId={`${idPrefix}-e-ver-lbl`}
                    value={editForm.verification_status}
                    options={VERIFICATION_CHOICES}
                    onChange={val => setEditForm({ ...editForm, verification_status: val })}
                  />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-phone`}>Phone</label>
                  <input id={`${idPrefix}-e-phone`} value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-city`}>City</label>
                  <input id={`${idPrefix}-e-city`} value={editForm.city} onChange={e => setEditForm({ ...editForm, city: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-state`}>State</label>
                  <input id={`${idPrefix}-e-state`} value={editForm.state} onChange={e => setEditForm({ ...editForm, state: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-dept`}>Department / School</label>
                  <input id={`${idPrefix}-e-dept`} value={editForm.department} onChange={e => setEditForm({ ...editForm, department: e.target.value })} />
                </div>
                <div className="cs-input">
                  <label htmlFor={`${idPrefix}-e-desig`}>Designation / Organisation</label>
                  <input
                    id={`${idPrefix}-e-desig`}
                    value={editForm.role === 'agency' ? editForm.organisation_name : editForm.designation}
                    onChange={e => setEditForm({
                      ...editForm,
                      ...(editForm.role === 'agency' ? { organisation_name: e.target.value } : { designation: e.target.value }),
                    })}
                  />
                </div>
                {editForm.role === 'student' && (
                  <>
                    <div className="cs-input">
                      <label id={`${idPrefix}-e-edu-lbl`} htmlFor={`${idPrefix}-e-edu`}>Education Level</label>
                      <AriaListbox
                        id={`${idPrefix}-e-edu`}
                        labelId={`${idPrefix}-e-edu-lbl`}
                        value={editForm.education_level}
                        options={EDUCATION_CHOICES}
                        onChange={val => setEditForm({ ...editForm, education_level: val })}
                      />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-e-cat-lbl`} htmlFor={`${idPrefix}-e-cat`}>Category</label>
                      <AriaListbox
                        id={`${idPrefix}-e-cat`}
                        labelId={`${idPrefix}-e-cat-lbl`}
                        value={editForm.category_code}
                        options={CATEGORY_CHOICES}
                        onChange={val => setEditForm({ ...editForm, category_code: val })}
                      />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-e-pct`}>Default Marks (%)</label>
                      <input id={`${idPrefix}-e-pct`} type="number" step="0.01" min="0" max="100" value={editForm.default_percentage} onChange={e => setEditForm({ ...editForm, default_percentage: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-e-inc`}>Annual Household Income (INR)</label>
                      <input id={`${idPrefix}-e-inc`} type="number" min="0" value={editForm.default_annual_income} onChange={e => setEditForm({ ...editForm, default_annual_income: e.target.value })} />
                    </div>
                  </>
                )}
              </div>

              <div className="cs-input">
                <label htmlFor={`${idPrefix}-e-reason`}>Audit Note<span className="cs-required-star" aria-hidden="true">*</span></label>
                <input id={`${idPrefix}-e-reason`} required value={editForm.reason} onChange={e => setEditForm({ ...editForm, reason: e.target.value })} />
              </div>

              <button type="submit" className="cs-button cs-primary" disabled={savingUser}>
                {savingUser ? 'Saving changes...' : 'Save User Changes'}
              </button>
            </form>

            <form onSubmit={handleResetPassword} style={{ display: 'grid', gap: 10, paddingTop: 14, borderTop: '1px solid var(--cs-line)' }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                <KeyRound size={15} /> Set or Rotate User Password
              </strong>
              <div className="cs-input">
                <label htmlFor={`${idPrefix}-pw-new`}>New Password (minimum 8 characters)<span className="cs-required-star" aria-hidden="true">*</span></label>
                <input
                  id={`${idPrefix}-pw-new`}
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.new_password}
                  onChange={e => setPwForm({ ...pwForm, new_password: e.target.value })}
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={pwForm.revoke_sessions}
                  onChange={e => setPwForm({ ...pwForm, revoke_sessions: e.target.checked })}
                />
                <span>Revoke active sessions immediately after reset</span>
              </label>
              <button type="submit" className="cs-button cs-small" disabled={resettingPw || !pwForm.new_password}>
                {resettingPw ? 'Updating...' : 'Set Password'}
              </button>
            </form>
          </div>
        )}
      </RadixDialog>
    </div>
  )
}
