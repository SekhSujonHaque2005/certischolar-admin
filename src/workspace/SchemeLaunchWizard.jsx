import { useId, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, GraduationCap } from 'lucide-react'
import { call } from './api.js'
import AiDraftButton from './ui/AiDraftButton.jsx'
import { AriaListbox, DoubleBezelCard, RadixProgress } from './ui/RadixUI.jsx'

export default function SchemeLaunchWizard({ runtime }) {
  const token = runtime.token
  const idPrefix = useId()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    scheme_code: '',
    effective_on: new Date().toISOString().slice(0, 10),
    title: '',
    publisher: 'Lovely Professional University',
    category: 'Technology & Engineering',
    education_level: 'Undergraduate',
    location: 'Phagwara, Punjab',
    academic_cycle: '2026-27',
    deadline: '2027-05-31',
    quota_seats: 250,
    min_percentage: '75',
    max_annual_income: '',
    benefit_summary: 'Up to 75% Tuition Fee Waiver',
    description: '',
    requires_income_cert: false,
    requires_category_cert: false,
    is_active: true,
    reason: 'New academic cycle launch proposal',
  })
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function submitProposal(e) {
    e.preventDefault()
    if (!token || busy) return
    setBusy(true)
    setError('')
    try {
      const def = {
        title: form.title,
        publisher: form.publisher,
        category: form.category,
        education_level: form.education_level,
        location: form.location,
        academic_cycle: form.academic_cycle,
        deadline: form.deadline,
        quota_seats: Number(form.quota_seats),
        benefit_summary: form.benefit_summary,
        description: form.description,
        is_active: form.is_active,
        requires_income_cert: form.requires_income_cert,
        requires_category_cert: form.requires_category_cert,
      }
      if (form.min_percentage !== '') def.min_percentage = Number(form.min_percentage)
      if (form.max_annual_income !== '') def.max_annual_income = Number(form.max_annual_income)

      const res = await call('proposeSchemeChange', {
        token,
        key: crypto.randomUUID(),
        body: {
          scheme_code: form.scheme_code.trim().toLowerCase(),
          effective_on: form.effective_on,
          reason: form.reason,
          definition: def,
        },
      })
      setResult(res.data)
      runtime.refresh?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cs-section" style={{ display: 'grid', gap: 18 }}>
      <DoubleBezelCard
        title="Guided Scholarship Scheme Launch Wizard"
        subtitle={`Step ${step} of 3: Program Metadata, Eligibility Rules, Copy & Proposal Release`}
        action={<GraduationCap size={19} aria-hidden="true" />}
      >
        <div style={{ display: 'grid', gap: 16 }}>
          <RadixProgress value={result ? 100 : step * 33} label="Scheme launch steps" />

          {result ? (
            <div className="cs-notice cs-success">
              <CheckCircle2 size={18} />
              <div style={{ flex: 1 }}>
                <strong>Scheme change proposed ({result.schemeCode})</strong>: Status is {result.status}. Complete approval & release inside Scheme Governance (auto-publishes default SchemePolicy).
              </div>
              <a className="cs-button cs-small cs-primary" href="#/schemes">Open Scheme Governance</a>
            </div>
          ) : (
            <form onSubmit={submitProposal} style={{ display: 'grid', gap: 14 }}>
              {step === 1 && (
                <div className="cs-fields">
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-code`}>Scheme code slug *</label>
                    <input id={`${idPrefix}-code`} required value={form.scheme_code} onChange={e => setForm({ ...form, scheme_code: e.target.value })} placeholder="lpu-honors-2027" />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-title`}>Official title *</label>
                    <input id={`${idPrefix}-title`} required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="LPU Academic Excellence Grant 2027" />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-pub`}>Publisher *</label>
                    <input id={`${idPrefix}-pub`} required value={form.publisher} onChange={e => setForm({ ...form, publisher: e.target.value })} />
                  </div>
                  <div className="cs-input">
                    <label>Category</label>
                    <AriaListbox
                      value={form.category}
                      options={[
                        { value: 'Technology & Engineering', label: 'Technology & Engineering' },
                        { value: 'Social Justice & Inclusion', label: 'Social Justice & Inclusion' },
                        { value: 'R&D / Dean Honor', label: 'R&D / Dean Honor' },
                        { value: 'Talent & Sports Quota', label: 'Talent & Sports Quota' },
                      ]}
                      onChange={val => setForm({ ...form, category: val })}
                    />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-cycle`}>Academic cycle</label>
                    <input id={`${idPrefix}-cycle`} required value={form.academic_cycle} onChange={e => setForm({ ...form, academic_cycle: e.target.value })} />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-deadline`}>Application cutoff *</label>
                    <input id={`${idPrefix}-deadline`} type="date" required value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="cs-fields">
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-seats`}>Seat quota *</label>
                    <input id={`${idPrefix}-seats`} type="number" min="1" required value={form.quota_seats} onChange={e => setForm({ ...form, quota_seats: e.target.value })} />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-pct`}>Minimum qualifying percentage</label>
                    <input id={`${idPrefix}-pct`} type="number" step="0.01" min="0" max="100" value={form.min_percentage} onChange={e => setForm({ ...form, min_percentage: e.target.value })} />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-inc`}>Maximum annual household income (INR)</label>
                    <input id={`${idPrefix}-inc`} type="number" min="0" value={form.max_annual_income} onChange={e => setForm({ ...form, max_annual_income: e.target.value })} placeholder="Leave blank if merit-only" />
                  </div>
                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-eff`}>Effective launch date *</label>
                    <input id={`${idPrefix}-eff`} type="date" required value={form.effective_on} onChange={e => setForm({ ...form, effective_on: e.target.value })} />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={form.requires_income_cert} onChange={e => setForm({ ...form, requires_income_cert: e.target.checked })} />
                    <span>Require official income certificate</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={form.requires_category_cert} onChange={e => setForm({ ...form, requires_category_cert: e.target.checked })} />
                    <span>Require category certificate</span>
                  </label>
                </div>
              )}

              {step === 3 && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div className="cs-input">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor={`${idPrefix}-benefit`}>Benefit summary *</label>
                      <AiDraftButton
                        token={token}
                        task="scheme_benefits"
                        label="Draft benefit"
                        context={{ title: form.title, notes: form.benefit_summary }}
                        onDraft={text => setForm({ ...form, benefit_summary: text.slice(0, 155) })}
                      />
                    </div>
                    <input id={`${idPrefix}-benefit`} maxLength={160} required value={form.benefit_summary} onChange={e => setForm({ ...form, benefit_summary: e.target.value })} />
                  </div>
                  <div className="cs-input">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor={`${idPrefix}-desc`}>Program description *</label>
                      <AiDraftButton
                        token={token}
                        task="scheme_description"
                        label="Draft description"
                        context={{ title: form.title, category: form.category, notes: form.description }}
                        onDraft={text => setForm({ ...form, description: text })}
                      />
                    </div>
                    <textarea id={`${idPrefix}-desc`} rows={4} required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>
              )}

              {error && <div className="cs-notice cs-error">{error}</div>}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                {step > 1 ? (
                  <button type="button" className="cs-button" onClick={() => setStep(s => s - 1)}><ArrowLeft size={15} /> Back</button>
                ) : <span />}
                {step < 3 ? (
                  <button type="button" className="cs-button cs-primary" onClick={() => setStep(s => s + 1)}>Continue <ArrowRight size={15} /></button>
                ) : (
                  <button type="submit" className="cs-button cs-primary" disabled={busy || !token}>
                    {busy ? 'Submitting proposal...' : 'Propose Scheme Launch'}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </DoubleBezelCard>
    </div>
  )
}
