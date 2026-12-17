import { useEffect, useState } from 'react'
import {
  Users, CheckCircle, XCircle, Building2, User, Mail, TrendingUp, Globe2
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import StatCard from '../components/StatCard'
import LoadingSpinner from '../components/LoadingSpinner'
import api from '../services/api'
import { OverviewStats, AnalyticsData } from '../types'

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

export default function OverviewPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, a] = await Promise.all([
          api.get('/reports/overview'),
          api.get('/reports/analytics'),
        ])
        setStats(s.data)
        setAnalytics(a.data)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
  if (!stats || !analytics) return null

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Leads" value={stats.total_leads} icon={Users} color="text-indigo-600" bg="bg-indigo-50" />
        <StatCard title="Valid Emails" value={stats.valid_emails} icon={CheckCircle} color="text-green-600" bg="bg-green-50" />
        <StatCard title="Invalid Emails" value={stats.invalid_emails} icon={XCircle} color="text-red-500" bg="bg-red-50" />
        <StatCard title="Business Buyers" value={stats.business_buyers} icon={Building2} color="text-blue-600" bg="bg-blue-50" />
        <StatCard title="Individual Buyers" value={stats.individual_buyers} icon={User} color="text-purple-600" bg="bg-purple-50" />
        <StatCard title="Emails Sent" value={stats.emails_sent} icon={Mail} color="text-teal-600" bg="bg-teal-50" />
        <StatCard title="Total Campaigns" value={stats.total_campaigns} icon={TrendingUp} color="text-orange-600" bg="bg-orange-50" />
        <StatCard title="High Relevance Leads" value={analytics.high_relevance_leads} icon={Globe2} color="text-indigo-600" bg="bg-indigo-50" subtitle="Score ≥ 70" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Lead Discovery */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Lead Discovery Trend</h3>
          {analytics.monthly_leads.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={analytics.monthly_leads}>
                <defs>
                  <linearGradient id="leadGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#6366f1" fill="url(#leadGrad)" strokeWidth={2} name="Leads" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Buyer Classification */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">AI Classification Breakdown</h3>
          {analytics.classification_breakdown.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">No classifications yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={analytics.classification_breakdown} dataKey="count" nameKey="classification" cx="50%" cy="50%" outerRadius={80} label={({ classification, percent }) => `${classification} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {analytics.classification_breakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Country */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Buyer Country Distribution</h3>
          {analytics.leads_by_country.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">No country data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={analytics.leads_by_country.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="country" type="category" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} name="Leads" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Email Status */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Email Validation Status</h3>
          {analytics.email_status_breakdown.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">No validation data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={analytics.email_status_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Leads">
                  {analytics.email_status_breakdown.map((entry, i) => (
                    <Cell key={i} fill={entry.status === 'valid' ? '#10b981' : entry.status === 'invalid' ? '#ef4444' : '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
