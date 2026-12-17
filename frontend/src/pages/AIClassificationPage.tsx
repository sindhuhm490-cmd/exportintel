import { useEffect, useState } from 'react'
import { Brain, Zap, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { Lead, LeadListResponse } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { classificationBadge } from '../components/Badge'

export default function AIClassificationPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [classifyingId, setClassifyingId] = useState<number | null>(null)
  const [bulkClassifying, setBulkClassifying] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [product, setProduct] = useState('Singing Bowls')
  const [exporting, setExporting] = useState('India')

  const loadLeads = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/leads', { params: { page, size: 20 } })
      setLeads(data.items)
      setTotal(data.total)
    } catch { toast.error('Failed to load leads') } finally { setLoading(false) }
  }

  useEffect(() => { loadLeads() }, [page])

  const classifySingle = async (leadId: number) => {
    setClassifyingId(leadId)
    try {
      await api.post(`/ai/classify/${leadId}`, { product_name: product, exporting_country: exporting })
      toast.success('Classification complete')
      loadLeads()
    } catch { toast.error('Classification failed') } finally { setClassifyingId(null) }
  }

  const classifyBulk = async () => {
    if (selected.size === 0) { toast('Select leads first', { icon: 'ℹ️' }); return }
    if (selected.size > 50) { toast.error('Max 50 leads per bulk operation'); return }
    setBulkClassifying(true)
    try {
      const { data } = await api.post('/ai/classify-bulk', {
        lead_ids: Array.from(selected),
        product_name: product,
        exporting_country: exporting,
      })
      toast.success(`Classified ${data.total} leads`)
      setSelected(new Set())
      loadLeads()
    } catch { toast.error('Bulk classification failed') } finally { setBulkClassifying(false) }
  }

  const toggleSelect = (id: number) => {
    setSelected((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const scoreColor = (score?: number) => {
    if (!score) return 'text-gray-400'
    if (score >= 70) return 'text-green-600 font-semibold'
    if (score >= 40) return 'text-yellow-600'
    return 'text-red-500'
  }

  return (
    <div className="space-y-5">
      {/* Config */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-purple-100 rounded-lg flex items-center justify-center">
            <Brain className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-800">AI Buyer Classification</h2>
            <p className="text-xs text-gray-500">Powered by Google Gemini</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Product Name</label>
            <input
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Exporting Country</label>
            <input
              value={exporting}
              onChange={(e) => setExporting(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={classifyBulk}
              disabled={bulkClassifying || selected.size === 0}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm rounded-lg transition-colors"
            >
              {bulkClassifying ? <LoadingSpinner size="sm" /> : <Zap className="w-4 h-4" />}
              {bulkClassifying ? 'Classifying…' : `Classify ${selected.size > 0 ? selected.size : ''} Selected`}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : !leads.length ? (
          <EmptyState icon={Brain} title="No leads to classify" description="Add or import leads first." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="p-3 w-10"><input type="checkbox" onChange={() => { if (selected.size === leads.length) { setSelected(new Set()) } else { setSelected(new Set(leads.map((l) => l.id))) } }} checked={selected.size === leads.length && leads.length > 0} className="rounded" /></th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Company</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Category</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Classification</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Buyer Type</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Score</th>
                  <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <>
                    <tr key={lead.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="p-3"><input type="checkbox" checked={selected.has(lead.id)} onChange={() => toggleSelect(lead.id)} className="rounded" /></td>
                      <td className="p-3">
                        <div className="font-medium text-gray-800 max-w-[180px] truncate">{lead.company_name}</div>
                        <div className="text-xs text-gray-400">{lead.country || '—'}</div>
                      </td>
                      <td className="p-3 text-xs text-gray-500">{lead.category || '—'}</td>
                      <td className="p-3">
                        {lead.ai_classification ? classificationBadge(lead.ai_classification.classification) : <span className="text-xs text-gray-400">Not classified</span>}
                      </td>
                      <td className="p-3 text-xs text-gray-600">{lead.ai_classification?.buyer_category || '—'}</td>
                      <td className={`p-3 text-sm ${scoreColor(lead.ai_classification?.relevance_score)}`}>
                        {lead.ai_classification?.relevance_score != null ? `${lead.ai_classification.relevance_score}/100` : '—'}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => classifySingle(lead.id)}
                            disabled={classifyingId === lead.id}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg disabled:opacity-60"
                          >
                            {classifyingId === lead.id ? <LoadingSpinner size="sm" /> : <RefreshCw className="w-3 h-3" />}
                            {lead.ai_classification ? 'Reclassify' : 'Classify'}
                          </button>
                          {lead.ai_classification?.explanation && (
                            <button onClick={() => setExpandedId(expandedId === lead.id ? null : lead.id)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded">
                              {expandedId === lead.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedId === lead.id && lead.ai_classification?.explanation && (
                      <tr key={`exp-${lead.id}`} className="bg-purple-50">
                        <td colSpan={7} className="px-4 py-3">
                          <p className="text-xs text-purple-800 font-medium mb-1">AI Reasoning:</p>
                          <p className="text-sm text-purple-700">{lead.ai_classification.explanation}</p>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {/* Pagination */}
        {total > 20 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">Page {page} of {Math.ceil(total / 20)}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-50">Previous</button>
              <button disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(page + 1)} className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-50">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
