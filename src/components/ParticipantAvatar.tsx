interface ParticipantAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const COLORS = [
  'bg-green-700', 'bg-amber-500', 'bg-blue-600', 'bg-purple-600',
  'bg-rose-500', 'bg-teal-600', 'bg-orange-500', 'bg-indigo-600',
];

function colorFor(name: string): string {
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) & 0xffffffff;
  return COLORS[Math.abs(hash) % COLORS.length];
}

export function ParticipantAvatar({ name, size = 'md' }: ParticipantAvatarProps) {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const sizeClass = size === 'sm' ? 'w-7 h-7 text-xs' : size === 'lg' ? 'w-12 h-12 text-lg' : 'w-9 h-9 text-sm';

  return (
    <div className={`${sizeClass} ${colorFor(name)} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}>
      {initials}
    </div>
  );
}
