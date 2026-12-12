import React from 'react';
import { ADN, BOTANICAL_ILL, type BotanicalKey } from '../data/constants';

export const SvgHtml: React.FC<{ html: string; className?: string }> = ({ html, className }) => (
  <span className={className} dangerouslySetInnerHTML={{ __html: html }} aria-hidden="true" />
);

export const CardOrnaments: React.FC<{
  botanical?: BotanicalKey;
  side?: 'l' | 'r';
  ornament?: keyof typeof ADN;
  color?: string;
}> = ({ botanical, side = 'l', ornament, color }) => (
  <>
    {botanical && (
      <div
        className={`bot ${side}`}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: BOTANICAL_ILL[botanical]() }}
      />
    )}
    {ornament && (
      <span
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: ADN[ornament](color) }}
      />
    )}
  </>
);
