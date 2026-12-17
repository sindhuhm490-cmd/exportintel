type Variant = 'green' | 'red' | 'yellow' | 'blue' | 'purple' | 'gray' | 'indigo'

const variants: Record<Variant, string> = {
  green: 'bg-green-100 text-green-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  blue: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
  gray: 'bg-gray-100 text-gray-600',
  indigo: 'bg-indigo-100 text-indigo-700',
}

interface BadgeProps {
  label: string
  variant: Variant
}

export default function Badge({ label, variant }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${variants[variant]}`}>
      {label}
    </span>
  )
}

export function emailStatusBadge(status: string) {
  const map: Record<string, Variant> = { valid: 'green', invalid: 'red', unknown: 'gray' }
  return <Badge label={status} variant={map[status] || 'gray'} />
}

export function classificationBadge(cls: string) {
  const map: Record<string, Variant> = {
    'Business Buyer': 'green',
    'Individual Buyer': 'blue',
    'Irrelevant': 'red',
    'Needs Review': 'yellow',
  }
  return <Badge label={cls} variant={map[cls] || 'gray'} />
}
