import { useEffect, useState, useRef } from 'react'
import {
  Plus, Upload, Download, Search, Trash2, Edit3, CheckSquare,
  Filter, X, ExternalLink, Mail, Phone
} from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { Lead, LeadListResponse } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'
import { emailStatusBadge, classificationBadge } from '../components/Badge'

const PAGE_SIZE = 20

export default function LeadManagementPage() {
  const [data, setData] = useState<LeadListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [emailFilter, setEmailFilter] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [showAddModal, setShowAddModal] = useState(false)
  const [editLead, setEditLead] = useState<Lead | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const loadLeads = async () => {
    setLoading(true)
    try {
      const params: any = { page, size: PAGE_SIZE }
      if (search) params.search = search
      if (countryFilter) params.country = countryFilter
      if (categoryFilter) params.category = categoryFilter
      if (emailFilter) params.email_status = emailFilter
      if (classFilter) params.classification = classFilter
      const { data: res } = await api.get('/leads', { params })
      setData(res)
    } catch {
      toast.error('Failed to load leads')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadLeads() }, [page, search, countryFilter, categoryFilter, emailFilter, classFilter])

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (data?.items.every((l) => selected.has(l.id))) {
      setSelected(new Set())
    } else {
      setSelected(new Set(data?.items.map((l) => l.id) || []))
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/leads/${deleteId}`)
      toast.success('Lead deleted')
      loadLeads()
    } catch { toast.error('Delete failed') } finally { setDeleteId(null) }
  }

  const handleBulkDelete = async () => {
    try {
      await api.delete('/leads', { data: Array.from(selected) })
      toast.success(`Deleted ${selected.size} leads`)
      setSelected(new Set())
      loadLeads()
    } catch { toast.error('Bulk delete failed') } finally { setBulkDeleteConfirm(false) }
  }

  const handleValidate = async (id: number) => {
    try {
      const { data: r } = await api.post(`/leads/${id}/validate`)
      toast.success(`Email: ${r.status}`)
      loadLeads()
    } catch { toast.error('Validation failed') }
  }

  const handleBulkValidate = async () => {
    if (selected.size === 0) return
    try {
      await api.post('/leads/validate-bulk', Array.from(selected))
      toast.success('Validation complete')
      loadLeads()
    } catch { toast.error('Bulk validation failed') }
  }

  const handleExport = () => { window.open('/api/leads/export', '_blank') }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    try {
      const { data: r } = await api.post('/leads/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success(`Imported ${r.imported} leads (${r.duplicates} duplicates skipped)`)
      loadLeads()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Import failed')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Lead Management</h2>
          <p className="text-sm text-gray-500">{data?.total ?? 0} total leads</p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleImport} />
          <button onClick={() => fileRef.current?.click()} className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700">
            <Upload className="w-4 h-4" /> Import CSV
          </button>
          <button onClick={handleExport} className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700">
            <Download className="w-4 h-4" /> Export
          </button>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg">
            <Plus className="w-4 h-4" /> Add Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search leads…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <select value={countryFilter} onChange={(e) => { setCountryFilter(e.target.value); setPage(1) }} className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="">All Countries</option>
            <option>United States</option><option>United Kingdom</option><option>Germany</option>
            <option>Australia</option><option>Canada</option><option>Singapore</option>
          </select>
          <select value={emailFilter} onChange={(e) => { setEmailFilter(e.target.value); setPage(1) }} className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="">All Email Status</option>
            <option value="valid">Valid</option>
            <option value="invalid">Invalid</option>
            <option value="unknown">Unknown</option>
          </select>
          <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1) }} className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="">All Classifications</option>
            <option>Business Buyer</option>
            <option>Individual Buyer</option>
            <option>Irrelevant</option>
            <option>Needs Review</option>
          </select>
          {(search || countryFilter || emailFilter || classFilter) && (
            <button onClick={() => { setSearch(''); setCountryFilter(''); setEmailFilter(''); setClassFilter(''); setPage(1) }} className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-500">
              <X className="w-4 h-4" /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Bulk Actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3">
          <span className="text-sm font-medium text-indigo-700">{selected.size} selected</span>
          <button onClick={handleBulkValidate} className="text-sm text-indigo-600 hover:underline">Validate emails</button>
          <button onClick={() => setBulkDeleteConfirm(true)} className="text-sm text-red-500 hover:underline">Delete selected</button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-sm text-gray-500 hover:underline">Clear</button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : !data?.items.length ? (
          <EmptyState
            icon={Users}
            title="No leads found"
            description="Start by running a buyer discovery search or importing a CSV file."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="p-3 w-10">
                    <input type="checkbox" checked={data.items.every((l) => selected.has(l.id))} onChange={toggleSelectAll} className="rounded" />
                  </th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Company</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Contact</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Email</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Country</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Category</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Email Status</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">AI Class.</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((lead) => (
                  <tr key={lead.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="p-3">
                      <input type="checkbox" checked={selected.has(lead.id)} onChange={() => toggleSelect(lead.id)} className="rounded" />
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-gray-800 max-w-[160px] truncate">{lead.company_name}</div>
                      {lead.website && (
                        <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-500 hover:underline flex items-center gap-1 mt-0.5">
                          <ExternalLink className="w-3 h-3" /> website
                        </a>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="text-gray-700">{lead.contact_name || '—'}</div>
                      {lead.designation && <div className="text-xs text-gray-400">{lead.designation}</div>}
                    </td>
                    <td className="p-3">
                      <div className="text-gray-600 text-xs max-w-[160px] truncate">{lead.email || '—'}</div>
                      {lead.phone && <div className="text-xs text-gray-400">{lead.phone}</div>}
                    </td>
                    <td className="p-3 text-gray-600">{lead.country || '—'}</td>
                    <td className="p-3 text-gray-500 text-xs">{lead.category || '—'}</td>
                    <td className="p-3">{emailStatusBadge(lead.email_status)}</td>
                    <td className="p-3">
                      {lead.ai_classification
                        ? classificationBadge(lead.ai_classification.classification)
                        : <span className="text-xs text-gray-400">Not classified</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleValidate(lead.id)} title="Validate email" className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded">
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setEditLead(lead)} title="Edit" className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setDeleteId(lead.id)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">Page {page} of {data.pages} ({data.total} leads)</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-50">Previous</button>
              <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-50">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
      {showAddModal && <AddLeadModal onClose={() => setShowAddModal(false)} onSaved={() => { setShowAddModal(false); loadLeads() }} />}
      {editLead && <EditLeadModal lead={editLead} onClose={() => setEditLead(null)} onSaved={() => { setEditLead(null); loadLeads() }} />}

      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete Lead"
        message="This lead will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        dangerous
      />
      <ConfirmDialog
        isOpen={bulkDeleteConfirm}
        title={`Delete ${selected.size} Leads`}
        message="All selected leads will be permanently deleted."
        confirmLabel="Delete All"
        onConfirm={handleBulkDelete}
        onCancel={() => setBulkDeleteConfirm(false)}
        dangerous
      />
    </div>
  )
}

// Reusable form for lead fields
function LeadForm({ value, onChange }: { value: any; onChange: (v: any) => void }) {
  const fields = [
    { key: 'company_name', label: 'Company Name *', required: true },
    { key: 'contact_name', label: 'Contact Name' },
    { key: 'designation', label: 'Designation' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'phone', label: 'Phone' },
    { key: 'website', label: 'Website' },
    { key: 'country', label: 'Country' },
    { key: 'state', label: 'State' },
    { key: 'city', label: 'City' },
    { key: 'category', label: 'Category' },
    { key: 'source_url', label: 'Source URL' },
  ]
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {fields.map(({ key, label, required, type }) => (
        <div key={key} className={key === 'company_name' ? 'sm:col-span-2' : ''}>
          <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
          <input
            type={type || 'text'}
            value={value[key] || ''}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
            required={required}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
      ))}
    </div>
  )
}

function AddLeadModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ company_name: '', contact_name: '', designation: '', email: '', phone: '', website: '', country: '', state: '', city: '', category: '', source_url: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/leads', form)
      toast.success('Lead added')
      onSaved()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to add lead')
    } finally { setLoading(false) }
  }

  return (
    <Modal title="Add New Lead" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <LeadForm value={form} onChange={setForm} />
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
            {loading ? 'Saving…' : 'Add Lead'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function EditLeadModal({ lead, onClose, onSaved }: { lead: Lead; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ company_name: lead.company_name, contact_name: lead.contact_name || '', designation: lead.designation || '', email: lead.email || '', phone: lead.phone || '', website: lead.website || '', country: lead.country || '', state: lead.state || '', city: lead.city || '', category: lead.category || '', source_url: lead.source_url || '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.put(`/leads/${lead.id}`, form)
      toast.success('Lead updated')
      onSaved()
    } catch { toast.error('Update failed') } finally { setLoading(false) }
  }

  return (
    <Modal title="Edit Lead" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <LeadForm value={form} onChange={setForm} />
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

// Fix missing import
import { Users } from 'lucide-react'
