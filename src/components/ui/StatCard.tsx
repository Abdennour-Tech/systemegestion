import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'indigo';
  sub?: string;
}

const COLORS = {
  blue: { bg: 'bg-blue-50', icon: 'bg-blue-600', text: 'text-blue-600', sub: 'text-blue-400' },
  green: { bg: 'bg-emerald-50', icon: 'bg-emerald-600', text: 'text-emerald-600', sub: 'text-emerald-400' },
  orange: { bg: 'bg-orange-50', icon: 'bg-orange-500', text: 'text-orange-600', sub: 'text-orange-400' },
  red: { bg: 'bg-red-50', icon: 'bg-red-500', text: 'text-red-600', sub: 'text-red-400' },
  purple: { bg: 'bg-purple-50', icon: 'bg-purple-600', text: 'text-purple-600', sub: 'text-purple-400' },
  indigo: { bg: 'bg-indigo-50', icon: 'bg-indigo-600', text: 'text-indigo-600', sub: 'text-indigo-400' },
};

export default function StatCard({ label, value, icon: Icon, color, sub }: StatCardProps) {
  const c = COLORS[color];
  return (
    <div className={`rounded-2xl p-5 ${c.bg} flex items-center gap-4 shadow-sm border border-white`}>
      <div className={`w-12 h-12 rounded-xl ${c.icon} flex items-center justify-center shadow-md flex-shrink-0`}>
        <Icon size={22} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wide truncate">{label}</p>
        <p className={`text-2xl font-bold ${c.text} leading-tight`}>{value}</p>
        {sub && <p className={`text-xs ${c.sub} mt-0.5 truncate`}>{sub}</p>}
      </div>
    </div>
  );
}
