'use client';

import React from 'react';
import { CompTraitInfo } from '@/types/tft';
import { TraitBadge } from '@/components/ui/TraitBadge';

export interface TraitBadgeHexProps {
  trait: CompTraitInfo;
  activeCount?: number;
  compact?: boolean;
  className?: string;
}

/**
 * Compatibility wrapper preserving `TraitBadgeHexProps` while rendering the
 * unified single-border `<TraitBadge />` (28px compact, 30px expanded).
 */
export const TraitBadgeHex: React.FC<TraitBadgeHexProps> = ({
  trait,
  activeCount,
  compact = false,
  className,
}) => {
  return (
    <TraitBadge
      trait={trait}
      activeCount={activeCount}
      size={compact ? 'compact' : 'md'}
      className={className}
    />
  );
};

export default TraitBadgeHex;
