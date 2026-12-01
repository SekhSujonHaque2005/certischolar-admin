import { useEffect, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Award, Bell, CheckCircle2, FileCheck2, FileText,
  GraduationCap, RefreshCw, ShieldAlert, Users,
} from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getAnalyticsOverview } from './ui/accountApi.js'
import EmptyScenario from './ui/EmptyScenario.jsx'

export default function Overview({ runtime }) {
  const token = runtime.token
  const [live, setLive] = useState(null)

  useEffect(() => {
    if (!token) {
      setLive(null)
      return
    }
    getAnalyticsOverview(token).then(setLive).catch(() => setLive(null))
  }, [token, runtime.epoch])

  const data = live || {}
  const dailyData = Array.isArray(data.dailySubmissions) ? data.dailySubmissions : []
  const riskSource = data.riskDistribution || { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 }
  const riskData = Object.entries(riskSource).map(([level, total]) => ({ level, total }))
  const byStatus = data.applicationsByStatus || {}
  const recentApplications = Array.isArray(data.recentApplications) ? data.recentApplications : []
  const anomalyFlags = Array.isArray(data.anomalyFlags) ? data.anomalyFlags : []

  const stats = [
    { label: 'Total Applications', value: data.applicationsCount ?? 0, change: token ? 'Current cycle total' : 'Sign in to load', icon: FileText, bg: '#eef2ff', color: '#4f46e5' },
    { label: 'Pending Verifications', value: data.pendingVerificationsCount ?? 0, change: 'Needs review', icon: ShieldAlert, bg: '#fef3c7', color: '#b45309' },
    { label: 'Active Schemes', value: data.activeSchemesCount ?? 0, change: 'Open scholarships', icon: GraduationCap, bg: '#e0f2fe', color: '#0369a1' },
    { label: 'Documents Checked', value: data.documentsCount ?? 0, change: 'Uploaded files', icon: RefreshCw, bg: '#f0fdfa', color: '#0f766e' },
    { label: 'Passports Issued', value: data.passportsIssuedCount ?? 0, change: 'Awards approved', icon: Award, bg: '#d1fae5', color: '#059669' },
    { label: 'Registered Users', value: data.usersCount ?? 0, change: 'All portal accounts', icon: Users, bg: '#f3e8ff', color: '#7c3aed' },
  ]

  const workflow = [
    { label: 'Submitted', value: byStatus.SUBMITTED ?? 0, icon: FileText, color: '#2563eb', bg: '#dbeafe' },
    { label: 'Documents Checked', value: byStatus.OCR_DONE ?? 0, icon: RefreshCw, color: '#0d9488', bg: '#ccfbf1' },
    { label: 'Officer Review', value: byStatus.UNDER_REVIEW ?? 0, icon: FileCheck2, color: '#d97706', bg: '#fef3c7' },
    { label: 'Committee Vote', value: byStatus.COMMITTEE_REVIEW ?? 0, icon: Users, color: '#7c3aed', bg: '#ede9fe' },
    { label: 'Awards Issued', value: byStatus.FINAL_AWARDED ?? 0, icon: CheckCircle2, color: '#059669', bg: '#d1fae5' },
  ]

  return (
    <div className="gz-admin-page">
      {/* Glazzarto_Admin Hero Panel */}
      <section className="gz-hero-panel">
        <div className="gz-hero-copy">
          <span className="gz-eyebrow">
            {live ? 'INSTITUTIONAL ADMIN · LIVE OVERVIEW' : 'INSTITUTIONAL ADMIN · SIGN IN REQUIRED'}
          </span>
          <h1 className="gz-hero-title">Scholarship &amp; Verification Overview</h1>
          <p className="gz-hero-text">
            Review student verification documents, partner organization approvals, application checks, and active scholarship programs in one place.
          </p>
        </div>
        <div className="gz-hero-metrics">
          <div className="gz-hero-metric">
            <span className="gz-hero-metric-lbl">Pending Review</span>
            <strong>{data.pendingVerificationsCount ?? 0}</strong>
            <span className="gz-hero-metric-hint">Ready for admin check</span>
          </div>
          <div className="gz-hero-metric">
            <span className="gz-hero-metric-lbl">Awards Approved</span>
            <strong>{data.passportsIssuedCount ?? 0}</strong>
            <span className="gz-hero-metric-hint">Verified &amp; active</span>
          </div>
          <div className="gz-hero-actions">
            <a className="cs-button cs-primary cs-small" href="#/verifications">
              Open Verification Queue <ArrowUpRight size={14} />
            </a>
            <a className="cs-button cs-small" href="#/launch-scheme">
              Launch Scheme
            </a>
            <a className="cs-button cs-small" href="#/users">
              Manage Students &amp; Users
            </a>
          </div>
        </div>
      </section>

      {/* Glazzarto_Admin 6 KPI Stat Cards */}
      <section className="gz-stats-grid" aria-label="Institutional KPI overview">
        {stats.map(item => {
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
                <span className="gz-stat-change">{item.change}</span>
              </div>
            </div>
          )
        })}
      </section>

      {/* Glazzarto_Admin Horizontal Workflow Pipeline */}
      <section className="gz-glass-card">
        <div className="gz-glass-head">
          <h2 className="gz-serif-title">Application Progress Across Stages</h2>
          <a href="#/applications" className="gz-view-all">Open queue <ArrowRight size={14} /></a>
        </div>
        <div className="gz-workflow-grid">
          {workflow.map(step => {
            const Icon = step.icon
            return (
              <div key={step.label} className="gz-workflow-item">
                <span className="gz-stat-icon" style={{ background: step.bg, color: step.color, width: 44, height: 44, borderRadius: 12 }}>
                  <Icon size={21} />
                </span>
                <span className="gz-workflow-lbl">{step.label}</span>
                <strong className="gz-workflow-val">{step.value}</strong>
              </div>
            )
          })}
        </div>
      </section>

      {/* Glazzarto_Admin 2fr 1fr Analytics & Alerts Row */}
      <div className="gz-grid-2col">
        <section className="gz-glass-card">
          <div className="gz-glass-head">
            <h2 className="gz-serif-title">Application Intake Velocity</h2>
            <span className="gz-pill">{dailyData.length ? `${dailyData.length} checkpoints` : 'No data yet'}</span>
          </div>
          {dailyData.length > 0 ? (
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="adminOrdersAmber" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d97706" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#d97706" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#d97706" strokeWidth={2.5} fill="url(#adminOrdersAmber)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyScenario
              variant="velocity"
              title={token ? 'No submissions yet' : 'Submission velocity'}
              description={token ? 'No submitted applications recorded yet for this cycle.' : 'Sign in with an Institutional Admin account to load live submission trends.'}
            />
          )}
        </section>

        <section className="gz-glass-card">
          <div className="gz-glass-head">
            <h2 className="gz-serif-title">Flagged Reviews &amp; Risk Summary</h2>
            <a href="#/verifications" className="gz-view-all">Inspect</a>
          </div>
          <div className="gz-list-col">
            {anomalyFlags.length > 0 ? anomalyFlags.map(flag => (
              <div key={flag.userId} className="gz-list-row">
                <span className="gz-list-icon"><Bell size={16} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 13 }}>{flag.name}</strong>
                  <span style={{ fontSize: 12, color: '#6b7280' }}>Risk score {flag.riskScore}/100 ({flag.riskLevel})</span>
                </div>
                <a className="cs-button cs-small" href="#/verifications">Open</a>
              </div>
            )) : (
              <EmptyScenario
                variant="risk"
                compact
                title={token ? 'All accounts clear' : 'Risk & review checks'}
                description={token ? 'No elevated review flags currently active.' : 'Sign in to view flagged accounts and risk checks.'}
              />
            )}
            {riskData.some(item => item.total > 0) && (
              <div style={{ width: '100%', height: 115, marginTop: 6 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskData}>
                    <XAxis dataKey="level" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="total" fill="#17212b" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Glazzarto_Admin Recent Queue Table */}
      <section className="gz-glass-card">
        <div className="gz-glass-head">
          <h2 className="gz-serif-title">Recent Applications &amp; Onboarding Activity</h2>
          <a href="#/applications" className="gz-view-all">All cases <ArrowRight size={14} /></a>
        </div>
        <div className="gz-table-wrap">
          <table className="gz-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Applicant</th>
                <th>Scheme</th>
                <th>Stage</th>
                <th>Rule Standing</th>
              </tr>
            </thead>
            <tbody>
              {recentApplications.length > 0 ? recentApplications.map(row => (
                <tr key={row.id}>
                  <td className="gz-table-id">{row.applicationNumber}</td>
                  <td>{row.applicantName}</td>
                  <td className="gz-table-meta">{row.schemeTitle}</td>
                  <td><span className="cs-status cs-attention">{row.status}</span></td>
                  <td><span className="cs-pill">{row.ruleEngineResult || 'PENDING'}</span></td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} style={{ padding: '14px 8px' }}>
                    <EmptyScenario
                      variant="table"
                      compact
                      title={token ? 'No recent applications' : 'Application ledger'}
                      description={token ? 'No applications recorded in this tenant yet.' : 'Sign in with an Institutional Admin account to load recent applications.'}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
