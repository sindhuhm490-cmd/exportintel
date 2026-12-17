import { useState } from 'react'
import { Search, Clock, AlertCircle, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { SearchHistory } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'

const BUYER_CATEGORIES = [
  'Importers', 'Wholesalers', 'Distributors', 'Retailers',
  'Wellness Stores', 'Showrooms', 'Online Retailers', 'Trading Companies', 'All'
]

const COUNTRIES = [
  'United States', 'United Kingdom', 'Germany', 'France', 'Australia',
  'Canada', 'Japan', 'Singapore', 'UAE', 'Netherlands', 'Italy', 'Spain',
  'Brazil', 'Mexico', 'South Korea'
]

export default function BuyerDiscoveryPage() {
  const [form, setForm] = useState({
    product_name: 'Singing Bowls',
    exporting_country: 'India',
    target_country: 'United States',
    buyer_category: 'Importers',
    target_city: '',
    search_keywords: '',
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [history, setHistory] = useState<SearchHistory[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)

  const loadHistory = async () => {
    if (historyLoaded) return
    try {
      const { data } = await api.get('/discovery/history')
      setHistory(data)
      setHistoryLoaded(true)
    } catch {}
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    try {
      const { data } = await api.post('/discovery/search', form)
      setResult(data)
      setHistoryLoaded(false)
      if (data.new_leads > 0) {
        toast.success(`Found ${data.new_leads} new leads!`)
      } else {
        toast(data.message || 'Search complete', { icon: 'ℹ️' })
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Discovery Form */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 bg-indigo-100 rounded-lg flex items-center justify-center">
            <Search className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-800">Find Potential Buyers</h2>
            <p className="text-xs text-gray-500">Search international markets for relevant importers and buyers</p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
            <input
              type="text"
              value={form.product_name}
              onChange={(e) => setForm({ ...form, product_name: e.target.value })}
              required
              placeholder="e.g. Singing Bowls, Yoga Mats"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Exporting Country *</label>
            <input
              type="text"
              value={form.exporting_country}
              onChange={(e) => setForm({ ...form, exporting_country: e.target.value })}
              required
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Country *</label>
            <select
              value={form.target_country}
              onChange={(e) => setForm({ ...form, target_country: e.target.value })}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Buyer Category</label>
            <select
              value={form.buyer_category}
              onChange={(e) => setForm({ ...form, buyer_category: e.target.value })}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              {BUYER_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Target City / State</label>
            <input
              type="text"
              value={form.target_city}
              onChange={(e) => setForm({ ...form, target_city: e.target.value })}
              placeholder="e.g. New York, California"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search Keywords</label>
            <input
              type="text"
              value={form.search_keywords}
              onChange={(e) => setForm({ ...form, search_keywords: e.target.value })}
              placeholder="e.g. meditation, holistic, wellness"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium rounded-lg transition-colors"
            >
              {loading ? <LoadingSpinner size="sm" /> : <Search className="w-4 h-4" />}
              {loading ? 'Searching…' : 'Find Buyers'}
            </button>
          </div>
        </form>
      </div>

      {/* Result Banner */}
      {result && (
        <div className={`rounded-xl p-5 border ${result.new_leads > 0 ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-start gap-3">
            {result.new_leads > 0
              ? <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
              : <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
            }
            <div>
              <p className={`font-semibold ${result.new_leads > 0 ? 'text-green-800' : 'text-amber-800'}`}>
                {result.message}
              </p>
              <div className="flex gap-6 mt-2 text-sm">
                <span className="text-gray-600">New leads: <strong>{result.new_leads}</strong></span>
                <span className="text-gray-600">Duplicates skipped: <strong>{result.duplicate_leads}</strong></span>
                <span className="text-gray-600">Total found: <strong>{result.total_found}</strong></span>
              </div>
              {result.new_leads > 0 && (
                <a href="/leads" className="text-sm text-indigo-600 font-medium mt-2 inline-block hover:underline">
                  View leads →
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Search History */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            <h3 className="font-semibold text-gray-800">Search History</h3>
          </div>
          {!historyLoaded && (
            <button onClick={loadHistory} className="text-sm text-indigo-600 hover:underline">Load history</button>
          )}
        </div>
        {historyLoaded && history.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-6">No searches yet</p>
        )}
        {history.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                  <th className="pb-2 font-medium">Product</th>
                  <th className="pb-2 font-medium">Target Country</th>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 font-medium">Results</th>
                  <th className="pb-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {history.map((s) => (
                  <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 font-medium text-gray-800">{s.product_name}</td>
                    <td className="py-2 text-gray-600">{s.target_country}</td>
                    <td className="py-2 text-gray-600">{s.buyer_category || '—'}</td>
                    <td className="py-2"><span className="text-indigo-600 font-semibold">{s.results_count}</span></td>
                    <td className="py-2 text-gray-400">{s.created_at.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
