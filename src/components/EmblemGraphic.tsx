import { useState } from 'react';
import { Shield } from 'lucide-react';
import {
  EMBLEM_PRESETS,
  PRESET_TOURNAMENT_TEAMS,
  type EmblemId,
} from '../types/tournament';

interface EmblemGraphicProps {
  emblemId: EmblemId;
  teamId?: string;
  teamTag?: string;
  sizeClass?: string;
}

export function EmblemGraphic({
  emblemId,
  teamId,
  teamTag = 'AP',
  sizeClass = 'w-12 h-12',
}: EmblemGraphicProps) {
  const [imgError, setImgError] = useState(false);

  const presetTeam = teamId
    ? PRESET_TOURNAMENT_TEAMS.find((t) => t.id === teamId)
    : undefined;
  const emblemPreset = EMBLEM_PRESETS.find((e) => e.id === emblemId);

  const logoUrl = presetTeam?.logoUrl || emblemPreset?.logoUrl || null;
  const altLabel = presetTeam
    ? `Логотип команды ${presetTeam.name}`
    : emblemPreset?.label || 'Логотип команды';

  if (logoUrl && !imgError) {
    return (
      <div
        className={`${sizeClass} rounded-lg overflow-hidden border border-[#745b36] bg-[#14100c] p-1 flex items-center justify-center shrink-0`}
      >
        <img
          src={logoUrl}
          alt={altLabel}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-lg border border-[#745b36] bg-[#211a12] flex items-center justify-center shrink-0 relative overflow-hidden`}
    >
      <div className="flex flex-col items-center justify-center text-[#f3ecdd]">
        <Shield className="w-5 h-5 text-[#d8ad48]" />
        <span className="font-mono text-[9px] font-semibold tracking-wider mt-0.5">
          {teamTag.slice(0, 3)}
        </span>
      </div>
    </div>
  );
}
