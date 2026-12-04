import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Layers, Plus, Trash2 } from 'lucide-react'
import { apiOrigin, uploadSchemeMedia } from './ui/accountApi.js'
import { call } from './api.js'
import AiDraftButton from './ui/AiDraftButton.jsx'
import DropUploadField from './ui/DropUploadField.jsx'
import { AriaListbox, DoubleBezelCard, RadixSwitch } from './ui/RadixUI.jsx'

const STEP_LABELS = ['Identity & Banner', 'Eligibility & Stages', 'Required Documents', 'Optional Steps & Review']

const EDUCATION_LEVELS = [
  { value: 'Undergraduate', label: 'Undergraduate' },
  { value: 'Postgraduate', label: 'Postgraduate' },
  { value: 'Doctoral', label: 'Doctoral / Research' },
  { value: 'Diploma', label: 'Diploma' },
  { value: 'All Levels', label: 'All Levels' },
]

const CATEGORIES = [
  { value: 'Merit', label: 'Merit' },
  { value: 'Need & EWS', label: 'Need & EWS' },
  { value: 'STEM & Research', label: 'STEM & Research' },
  { value: 'Sports & Culture', label: 'Sports & Culture' },
  { value: 'Women Leadership', label: 'Women Leadership' },
  { value: 'Innovation', label: 'Innovation' },
]

const PUBLISHER_TYPES = [
  { value: 'University', label: 'University / Institutional' },
  { value: 'CSR Trust', label: 'CSR Trust' },
  { value: 'Government', label: 'Government Body' },
  { value: 'Alumni Foundation', label: 'Alumni Foundation' },
]

const DISBURSEMENT_SCHEDULES = [
  { value: 'Per Semester', label: 'Per Semester' },
  { value: 'Annual', label: 'Annual Award' },
  { value: 'Monthly', label: 'Monthly Stipend' },
  { value: 'One-time', label: 'One-time Grant' },
]

const DOC_TYPES = [
  { value: 'MARKSHEET_10TH', label: '10th Board Marksheet' },
  { value: 'MARKSHEET_12TH', label: '12th Board Marksheet' },
  { value: 'INCOME_CERTIFICATE', label: 'Official Income Certificate' },
  { value: 'CASTE_CERTIFICATE', label: 'Category / Caste Certificate' },
  { value: 'RESIDENCE_PROOF', label: 'Domicile / Residence Proof' },
  { value: 'DISABILITY_CERTIFICATE', label: 'Disability Certificate (UDID)' },
  { value: 'ADMISSION_LETTER', label: 'Admission Offer Letter' },
  { value: 'BONAFIDE_CERTIFICATE', label: 'Bonafide Student Certificate' },
  { value: 'BANK_PASSBOOK', label: 'Student Bank Passbook / IFSC' },
  { value: 'RECOMMENDATION_LETTER', label: 'Faculty Recommendation Letter' },
  { value: 'OTHER_DOCUMENT', label: 'Custom / Other Supporting Document' },
]

const CUSTOM_FIELD_TYPES = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Paragraph / Statement' },
  { value: 'number', label: 'Numeric Value' },
  { value: 'date', label: 'Date Picker' },
  { value: 'select', label: 'Dropdown Options' },
  { value: 'checkbox', label: 'Yes / No Confirmation' },
  { value: 'file', label: 'Supporting File Attachment' },
]

const BANNER_PRESETS = [
  { label: 'LPU Campus Courtyard', url: '/hero-student.jpg' },
  { label: 'Brick Academic Block', url: '/lpu-campus.jpg' },
  { label: 'Convocation Scholars', url: '/scholars-convocation.jpg' },
]

function makeDocRow(docType = 'MARKSHEET_12TH', docLabel = '12th Board Marksheet', required = true, reason = '') {
  return {
    id: `doc_${crypto.randomUUID().slice(0, 8)}`,
    docType,
    label: docLabel,
    customLabel: docType === 'OTHER_DOCUMENT' ? docLabel : '',
    required,
    reason,
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
  }
}

function makeCustomStep(index = 1) {
  return {
    id: `step_${index}_${crypto.randomUUID().slice(0, 6)}`,
    title: `Additional Question Group ${index}`,
    description: '',
    fields: [
      {
        key: `response_${index}`,
        label: 'Statement of Purpose or Summary',
        type: 'textarea',
        required: false,
        placeholder: 'Write a concise response for the committee...',
        options: [],
      },
    ],
  }
}

function roundTwoDecimals(raw) {
  if (raw === '' || raw === null || raw === undefined) return null
  const num = Number(raw)
  if (!Number.isFinite(num)) return null
  return Number(num.toFixed(2))
}

function defaultDates() {
  const today = new Date().toISOString().slice(0, 10)
  const deadline = new Date(Date.now() + 45 * 86400 * 1000).toISOString().slice(0, 10)
  return { today, deadline }
}

