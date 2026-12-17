import { useEffect, useState } from 'react'
import { Mail, Plus, Send, Eye, Paperclip, X, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { Campaign, Lead, EmailLog } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'

const EMAIL_TEMPLATE = `Hello {{contact_name}},

We are reaching out to introduce our premium range of {{product_name}} sourced from India.

We would be highly interested in exploring a potential business opportunity with {{company_name}} and believe our products would be a great fit for your market.

Please find our product presentation attached for your reference.

We would be delighted to discuss your requirements further and arrange a sample shipment at your convenience.

Looking forward to hearing from you.

Best regards,
Export Sales Team`

export default function EmailCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [viewLogs, setViewLogs] = useState<number | null>(null)

  const loadCampaigns = async () => {
    try {
      const { data } = await api.get('/campaigns')
      setCampaigns(data)
    } catch { toast.error('Failed to load campaigns') } finally { setLoading(false) }
  }

  useEffect(() => { loadCampaigns() }, [])

  const statusColor = (s: string) => {
    const map: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-600',
      sending: 'bg-blue-100 text-blue-700',
      completed: 'bg-green-100 text-green-700',
      failed: 'bg-red-100 text-red-700',
    }
    return map[s] || 'bg-gray-100 text-gray-600'
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Email Campaigns</h2>
          <p className="text-sm text-gray-500">Create and send personalized outreach campaigns via Gmail</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No campaigns yet"
          description="Create your first personalized email campaign to reach potential buyers."
          action={<button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700">Create Campaign</button>}
        />
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-gray-800 truncate">{c.campaign_name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(c.status)}`}>{c.status}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1 truncate">{c.subject}</p>
                  {c.product_name && <p className="text-xs text-gray-400 mt-0.5">Product: {c.product_name}</p>}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-400">Created {c.created_at.slice(0, 10)}</p>
                  {c.sent_at && <p className="text-xs text-gray-400">Sent {c.sent_at.slice(0, 10)}</p>}
                </div>
              </div>

              <div className="flex items-center gap-6 mt-3 pt-3 border-t border-gray-50">
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-800">{c.total_recipients}</p>
                  <p className="text-xs text-gray-400">Recipients</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-green-600">{c.sent_count}</p>
                  <p className="text-xs text-gray-400">Sent</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-red-500">{c.failed_count}</p>
                  <p className="text-xs text-gray-400">Failed</p>
                </div>
                <div className="ml-auto flex gap-2">
                  <button onClick={() => setViewLogs(c.id)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200">
                    <Eye className="w-3.5 h-3.5" /> View Logs
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateCampaignModal onClose={() => setShowCreate(false)} onSaved={() => { setShowCreate(false); loadCampaigns() }} />}
      {viewLogs !== null && <CampaignLogsModal campaignId={viewLogs} onClose={() => setViewLogs(null)} />}
    </div>
  )
}

function CreateCampaignModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [step, setStep] = useState<'compose' | 'select' | 'preview' | 'confirm'>('compose')
  const [form, setForm] = useState({
    campaign_name: '',
    subject: 'Business Opportunity – {{product_name}} from India',
    email_body: EMAIL_TEMPLATE,
    product_name: 'Singing Bowls',
  })
  const [leads, setLeads] = useState<Lead[]>([])
  const [selectedLeads, setSelectedLeads] = useState<Set<number>>(new Set())
  const [leadsLoading, setLeadsLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [campaignId, setCampaignId] = useState<number | null>(null)
  const [confirmSend, setConfirmSend] = useState(false)

  const loadLeads = async () => {
    setLeadsLoading(true)
    try {
      const { data } = await api.get('/leads', { params: { size: 100, email_status: 'valid' } })
      setLeads(data.items)
    } catch {} finally { setLeadsLoading(false) }
  }

  useEffect(() => { if (step === 'select') loadLeads() }, [step])

  const toggleLead = (id: number) => {
    setSelectedLeads((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const handleCreate = async () => {
    if (selectedLeads.size === 0) { toast.error('Select at least one lead'); return }
    try {
      const { data } = await api.post('/campaigns', {
        ...form,
        lead_ids: Array.from(selectedLeads),
      })
      setCampaignId(data.id)
      setStep('preview')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create campaign')
    }
  }

  const handleSend = async () => {
    if (!campaignId) return
    setSending(true)
    try {
      const { data } = await api.post(`/campaigns/${campaignId}/send`, { confirmed: true })
      toast.success(`Sent ${data.sent} emails successfully`)
      setConfirmSend(false)
      onSaved()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Send failed')
    } finally { setSending(false) }
  }

  const previewEmail = (lead: Lead) => {
    const name = lead.contact_name || 'Sir/Madam'
    return {
      subject: form.subject.replace('{{product_name}}', form.product_name),
      body: form.email_body
        .replace('{{contact_name}}', name)
        .replace(/{{company_name}}/g, lead.company_name)
        .replace(/{{product_name}}/g, form.product_name)
        .replace(/{{country}}/g, lead.country || ''),
    }
  }

  const previewLead = leads.find((l) => selectedLeads.has(l.id))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            {['compose', 'select', 'preview', 'confirm'].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-semibold ${
                  ['compose', 'select', 'preview', 'confirm'].indexOf(step) >= i ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-400'
                }`}>{i + 1}</div>
                <span className="text-xs capitalize text-gray-500 hidden sm:inline">{s}</span>
                {i < 3 && <span className="text-gray-200">›</span>}
              </div>
            ))}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5">
          {step === 'compose' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-800">Compose Campaign</h3>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Campaign Name *</label>
                <input value={form.campaign_name} onChange={(e) => setForm({ ...form, campaign_name: e.target.value })} required placeholder="e.g. Singing Bowls – US Outreach Q1" className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Product Name</label>
                <input value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Subject Line *</label>
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Email Body *</label>
                <div className="text-xs text-gray-400 mb-1">Use: {'{{contact_name}}'}, {'{{company_name}}'}, {'{{product_name}}'}, {'{{country}}'}</div>
                <textarea value={form.email_body} onChange={(e) => setForm({ ...form, email_body: e.target.value })} rows={12} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono" />
              </div>
              <button onClick={() => { if (!form.campaign_name || !form.email_body) { toast.error('Fill required fields'); return } setStep('select') }} className="w-full py-2.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700">
                Continue: Select Recipients →
              </button>
            </div>
          )}

          {step === 'select' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">Select Recipients</h3>
                <span className="text-sm text-gray-500">{selectedLeads.size} selected (valid emails only)</span>
              </div>
              {leadsLoading ? <div className="flex justify-center py-8"><LoadingSpinner /></div> : (
                <div className="max-h-72 overflow-y-auto border border-gray-100 rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="p-2 w-10"><input type="checkbox" onChange={() => { if (selectedLeads.size === leads.length) setSelectedLeads(new Set()); else setSelectedLeads(new Set(leads.map((l) => l.id))) }} className="rounded" /></th>
                        <th className="p-2 text-left text-xs text-gray-500">Company</th>
                        <th className="p-2 text-left text-xs text-gray-500">Email</th>
                        <th className="p-2 text-left text-xs text-gray-500">Country</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((l) => (
                        <tr key={l.id} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="p-2"><input type="checkbox" checked={selectedLeads.has(l.id)} onChange={() => toggleLead(l.id)} className="rounded" /></td>
                          <td className="p-2 font-medium text-gray-700">{l.company_name}</td>
                          <td className="p-2 text-gray-500 text-xs">{l.email}</td>
                          <td className="p-2 text-gray-400 text-xs">{l.country}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {leads.length === 0 && <p className="text-center text-sm text-gray-400 py-8">No leads with valid emails found. Validate emails first in Lead Management.</p>}
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={() => setStep('compose')} className="flex-1 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">← Back</button>
                <button onClick={handleCreate} disabled={selectedLeads.size === 0} className="flex-1 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
                  Create Campaign ({selectedLeads.size} recipients) →
                </button>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-800">Preview Email</h3>
              {previewLead && (() => { const { subject, body } = previewEmail(previewLead); return (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                    <p className="text-xs text-gray-500">To: <span className="text-gray-700">{previewLead.email}</span></p>
                    <p className="text-xs text-gray-500 mt-1">Subject: <span className="text-gray-700 font-medium">{subject}</span></p>
                  </div>
                  <div className="px-4 py-4">
                    <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">{body}</pre>
                  </div>
                </div>
              )})()}
              <p className="text-sm text-gray-500">Campaign ID #{campaignId} created with {selectedLeads.size} recipient(s).</p>
              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Save as Draft</button>
                <button onClick={() => setConfirmSend(true)} className="flex-1 flex items-center justify-center gap-2 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700">
                  <Send className="w-4 h-4" /> Send Campaign
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmSend}
        title={`Send to ${selectedLeads.size} Recipients?`}
        message="This will send real emails through your connected Gmail account. This action cannot be undone."
        confirmLabel={sending ? 'Sending…' : 'Yes, Send Now'}
        onConfirm={handleSend}
        onCancel={() => setConfirmSend(false)}
      />
    </div>
  )
}

function CampaignLogsModal({ campaignId, onClose }: { campaignId: number; onClose: () => void }) {
  const [logs, setLogs] = useState<EmailLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/campaigns/${campaignId}/logs`).then(({ data }) => setLogs(data)).finally(() => setLoading(false))
  }, [campaignId])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Campaign Email Logs</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="p-5">
          {loading ? <LoadingSpinner /> : logs.length === 0 ? <p className="text-sm text-gray-400 text-center py-6">No logs yet</p> : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div key={log.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                  {log.status === 'sent' ? <CheckCircle className="w-4 h-4 text-green-500 shrink-0" /> : log.status === 'failed' ? <XCircle className="w-4 h-4 text-red-500 shrink-0" /> : <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-700 truncate">{log.recipient_email}</p>
                    {log.error_message && <p className="text-xs text-red-500 mt-0.5">{log.error_message}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${log.status === 'sent' ? 'bg-green-100 text-green-700' : log.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>{log.status}</span>
                    {log.sent_at && <p className="text-xs text-gray-400 mt-0.5">{log.sent_at.slice(0, 16).replace('T', ' ')}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
