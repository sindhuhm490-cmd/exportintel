import { useEffect, useState } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, LineChart, Line
} from 'recharts'
import { Download } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import api from '../services/api'
import { OverviewStats, AnalyticsData } from '../types'

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316']

export default function ReportsPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/reports/overview'), api.get('/reports/analytics')])
      .then(([s, a]) => { setStats(s.data); setAnalytics(a.data) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
  if (!stats || !analytics) return null

  const exportReport = () => window.open('/api/leads/export', '_blank')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Reports & Analytics</h2>
        <button onClick={exportReport} className="flex items-center gap-2 px-4 py-2 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700">
          <Download className="w-4 h-4" /> Export Leads CSV
        </button>
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Summary Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            { label: 'Total Leads', value: stats.total_leads },
            { label: 'Valid Emails', value: stats.valid_emails },
            { label: 'Invalid Emails', value: stats.invalid_emails },
            { label: 'Unknown', value: stats.unknown_emails },
            { label: 'Business Buyers', value: stats.business_buyers },
            { label: 'Individual Buyers', value: stats.individual_buyers },
            { label: 'Emails Sent', value: stats.emails_sent },
            { label: 'Campaigns', value: stats.total_campaigns },
          ].map(({ label, value }) => (
            <div key={label} className="p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-indigo-600">{value.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Country */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Leads by Country (Top 10)</h3>
          {analytics.leads_by_country.length === 0
            ? <p className="text-sm text-gray-400 text-center py-8">No data</p>
            : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={analytics.leads_by_country.slice(0, 10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="country" type="category" tick={{ fontSize: 11 }} width={90} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} name="Leads" />
                </BarChart>
              </ResponsiveContainer>
            )}
        </div>

        {/* Leads by Category */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Leads by Category</h3>
          {analytics.leads_by_category.length === 0
            ? <p className="text-sm text-gray-400 text-center py-8">No data</p>
            : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={analytics.leads_by_category} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={({ category, percent }) => `${(percent * 100).toFixed(0)}%`}>
                    {analytics.leads_by_category.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
        </div>

        {/* Monthly Trend */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Monthly Lead Discovery</h3>
          {analytics.monthly_leads.length === 0
            ? <p className="text-sm text-gray-400 text-center py-8">No data</p>
            : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={analytics.monthly_leads}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={{ r: 4, fill: '#6366f1' }} name="Leads" />
                </LineChart>
              </ResponsiveContainer>
            )}
        </div>

        {/* Campaign Performance */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Campaign Performance</h3>
          {analytics.campaign_stats.length === 0
            ? <p className="text-sm text-gray-400 text-center py-8">No campaigns yet</p>
            : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-gray-500">
                    <tr>
                      <th className="pb-2">Campaign</th>
                      <th className="pb-2 text-center">Sent</th>
                      <th className="pb-2 text-center">Failed</th>
                      <th className="pb-2 text-center">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.campaign_stats.map((c, i) => (
                      <tr key={i} className="border-t border-gray-50">
                        <td className="py-2 text-gray-700 max-w-[160px] truncate">{c.name}</td>
                        <td className="py-2 text-center text-green-600 font-medium">{c.sent}</td>
                        <td className="py-2 text-center text-red-500">{c.failed}</td>
                        <td className="py-2 text-center text-gray-400 text-xs">{c.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </div>
    </div>
  )
}