function createInitialForm() {
  const { today, deadline } = defaultDates()
  return {
    scheme_code: '',
    title: '',
    publisher: 'Lovely Professional University',
    publisher_type: 'University',
    trust_label: 'Institutional verified scholarship',
    category: 'Merit',
    education_level: 'Undergraduate',
    location: 'Phagwara, Punjab',
    benefit_summary: '',
    benefit_percentage: '',
    min_percentage: '75',
    max_annual_income: '',
    quota_seats: '50',
    academic_cycle: '2026-27',
    deadline,
    effective_on: today,
    disbursement_schedule: 'Per Semester',
    is_renewable: true,
    is_active: true,
    contact_email: 'scholarships@lpu.in',
    image_url: '',
    tags: ['merit', 'tuition-waiver'],
    target_audience: ['Full-time enrolled students'],
    selection_stages: ['Automated Eligibility Screening', 'Document Verification', 'Committee Quorum Review'],
    min_documents_required: 1,
    required_documents: [
      makeDocRow('MARKSHEET_12TH', 'Latest Academic Marksheet', true, 'Verifies minimum qualifying academic percentage.'),
    ],
    custom_steps: [],
    description: '',
  }
}

function queryParamCode() {
  const q = window.location.hash.split('?')[1] || ''
  return new URLSearchParams(q).get('code') || ''
}

