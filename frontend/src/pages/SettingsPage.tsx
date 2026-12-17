import { useEffect, useState } from 'react'
import { Mail, CheckCircle, XCircle, ExternalLink, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import LoadingSpinner from '../components/LoadingSpinner'

export default function SettingsPage() {
  const { user } = useAuth()
  const [gmailStatus, setGmailStatus] = useState<{ connected: boolean; gmail_email?: string; configured: boolean } | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  const loadGmailStatus = async () => {
    try {
      const { data } = await api.get('/gmail/status')
      setGmailStatus(data)
    } catch {} finally { setLoadingStatus(false) }
  }

  useEffect(() => {
    loadGmailStatus()
    // Check if redirected from OAuth
    const params = new URLSearchParams(window.location.search)
    if (params.get('gmail') === 'connected') {
      toast.success('Gmail connected successfully!')
      window.history.replaceState({}, '', '/settings')
      loadGmailStatus()
    }
  }, [])

  const handleConnect = async () => {
    setConnecting(true)
    try {
      const { data } = await api.get('/gmail/oauth/url')
      window.location.href = data.url
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to get OAuth URL')
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    setDisconnecting(true)
    try {
      await api.post('/gmail/disconnect')
      toast.success('Gmail disconnected')
      loadGmailStatus()
    } catch { toast.error('Disconnect failed') } finally { setDisconnecting(false) }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Account Info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Account Information</h3>
        <div className="space-y-3">
          <div className="flex justify-between py-2 border-b border-gray-50">
            <span className="text-sm text-gray-500">Name</span>
            <span className="text-sm font-medium text-gray-800">{user?.name}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-50">
            <span className="text-sm text-gray-500">Email</span>
            <span className="text-sm text-gray-800">{user?.email}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-sm text-gray-500">Member since</span>
            <span className="text-sm text-gray-600">{user?.created_at?.slice(0, 10)}</span>
          </div>
        </div>
      </div>

      {/* Gmail Integration */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-red-50 rounded-lg flex items-center justify-center">
            <Mail className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">Gmail Integration</h3>
            <p className="text-xs text-gray-500">OAuth 2.0 – your password is never stored</p>
          </div>
        </div>

        {loadingStatus ? (
          <LoadingSpinner size="sm" />
        ) : !gmailStatus?.configured ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800">Gmail OAuth Not Configured</p>
                <p className="text-sm text-amber-700 mt-1">
                  To enable email sending, add <code className="bg-amber-100 px-1 rounded">GMAIL_CLIENT_ID</code> and{' '}
                  <code className="bg-amber-100 px-1 rounded">GMAIL_CLIENT_SECRET</code> to your <code className="bg-amber-100 px-1 rounded">.env</code> file.
                </p>
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-amber-700 font-medium mt-2 hover:underline"
                >
                  Open Google Cloud Console <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        ) : gmailStatus.connected ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-green-800">Gmail Connected</p>
                <p className="text-sm text-green-700">{gmailStatus.gmail_email}</p>
              </div>
            </div>
            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg disabled:opacity-60"
            >
              {disconnecting ? <LoadingSpinner size="sm" /> : <XCircle className="w-4 h-4" />}
              Disconnect Gmail
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <XCircle className="w-5 h-5 text-gray-400 shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-700">Gmail Not Connected</p>
                <p className="text-sm text-gray-500">Connect your Gmail account to send email campaigns.</p>
              </div>
            </div>
            <button
              onClick={handleConnect}
              disabled={connecting}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-60"
            >
              {connecting ? <LoadingSpinner size="sm" /> : <Mail className="w-4 h-4" />}
              {connecting ? 'Redirecting…' : 'Connect Gmail Account'}
            </button>
          </div>
        )}
      </div>

      {/* API Status */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-4">API Integration Status</h3>
        <div className="space-y-3">
          {[
            { name: 'Google Places API', desc: 'Business discovery', envKey: 'GOOGLE_PLACES_API_KEY' },
            { name: 'Google Custom Search API', desc: 'Web search discovery', envKey: 'GOOGLE_SEARCH_API_KEY' },
            { name: 'Google Gemini AI', desc: 'Lead classification', envKey: 'GEMINI_API_KEY' },
            { name: 'Gmail OAuth', desc: 'Email sending', envKey: 'GMAIL_CLIENT_ID' },
          ].map(({ name, desc, envKey }) => (
            <div key={envKey} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
              <div>
                <p className="text-sm font-medium text-gray-700">{name}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
              <div className="text-xs text-gray-400 font-mono bg-gray-50 px-2 py-1 rounded">{envKey}</div>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-4">
          Configure API keys in your backend <code className="bg-gray-100 px-1 rounded">.env</code> file. See README.md for setup instructions.
        </p>
      </div>

      {/* CSV Import Template */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-2">CSV Import Template</h3>
        <p className="text-sm text-gray-500 mb-3">Your CSV file should have these columns (headers are case-insensitive):</p>
        <code className="block text-xs bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-700 overflow-x-auto">
          company_name, contact_name, designation, email, phone, website, country, state, city, category, source_url
        </code>
      </div>
    </div>
  )
}
