import { ImageResponse } from 'next/og';
import { getSettings } from '@/lib/settings';
import { OG_AVATAR } from '@/lib/og-avatar';

export const alt = 'Abhichal Gautam — Data Analytics & Business Intelligence';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const ACCENT_HEX: Record<string, string> = {
  teal: '#12D6A3',
  indigo: '#8B94FF',
  amber: '#F5B23D',
  rose: '#FF7498',
  lime: '#C4E342',
};

export default async function OpengraphImage() {
  const settings = await getSettings();
  const accent = ACCENT_HEX[settings.accent] ?? ACCENT_HEX.teal;

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#080A0E',
          padding: 72,
          fontFamily: 'sans-serif',
          color: '#ECEDEF',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ display: 'flex', width: 28, height: 2, background: accent, borderRadius: 2 }} />
          <div style={{ display: 'flex', fontSize: 22, letterSpacing: 6, color: '#929AA7' }}>
            DATA ANALYTICS · BUSINESS INTELLIGENCE
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={OG_AVATAR}
            alt=""
            width={132}
            height={132}
            style={{ borderRadius: 999, border: `4px solid ${accent}66`, objectFit: 'cover' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 96, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>
            Abhichal Gautam
          </div>
          <div style={{ display: 'flex', fontSize: 44, color: '#929AA7', marginTop: 14, letterSpacing: -1 }}>
            turns messy data into
          </div>
          <div style={{ display: 'flex', fontSize: 44, color: accent, marginTop: 4, fontStyle: 'italic' }}>
            decisions.
          </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: '#929AA7' }}>
          <span>Excel · Power Query · Power BI · DAX</span>
          <span>Agra, India</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