export default function SchemeLaunchWizard({ runtime }) {
  const token = runtime.token
  const idPrefix = useId()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(createInitialForm)
  const [cycles, setCycles] = useState([{ value: '2026-27', label: '2026-27' }])
  const [cycleRecords, setCycleRecords] = useState([])
  const [existingSchemes, setExistingSchemes] = useState([])
  const [editingCode, setEditingCode] = useState('')
  const [editingEtag, setEditingEtag] = useState('')
  const [tagDraft, setTagDraft] = useState('')
  const [audienceDraft, setAudienceDraft] = useState('')
  const [stageDraft, setStageDraft] = useState('')
  const [bannerProgress, setBannerProgress] = useState(null)
  const [bannerDone, setBannerDone] = useState(null)
  const bannerAbortRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)

  function loadSchemeDirectory() {
    if (token) {
      call('listManagedSchemes', { token, query: { limit: 100 } })
        .then(res => {
          if (res.data?.results) setExistingSchemes(res.data.results)
        })
        .catch(() => {})
      return
    }
    fetch(new URL('/api/v1/schemes/?open_only=false&limit=100', apiOrigin()))
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.results) setExistingSchemes(data.results)
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadSchemeDirectory()
    if (!token) return
    call('listAcademicCycles', { token })
      .then(res => {
        const list = res.data?.results || []
        if (list.length) {
          setCycleRecords(list)
          setCycles(list.map(c => ({ value: c.code, label: `${c.code} (${c.startsOn} to ${c.endsOn})` })))
          setForm(prev => ({ ...prev, academic_cycle: prev.academic_cycle || list[0].code }))
        }
      })
      .catch(() => {})
  }, [token, runtime.epoch])

  async function loadExistingScheme(code) {
    if (!code) {
      setEditingCode('')
      setEditingEtag('')
      setForm(createInitialForm())
      return
    }
    setError('')
    try {
      let s
      let etag = ''
      if (token) {
        const managed = await call('getManagedScheme', { token, params: { code } })
        s = managed.data
        etag = managed.etag || ''
      } else {
        const res = await fetch(new URL(`/api/v1/schemes/${encodeURIComponent(code)}/?include_demo=true`, apiOrigin()))
        if (!res.ok) throw new Error('Could not load that scheme for editing.')
        s = await res.json()
      }
      const { today } = defaultDates()
      setEditingCode(s.code)
      setEditingEtag(etag || (s.updatedAt ? `W/"${s.updatedAt}"` : ''))
      setForm({
        scheme_code: s.code,
        title: s.title || '',
        publisher: s.publisher || 'Lovely Professional University',
        publisher_type: s.publisherType || 'University',
        trust_label: s.trustLabel || 'Institutional verified scholarship',
        category: s.category || 'Merit',
        education_level: s.educationLevel || 'Undergraduate',
        location: s.location || 'Phagwara, Punjab',
        benefit_summary: s.benefit || s.benefitSummary || '',
        benefit_percentage: s.benefitPercentage ?? '',
        min_percentage: s.minPercentage ?? '',
        max_annual_income: s.maxAnnualIncome ?? '',
        quota_seats: String(s.quotaSeats || 50),
        academic_cycle: s.academicCycle || '2026-27',
        deadline: s.deadline || defaultDates().deadline,
        effective_on: today,
        disbursement_schedule: s.disbursementSchedule || 'Per Semester',
        is_renewable: Boolean(s.isRenewable),
        is_active: s.isActive !== false,
        contact_email: s.contactEmail || '',
        image_url: s.imageUrl || '',
        tags: Array.isArray(s.tags) && s.tags.length ? s.tags : ['scholarship'],
        target_audience: Array.isArray(s.targetAudience) ? s.targetAudience : [],
        selection_stages: Array.isArray(s.selectionStages) ? s.selectionStages : [],
        min_documents_required: Number(
          s.minDocumentsRequired ?? (Array.isArray(s.requiredDocuments) ? s.requiredDocuments.filter(d => d.required !== false).length : 0),
        ),
        required_documents: Array.isArray(s.requiredDocuments) && s.requiredDocuments.length
          ? s.requiredDocuments.map((d, idx) => ({
              id: d.id || `doc_${idx}`,
              docType: d.docType || 'OTHER_DOCUMENT',
              label: d.label || d.docType,
              customLabel: d.customLabel || (d.docType === 'OTHER_DOCUMENT' ? d.label || '' : ''),
              required: d.required !== false,
              reason: d.reason || '',
              acceptedFormats: Array.isArray(d.acceptedFormats) && d.acceptedFormats.length ? d.acceptedFormats : ['PDF', 'JPG', 'PNG'],
            }))
          : [],
        custom_steps: Array.isArray(s.customSteps) ? s.customSteps.map(st => ({
          ...st,
          fields: (st.fields || []).map(f => ({
            ...f,
            optionsText: Array.isArray(f.options) ? f.options.join(', ') : '',
          })),
        })) : [],
        description: s.description || '',
      })
      setStep(1)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    const code = queryParamCode()
    if (code) loadExistingScheme(code)
  }, [])

  async function handleBannerUpload(file) {
    if (!token || !file) return
    bannerAbortRef.current?.abort()
    const controller = new AbortController()
    bannerAbortRef.current = controller
    const started = performance.now()
    setError('')
    setBannerDone(null)
    setBannerProgress({ active: true, loaded: 0, total: file.size, percent: 0, speedBps: 0, elapsedSec: 0, stageLabel: 'Uploading cover image...' })
    try {
      const data = await uploadSchemeMedia(token, file, {
        onProgress: stats => setBannerProgress({ ...stats, active: true }),
        signal: controller.signal,
      })
      setForm(prev => ({ ...prev, image_url: data.imageUrl }))
      setBannerDone({ fileName: file.name, durationMs: Math.round(performance.now() - started) })
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message)
    } finally {
      setBannerProgress(null)
    }
  }

  function addChip(field, draft, clearDraft, max = 12) {
    const val = draft.trim()
    if (!val) return
    setForm(prev => {
      const current = prev[field] || []
      if (current.includes(val) || current.length >= max) return prev
      return { ...prev, [field]: [...current, val] }
    })
    clearDraft('')
  }

  function removeChip(field, item) {
    setForm(prev => ({ ...prev, [field]: (prev[field] || []).filter(v => v !== item) }))
  }

  function updateDocRow(idx, patch) {
    setForm(prev => ({
      ...prev,
      required_documents: prev.required_documents.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }))
  }

  function addCustomStep() {
    setForm(prev => {
      if (prev.custom_steps.length >= 6) return prev
      return { ...prev, custom_steps: [...prev.custom_steps, makeCustomStep(prev.custom_steps.length + 1)] }
    })
  }

  function updateCustomStep(idx, patch) {
    setForm(prev => ({
      ...prev,
      custom_steps: prev.custom_steps.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }))
  }

  function updateStepField(stepIdx, fieldIdx, patch) {
    setForm(prev => ({
      ...prev,
      custom_steps: prev.custom_steps.map((s, i) => (
        i === stepIdx
          ? { ...s, fields: s.fields.map((f, j) => (j === fieldIdx ? { ...f, ...patch } : f)) }
          : s
      )),
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!token || busy) return
    setError('')

    const cleanCode = form.scheme_code.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
    if (!cleanCode) {
      setStep(1)
      setError('Enter a valid URL-safe scheme code (e.g. lpu-merit-2026).')
      return
    }
    if (!form.title.trim() || !form.publisher.trim() || !form.location.trim() || !form.deadline) {
      setStep(1)
      setError('Complete all required fields in Step 1 (Code, Title, Publisher, Location, Deadline).')
      return
    }
    const activeCycle = cycleRecords.find(c => c.code === form.academic_cycle)
    if (activeCycle && (form.deadline < activeCycle.startsOn || form.deadline > activeCycle.endsOn)) {
      setStep(1)
      setError(`Deadline must fall inside cycle ${activeCycle.code} (${activeCycle.startsOn} to ${activeCycle.endsOn}).`)
      return
    }
    if (!form.benefit_summary.trim() || !form.description.trim() || !form.effective_on || Number(form.quota_seats) < 1) {
      setStep(2)
      setError('Complete Benefit Summary, Program Description, Seat Quota, and Effective Date in Step 2.')
      return
    }
    if (form.is_active && form.effective_on > form.deadline) {
      setStep(2)
      setError('Effective Launch Date cannot be after the Submission Deadline when the scheme is open.')
      return
    }
    for (let i = 0; i < form.required_documents.length; i += 1) {
      if (!form.required_documents[i].label?.trim()) {
        setStep(3)
        setError(`Enter a student-facing label for Document Requirement #${i + 1}.`)
        return
      }
    }
    for (let i = 0; i < form.custom_steps.length; i += 1) {
      const st = form.custom_steps[i]
      if (!st.title?.trim()) {
        setStep(4)
        setError(`Enter a title for Extra Step #${i + 1}.`)
        return
      }
      for (const f of st.fields || []) {
        if (!f.label?.trim()) {
          setStep(4)
          setError(`Enter a field label inside Extra Step "${st.title}".`)
          return
        }
        const opts = typeof f.optionsText === 'string'
          ? f.optionsText.split(',').map(x => x.trim()).filter(Boolean)
          : (Array.isArray(f.options) ? f.options : [])
        if (f.type === 'select' && !opts.length) {
          setStep(4)
          setError(`Dropdown field "${f.label}" requires at least one comma-separated option.`)
          return
        }
      }
    }

    setBusy(true)
    try {
      const hasIncomeDoc = form.required_documents.some(d => d.docType === 'INCOME_CERTIFICATE' && d.required)
      const hasCategoryDoc = form.required_documents.some(d => d.docType === 'CASTE_CERTIFICATE' && d.required)
      const parsedIncome = form.max_annual_income === '' || form.max_annual_income === null ? null : parseInt(form.max_annual_income, 10)
      if (parsedIncome !== null && (!Number.isInteger(parsedIncome) || parsedIncome < 0)) {
        setStep(2)
        throw new Error('Maximum Annual Household Income must be a whole number in rupees.')
      }

      const payload = {
        scheme_code: cleanCode,
        effective_on: form.effective_on,
        definition: {
          title: form.title.trim(),
          publisher: form.publisher.trim(),
          publisher_type: form.publisher_type,
          trust_label: form.trust_label.trim() || 'Institutional verified scholarship',
          category: form.category,
          education_level: form.education_level,
          location: form.location.trim(),
          benefit_summary: form.benefit_summary.trim(),
          benefit_percentage: roundTwoDecimals(form.benefit_percentage),
          min_percentage: roundTwoDecimals(form.min_percentage),
          max_annual_income: parsedIncome,
          requires_income_cert: hasIncomeDoc,
          requires_category_cert: hasCategoryDoc,
          quota_seats: Math.max(1, parseInt(form.quota_seats, 10) || 1),
          academic_cycle: form.academic_cycle,
          deadline: form.deadline,
          description: form.description.trim(),
          is_active: Boolean(form.is_active),
          disbursement_schedule: form.disbursement_schedule,
          is_renewable: Boolean(form.is_renewable),
          contact_email: form.contact_email.trim(),
          image_url: form.image_url.trim() || null,
          tags: form.tags.map(t => t.trim().slice(0, 40)).filter(Boolean),
          target_audience: form.target_audience,
          selection_stages: form.selection_stages,
          min_documents_required: Math.max(0, parseInt(form.min_documents_required, 10) || 0),
          required_documents: form.required_documents.map(doc => ({
            id: doc.id,
            doc_type: doc.docType,
            label: doc.label.trim() || doc.docType,
            custom_label: doc.customLabel?.trim() || '',
            required: Boolean(doc.required),
            reason: doc.reason?.trim() || '',
            acceptedFormats: doc.acceptedFormats?.length ? doc.acceptedFormats : ['PDF', 'JPG', 'PNG'],
          })),
          custom_steps: form.custom_steps.map(st => ({
            id: st.id,
            title: st.title.trim() || 'Additional Details',
            description: st.description?.trim() || '',
            fields: (st.fields || []).map(f => {
              const opts = typeof f.optionsText === 'string'
                ? f.optionsText.split(',').map(x => x.trim()).filter(Boolean)
                : (Array.isArray(f.options) ? f.options : [])
              return {
                key: f.key,
                label: f.label.trim() || 'Question',
                type: f.type || 'text',
                required: Boolean(f.required),
                placeholder: f.placeholder || '',
                options: f.type === 'select' ? opts : [],
              }
            }),
          })),
        },
      }
      let latestEtag = editingEtag
      if (editingCode && !latestEtag) {
        const refreshed = await call('getManagedScheme', { token, params: { code: editingCode } })
        latestEtag = refreshed.etag || ''
      }
      const res = await call('proposeSchemeChange', { token, etag: editingCode ? latestEtag : undefined, body: payload })
      setCreated(res.data)
      loadSchemeDirectory()
      runtime.refresh?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const resolvedPreviewBanner = form.image_url?.startsWith('/api/')
    ? new URL(form.image_url, apiOrigin()).href
    : form.image_url

  return (
    <div className="gz-admin-page">
      <DoubleBezelCard
        title={editingCode ? `Editing Scholarship: ${editingCode}` : 'Launch or Edit Scholarship Scheme'}
        subtitle="Author banner visuals, required document rules, AI-assisted reasons, and optional student steps"
        action={existingSchemes.length > 0 && (
          <div style={{ minWidth: 230 }}>
            <AriaListbox
              id={`${idPrefix}-load-existing`}
              value={editingCode}
              options={[
                { value: '', label: 'New scholarship scheme' },
                ...existingSchemes.map(s => ({ value: s.code, label: `Edit: ${s.title}` })),
              ]}
              onChange={code => loadExistingScheme(code)}
            />
          </div>
        )}
      >
        <div style={{ display: 'grid', gap: 18 }}>
          {!token && (
            <div className="cs-notice" role="status">
              Sign in as an Administrator to upload banners, draft with AI, and propose scheme launches.
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {STEP_LABELS.map((lbl, idx) => {
              const s = idx + 1
              return (
                <button
                  key={lbl}
                  type="button"
                  className={`cs-button cs-small${step === s ? ' cs-primary' : ''}`}
                  onClick={() => setStep(s)}
                >
                  {s}. {lbl}
                </button>
              )
            })}
          </div>

          {created ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="cs-notice cs-success" role="status">
                <CheckCircle2 size={18} />
                <div>
                  <strong>Scheme change proposal submitted for governance review.</strong>
                  <p style={{ marginTop: 4 }}>
                    Code <code>{created.schemeCode}</code> (effective {created.effectiveOn}) is queued in Scheme Governance for dual-admin approval and publication.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a className="cs-button cs-primary" href="#/schemes">Open Scheme Governance</a>
                {created?.schemeCode && (
                  <button type="button" className="cs-button" onClick={() => { setCreated(null); loadExistingScheme(created.schemeCode) }}>
                    Edit {created.schemeCode} Again
                  </button>
                )}
                <button type="button" className="cs-button" onClick={() => { setCreated(null); setEditingCode(''); setEditingEtag(''); setStep(1); setForm(createInitialForm()) }}>
                  Create Another Scheme
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 18 }}>
              {step === 1 && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div className="cs-fields">
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-code`}>Scheme code (URL slug)<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input
                        id={`${idPrefix}-code`}
                        required
                        disabled={Boolean(editingCode)}
                        placeholder="e.g. lpu-stem-excellence-2026"
                        value={form.scheme_code}
                        onChange={e => setForm({ ...form, scheme_code: e.target.value })}
                      />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-title`}>Public Scholarship Title<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-title`} required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-cycle-lbl`} htmlFor={`${idPrefix}-cycle`}>Academic Cycle<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AriaListbox id={`${idPrefix}-cycle`} labelId={`${idPrefix}-cycle-lbl`} value={form.academic_cycle} options={cycles} onChange={val => setForm({ ...form, academic_cycle: val })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-deadline`}>Submission Deadline<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-deadline`} type="date" required value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-cat-lbl`} htmlFor={`${idPrefix}-cat`}>Category<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AriaListbox id={`${idPrefix}-cat`} labelId={`${idPrefix}-cat-lbl`} value={form.category} options={CATEGORIES} onChange={val => setForm({ ...form, category: val })} />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-lvl-lbl`} htmlFor={`${idPrefix}-lvl`}>Education Level<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AriaListbox id={`${idPrefix}-lvl`} labelId={`${idPrefix}-lvl-lbl`} value={form.education_level} options={EDUCATION_LEVELS} onChange={val => setForm({ ...form, education_level: val })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-pub`}>Publisher / Sponsoring Unit<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-pub`} required value={form.publisher} onChange={e => setForm({ ...form, publisher: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-ptype-lbl`} htmlFor={`${idPrefix}-ptype`}>Publisher Type</label>
                      <AriaListbox id={`${idPrefix}-ptype`} labelId={`${idPrefix}-ptype-lbl`} value={form.publisher_type} options={PUBLISHER_TYPES} onChange={val => setForm({ ...form, publisher_type: val })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-loc`}>Campus / Region<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-loc`} required value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-trust`}>Trust Badge Label</label>
                      <input id={`${idPrefix}-trust`} value={form.trust_label} onChange={e => setForm({ ...form, trust_label: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-email`}>Desk Contact Email</label>
                      <input id={`${idPrefix}-email`} type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} placeholder="scholarships@lpu.in" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 14, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                    <DropUploadField
                      id={`${idPrefix}-banner`}
                      mode="image"
                      label="Scholarship Cover Banner (PNG, JPEG, WebP up to 3 MiB)"
                      hint="Drag and drop a landscape banner image from your computer or browse directly"
                      accept="image/png,image/jpeg,image/webp"
                      maxBytes={3 * 1024 * 1024}
                      previewUrl={resolvedPreviewBanner}
                      progress={bannerProgress}
                      completedMeta={bannerDone}
                      disabled={!token}
                      onFileSelect={handleBannerUpload}
                      onClear={() => { setForm(prev => ({ ...prev, image_url: '' })); setBannerDone(null) }}
                      onCancelUpload={() => bannerAbortRef.current?.abort()}
                    />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <small style={{ color: 'var(--cs-muted)', fontWeight: 600 }}>Quick institutional presets:</small>
                      {BANNER_PRESETS.map(preset => (
                        <button
                          key={preset.url}
                          type="button"
                          className="cs-button cs-small"
                          onClick={() => setForm(prev => ({ ...prev, image_url: preset.url }))}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-img-url`}>Or paste external HTTPS image URL</label>
                      <input
                        id={`${idPrefix}-img-url`}
                        type="text"
                        placeholder="https://... or /api/v1/schemes/media/..."
                        value={form.image_url}
                        onChange={e => setForm({ ...form, image_url: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="cs-input">
                    <label htmlFor={`${idPrefix}-tag-in`}>Search & Discovery Tags</label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      {form.tags.map(t => (
                        <span key={t} className="cs-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {t}
                          <button type="button" style={{ border: 0, background: 'none', padding: 0 }} aria-label={`Remove tag ${t}`} onClick={() => removeChip('tags', t)}>x</button>
                        </span>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input id={`${idPrefix}-tag-in`} value={tagDraft} placeholder="Add tag (e.g. stem, merit, fee-waiver)" onChange={e => setTagDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addChip('tags', tagDraft, setTagDraft, 16) } }} />
                      <button type="button" className="cs-button cs-small" onClick={() => addChip('tags', tagDraft, setTagDraft, 16)}>Add</button>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div className="cs-fields">
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-seats`}>Seat Quota<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-seats`} type="number" min="1" required value={form.quota_seats} onChange={e => setForm({ ...form, quota_seats: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-pct`}>Minimum Qualifying Percentage</label>
                      <input id={`${idPrefix}-pct`} type="number" step="0.01" min="0" max="100" value={form.min_percentage} onChange={e => setForm({ ...form, min_percentage: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-inc`}>Maximum Annual Household Income (INR)</label>
                      <input id={`${idPrefix}-inc`} type="number" min="0" value={form.max_annual_income} onChange={e => setForm({ ...form, max_annual_income: e.target.value })} placeholder="Leave blank if merit-only" />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-b-pct`}>Tuition Waiver (%)</label>
                      <input id={`${idPrefix}-b-pct`} type="number" step="0.01" min="0" max="100" value={form.benefit_percentage} onChange={e => setForm({ ...form, benefit_percentage: e.target.value })} placeholder="Optional numeric waiver" />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-sched-lbl`} htmlFor={`${idPrefix}-sched`}>Disbursement Schedule</label>
                      <AriaListbox id={`${idPrefix}-sched`} labelId={`${idPrefix}-sched-lbl`} value={form.disbursement_schedule} options={DISBURSEMENT_SCHEDULES} onChange={val => setForm({ ...form, disbursement_schedule: val })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-eff`}>Effective Launch Date<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-eff`} type="date" required value={form.effective_on} onChange={e => setForm({ ...form, effective_on: e.target.value })} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <RadixSwitch checked={form.is_renewable} onCheckedChange={val => setForm({ ...form, is_renewable: val })} label="Renewable award across academic years" />
                      <span>Renewable across semesters</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <RadixSwitch checked={form.is_active} onCheckedChange={val => setForm({ ...form, is_active: val })} label="Accept applications immediately after approval" />
                      <span>Open for student applications once applied</span>
                    </label>
                  </div>

                  <div className="cs-input">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor={`${idPrefix}-benefit`}>Benefit Summary<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AiDraftButton token={token} task="scheme_benefits" label="Draft benefit" context={{ title: form.title, notes: form.benefit_summary }} onDraft={text => setForm({ ...form, benefit_summary: text.slice(0, 155) })} />
                    </div>
                    <input id={`${idPrefix}-benefit`} maxLength={160} required value={form.benefit_summary} onChange={e => setForm({ ...form, benefit_summary: e.target.value })} />
                  </div>

                  <div className="cs-input">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor={`${idPrefix}-desc`}>Program Description &amp; Guidelines<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AiDraftButton token={token} task="scheme_description" label="Draft description" context={{ title: form.title, category: form.category, notes: form.description }} onDraft={text => setForm({ ...form, description: text })} />
                    </div>
                    <textarea id={`${idPrefix}-desc`} rows={3} required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>

                  <div className="cs-fields">
                    <div className="cs-input">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label htmlFor={`${idPrefix}-aud`}>Target Student Groups</label>
                        <AiDraftButton
                          token={token}
                          task="scheme_audience"
                          label="Suggest groups"
                          context={{ schemeTitle: form.title, category: form.category, educationLevel: form.education_level }}
                          onDraft={text => {
                            const items = text.split(/[\n,;]+/).map(s => s.replace(/^[-*\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 6)
                            if (items.length) setForm(prev => ({ ...prev, target_audience: items }))
                          }}
                        />
                      </div>
                      <div style={{ display: 'grid', gap: 6, marginBottom: 6 }}>
                        {form.target_audience.map(g => (
                          <div key={g} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', borderRadius: 10, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                            <span style={{ fontSize: 13 }}>{g}</span>
                            <button type="button" className="cs-icon-button" aria-label={`Remove ${g}`} onClick={() => removeChip('target_audience', g)}><Trash2 size={14} /></button>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input id={`${idPrefix}-aud`} value={audienceDraft} placeholder="e.g. B.Tech CSE Honors" onChange={e => setAudienceDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addChip('target_audience', audienceDraft, setAudienceDraft, 10) } }} />
                        <button type="button" className="cs-button cs-small" onClick={() => addChip('target_audience', audienceDraft, setAudienceDraft, 10)}>Add</button>
                      </div>
                    </div>

                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-stg`}>Selection & Review Stages</label>
                      <div style={{ display: 'grid', gap: 6, marginBottom: 6 }}>
                        {form.selection_stages.map((st, idx) => (
                          <div key={`${st}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', borderRadius: 10, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                            <span style={{ fontSize: 13 }}>{idx + 1}. {st}</span>
                            <button type="button" className="cs-icon-button" aria-label={`Remove stage ${st}`} onClick={() => removeChip('selection_stages', st)}><Trash2 size={14} /></button>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input id={`${idPrefix}-stg`} value={stageDraft} placeholder="e.g. Faculty Panel Interview" onChange={e => setStageDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addChip('selection_stages', stageDraft, setStageDraft, 10) } }} />
                        <button type="button" className="cs-button cs-small" onClick={() => addChip('selection_stages', stageDraft, setStageDraft, 10)}>Add</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div className="cs-input" style={{ maxWidth: 260 }}>
                      <label htmlFor={`${idPrefix}-min-docs`}>Minimum uploaded documents to submit</label>
                      <input id={`${idPrefix}-min-docs`} type="number" min="0" max="12" value={form.min_documents_required} onChange={e => setForm({ ...form, min_documents_required: e.target.value })} />
                    </div>
                    <button
                      type="button"
                      className="cs-button cs-small"
                      disabled={form.required_documents.length >= 12}
                      onClick={() => setForm(prev => ({
                        ...prev,
                        required_documents: [...prev.required_documents, makeDocRow('OTHER_DOCUMENT', 'Additional Supporting Document', false, '')],
                      }))}
                    >
                      <Plus size={15} /> Add Document Requirement
                    </button>
                  </div>

                  {form.required_documents.map((doc, idx) => (
                    <div key={doc.id || idx} style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 14, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5 }}>
                          <FileText size={15} /> Requirement #{idx + 1}
                        </strong>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                            <RadixSwitch checked={doc.required} onCheckedChange={val => updateDocRow(idx, { required: val })} label={`Require ${doc.label || 'document'}`} />
                            <span>{doc.required ? 'Mandatory' : 'Optional'}</span>
                          </label>
                          <button
                            type="button"
                            className="cs-icon-button"
                            aria-label={`Remove document requirement ${idx + 1}`}
                            onClick={() => setForm(prev => ({ ...prev, required_documents: prev.required_documents.filter((_, i) => i !== idx) }))}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="cs-fields">
                        <div className="cs-input">
                          <label id={`${idPrefix}-dt-${idx}-lbl`} htmlFor={`${idPrefix}-dt-${idx}`}>OCR Document Classification</label>
                          <AriaListbox
                            id={`${idPrefix}-dt-${idx}`}
                            labelId={`${idPrefix}-dt-${idx}-lbl`}
                            value={doc.docType}
                            options={DOC_TYPES}
                            onChange={val => {
                              const found = DOC_TYPES.find(item => item.value === val)
                              updateDocRow(idx, {
                                docType: val,
                                label: doc.label && doc.label !== 'Additional Supporting Document' ? doc.label : (found?.label || val),
                              })
                            }}
                          />
                        </div>
                        <div className="cs-input">
                          <label htmlFor={`${idPrefix}-dl-${idx}`}>Student-facing Display Label *</label>
                          <input id={`${idPrefix}-dl-${idx}`} required value={doc.label} onChange={e => updateDocRow(idx, { label: e.target.value, ...(doc.docType === 'OTHER_DOCUMENT' ? { customLabel: e.target.value } : {}) })} />
                        </div>
                      </div>

                      <div className="cs-input">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <label htmlFor={`${idPrefix}-dr-${idx}`}>Why is this document required?</label>
                          <AiDraftButton
                            token={token}
                            task="document_requirement_reason"
                            label="Suggest reason"
                            context={{ doc_type: doc.docType, documentLabel: doc.label, scheme_title: form.title }}
                            onDraft={text => updateDocRow(idx, { reason: text.slice(0, 260) })}
                          />
                        </div>
                        <input
                          id={`${idPrefix}-dr-${idx}`}
                          maxLength={280}
                          placeholder="Shown cleanly on the public detail & student apply screen"
                          value={doc.reason || ''}
                          onChange={e => updateDocRow(idx, { reason: e.target.value })}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {step === 4 && (
                <div className="cs-overview-grid-balanced">
                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
                        <Layers size={16} /> Optional Custom Student Steps
                      </strong>
                      <button type="button" className="cs-button cs-small" disabled={form.custom_steps.length >= 6} onClick={addCustomStep}>
                        <Plus size={14} /> Add Step
                      </button>
                    </div>

                    {form.custom_steps.length === 0 ? (
                      <div className="cs-notice">
                        No extra steps configured. Students will proceed straight through Academic Metrics, Required Documents, and Submit.
                      </div>
                    ) : form.custom_steps.map((st, sIdx) => (
                      <div key={st.id} style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 14, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>Extra Step #{sIdx + 1}</strong>
                          <button type="button" className="cs-icon-button" aria-label={`Remove custom step ${sIdx + 1}`} onClick={() => setForm(prev => ({ ...prev, custom_steps: prev.custom_steps.filter((_, i) => i !== sIdx) }))}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="cs-input">
                          <label htmlFor={`${idPrefix}-st-t-${sIdx}`}>Step Title *</label>
                          <input id={`${idPrefix}-st-t-${sIdx}`} required value={st.title} onChange={e => updateCustomStep(sIdx, { title: e.target.value })} />
                        </div>
                        <div className="cs-input">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label htmlFor={`${idPrefix}-st-d-${sIdx}`}>Guidance note for applicant</label>
                            <AiDraftButton token={token} task="custom_step_prompt" label="Draft guidance" context={{ step_title: st.title, schemeTitle: form.title }} onDraft={text => updateCustomStep(sIdx, { description: text })} />
                          </div>
                          <input id={`${idPrefix}-st-d-${sIdx}`} value={st.description || ''} onChange={e => updateCustomStep(sIdx, { description: e.target.value })} />
                        </div>

                        <div style={{ display: 'grid', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <small style={{ fontWeight: 700 }}>Fields ({st.fields?.length || 0}/15)</small>
                            <button
                              type="button"
                              className="cs-button cs-small"
                              onClick={() => updateCustomStep(sIdx, {
                                fields: [...(st.fields || []), { key: `q_${(st.fields?.length || 0) + 1}`, label: 'New Question', type: 'text', required: false, placeholder: '', options: [] }],
                              })}
                            >
                              <Plus size={13} /> Add Field
                            </button>
                          </div>
                          {(st.fields || []).map((fld, fIdx) => (
                            <div key={`${fld.key}-${fIdx}`} style={{ display: 'grid', gap: 6, padding: 10, borderRadius: 10, background: '#fff', border: '1px solid var(--cs-line)' }}>
                              <div className="cs-fields">
                                <div className="cs-input">
                                  <label>Field Label</label>
                                  <input value={fld.label} onChange={e => updateStepField(sIdx, fIdx, { label: e.target.value })} />
                                </div>
                                <div className="cs-input">
                                  <label>Input Type</label>
                                  <AriaListbox
                                    id={`${idPrefix}-ft-${sIdx}-${fIdx}`}
                                    value={fld.type}
                                    options={CUSTOM_FIELD_TYPES}
                                    onChange={val => updateStepField(sIdx, fIdx, { type: val })}
                                  />
                                </div>
                              </div>
                               {fld.type === 'select' && (
                                <div className="cs-input">
                                  <label>Options (comma-separated)</label>
                                  <input
                                    value={typeof fld.optionsText === 'string' ? fld.optionsText : (fld.options || []).join(', ')}
                                    onChange={e => updateStepField(sIdx, fIdx, {
                                      optionsText: e.target.value,
                                      options: e.target.value.split(',').map(x => x.trim()).filter(Boolean),
                                    })}
                                    placeholder="Option A, Option B, Option C"
                                  />
                                </div>
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                                  <input type="checkbox" checked={Boolean(fld.required)} onChange={e => updateStepField(sIdx, fIdx, { required: e.target.checked })} />
                                  <span>Required field</span>
                                </label>
                                <button
                                  type="button"
                                  className="cs-button cs-small"
                                  onClick={() => updateCustomStep(sIdx, { fields: st.fields.filter((_, j) => j !== fIdx) })}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gap: 12, padding: 16, borderRadius: 16, background: '#fff', border: '1px solid var(--cs-line)', alignContent: 'start' }}>
                    <strong style={{ fontSize: 14 }}>Public Card & Student Portal Preview</strong>
                    {resolvedPreviewBanner && (
                      <img src={resolvedPreviewBanner} alt="Scheme cover preview" style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 12 }} />
                    )}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="cs-pill">{form.category}</span>
                      <span className="cs-pill">{form.education_level}</span>
                      {form.is_renewable && <span className="cs-status cs-success">Renewable</span>}
                    </div>
                    <h3 style={{ margin: 0, fontSize: 19 }}>{form.title || 'Untitled Scholarship Scheme'}</h3>
                    <p style={{ fontSize: 13, color: 'var(--cs-muted)' }}>{form.benefit_summary || 'Benefit summary appears here'}</p>
                    <dl className="cs-dl">
                      <div><dt>Trust</dt><dd>{form.trust_label}</dd></div>
                      <div><dt>Seats</dt><dd>{form.quota_seats} · Deadline {form.deadline}</dd></div>
                      <div><dt>Checklist</dt><dd>{form.required_documents.length} doc(s), {form.custom_steps.length} extra step(s)</dd></div>
                    </dl>
                  </div>
                </div>
              )}

              {error && <div className="cs-notice cs-error" role="alert">{error}</div>}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                {step > 1 ? (
                  <button type="button" className="cs-button" onClick={() => setStep(s => s - 1)}><ArrowLeft size={15} /> Back</button>
                ) : <span />}
                {step < 4 ? (
                  <button type="button" className="cs-button cs-primary" onClick={() => setStep(s => s + 1)}>Continue <ArrowRight size={15} /></button>
                ) : (
                  <button type="submit" className="cs-button cs-primary" disabled={busy || !token}>
                    {busy ? 'Submitting proposal...' : editingCode ? 'Propose Scheme Update' : 'Propose Scheme Launch'}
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
