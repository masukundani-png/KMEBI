import React from 'react';
import type { NavSection } from '../types/bi';

interface GlyphProps {
  section: NavSection | 'brand';
  className?: string;
}

/**
 * Precision isometric & geometric vector glyphs giving each KME BI spatial plane
 * a distinct structural silhouette rather than generic outline icons.
 */
export const GeometryGlyph: React.FC<GlyphProps> = ({ section, className = 'h-4 w-4' }) => {
  switch (section) {
    case 'brand':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon
            points="12,2 21,7 21,17 12,22 3,17 3,7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <polygon
            points="12,2 21,7 12,12 3,7"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path
            d="M12 12V22M12 12L21 7M12 12L3 7"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="1.75" fill="currentColor" />
        </svg>
      );

    case 'overview':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <polygon
            points="10,2 18,6.5 10,11 2,6.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <polyline
            points="2,10 10,14.5 18,10"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polyline
            points="2,13.5 10,18 18,13.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'bookkeeping':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect
            x="2.5"
            y="4"
            width="15"
            height="12"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <line x1="2.5" y1="8.5" x2="17.5" y2="8.5" stroke="currentColor" strokeWidth="1.3" />
          <line x1="9" y1="8.5" x2="9" y2="16" stroke="currentColor" strokeWidth="1.3" />
          <rect x="11.5" y="11" width="3.5" height="2.5" fill="currentColor" fillOpacity="0.7" />
        </svg>
      );

    case 'crm':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <polygon
            points="3,15.5 8.5,10 12,13 17,6"
            fill="none"
          />
          <polyline
            points="2.5,15 7.5,10 11,12.5 17.5,5.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <polyline
            points="13.5,5.5 17.5,5.5 17.5,9.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
          <line x1="2.5" y1="17.5" x2="17.5" y2="17.5" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.45" />
        </svg>
      );

    case 'projects':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="3.5" width="9" height="3.2" stroke="currentColor" strokeWidth="1.35" fill="currentColor" fillOpacity="0.18" />
          <rect x="6.5" y="8.4" width="11" height="3.2" stroke="currentColor" strokeWidth="1.35" />
          <rect x="4" y="13.3" width="8.5" height="3.2" stroke="currentColor" strokeWidth="1.35" />
          <line x1="15.5" y1="2.5" x2="15.5" y2="17.5" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 2" strokeOpacity="0.6" />
        </svg>
      );

    case 'inventory':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <polygon
            points="10,2.2 17,6.2 17,13.8 10,17.8 3,13.8 3,6.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M10 10V17.8M10 10L17 6.2M10 10L3 6.2" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6.5 4.2L13.5 8.1" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
        </svg>
      );

    case 'hr':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <polygon
            points="7.5,3 11.5,5.3 11.5,9.7 7.5,12 3.5,9.7 3.5,5.3"
            stroke="currentColor"
            strokeWidth="1.35"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <polygon
            points="13.5,8 17,10 17,14 13.5,16 10,14 10,10"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <line x1="7.5" y1="12" x2="7.5" y2="16.5" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.6" />
        </svg>
      );

    case 'thresholds':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <line x1="2.5" y1="5.5" x2="17.5" y2="5.5" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
          <rect x="6" y="3.5" width="3.5" height="4" stroke="currentColor" strokeWidth="1.35" fill="currentColor" fillOpacity="0.22" />
          <line x1="2.5" y1="10" x2="17.5" y2="10" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
          <rect x="11.5" y="8" width="3.5" height="4" stroke="currentColor" strokeWidth="1.35" fill="currentColor" fillOpacity="0.22" />
          <line x1="2.5" y1="14.5" x2="17.5" y2="14.5" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
          <rect x="4.5" y="12.5" width="3.5" height="4" stroke="currentColor" strokeWidth="1.35" fill="currentColor" fillOpacity="0.22" />
        </svg>
      );
  }
};
