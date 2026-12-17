export interface User {
  id: number
  name: string
  email: string
  gmail_email?: string
  created_at: string
}

export interface AuthToken {
  access_token: string
  token_type: string
  user: User
}

export interface Lead {
  id: number
  company_name: string
  contact_name?: string
  designation?: string
  email?: string
  phone?: string
  website?: string
  country?: string
  state?: string
  city?: string
  category?: string
  source_url?: string
  email_status: 'valid' | 'invalid' | 'unknown'
  email_validated_at?: string
  is_unsubscribed: string
  created_at: string
  updated_at: string
  ai_classification?: AIClassification
}

export interface AIClassification {
  id: number
  classification: 'Business Buyer' | 'Individual Buyer' | 'Irrelevant' | 'Needs Review'
  buyer_category?: string
  relevance_score?: number
  explanation?: string
  classified_at: string
}

export interface LeadListResponse {
  items: Lead[]
  total: number
  page: number
  size: number
  pages: number
}

export interface Campaign {
  id: number
  campaign_name: string
  subject: string
  email_body: string
  attachment_path?: string
  product_name?: string
  status: 'draft' | 'sending' | 'completed' | 'failed'
  total_recipients: number
  sent_count: number
  failed_count: number
  created_at: string
  sent_at?: string
}

export interface EmailLog {
  id: number
  campaign_id: number
  lead_id: number
  recipient_email: string
  status: 'pending' | 'sent' | 'failed'
  error_message?: string
  sent_at?: string
  created_at: string
}

export interface SearchHistory {
  id: number
  product_name: string
  exporting_country: string
  target_country: string
  buyer_category?: string
  target_city?: string
  search_keywords?: string
  results_count: number
  created_at: string
}

export interface OverviewStats {
  total_leads: number
  valid_emails: number
  invalid_emails: number
  unknown_emails: number
  business_buyers: number
  individual_buyers: number
  emails_sent: number
  emails_failed: number
  total_campaigns: number
}

export interface AnalyticsData {
  leads_by_country: Array<{ country: string; count: number }>
  leads_by_category: Array<{ category: string; count: number }>
  email_status_breakdown: Array<{ status: string; count: number }>
  classification_breakdown: Array<{ classification: string; count: number }>
  monthly_leads: Array<{ month: string; count: number }>
  campaign_stats: Array<{
    name: string; sent: number; failed: number; total: number; date: string
  }>
  high_relevance_leads: number
}
