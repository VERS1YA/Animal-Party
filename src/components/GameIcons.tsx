import { useState } from 'react';
import { Award, Shield } from 'lucide-react';
import {
  RANK_ICON_URLS,
  ROLE_ICON_URLS,
  normalizePrimaryRole,
  normalizeRankTier,
  type PrimaryRole,
  type RankTier,
  type SecondaryRole,
  type SlotRole,
} from '../types/tournament';

export function RoleIcon({
  role,
  className = 'w-4 h-4',
}: {
  role: PrimaryRole | SecondaryRole | SlotRole | string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (role === 'Универсал' || role === 'Запасной' || failed) {
    return <Shield className={`${className} text-[#d8ad48] shrink-0`} />;
  }

  const normalized = normalizePrimaryRole(role);
  const src = ROLE_ICON_URLS[normalized];

  return (
    <img
      src={src}
      alt={role}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain shrink-0 brightness-110`}
    />
  );
}

export function RankIcon({
  rank,
  className = 'w-5 h-5',
}: {
  rank: RankTier | string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <Award className={`${className} text-[#f1d581] shrink-0`} />;
  }

  const normalized = normalizeRankTier(rank);
  const src = RANK_ICON_URLS[normalized];

  return (
    <img
      src={src}
      alt={rank}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
}
