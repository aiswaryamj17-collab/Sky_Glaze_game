import React from 'react';
import { BakerCharacter } from '../game/types';

export function SkyGlazeLogo() {
  return (
    <div className="animate-float-bob relative select-none">
      <svg
        viewBox="0 0 360 164"
        className="h-auto w-[280px] drop-shadow-[0_10px_14px_rgba(74,44,42,0.18)] sm:w-[340px]"
        role="img"
        aria-label="Sky Glaze"
      >
        <defs>
          <linearGradient id="skyTextGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE98A" />
            <stop offset="52%" stopColor="#FFB84C" />
            <stop offset="100%" stopColor="#F58D2D" />
          </linearGradient>
          <linearGradient id="glazeTextGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFB2C6" />
            <stop offset="50%" stopColor="#FF7A9E" />
            <stop offset="100%" stopColor="#EA5580" />
          </linearGradient>
        </defs>

        {/* Decorative floating mini sparkles around logo */}
        <g fill="#FFFDF5" stroke="#4A2C2A" strokeWidth="2.4" strokeLinejoin="round">
          <path d="M44 34 L48 44 L58 48 L48 52 L44 62 L40 52 L30 48 L40 44 Z" fill="#FFE67A" />
          <path d="M318 110 L321 118 L329 121 L321 124 L318 132 L315 124 L307 121 L315 118 Z" fill="#FFFDF5" />
          <circle cx="52" cy="116" r="5" fill="#FF9BB4" />
        </g>

        {/* Line 1: SKY — triple-layer die-cut sticker lettering */}
        <g
          fontFamily="'Fredoka', 'Nunito', sans-serif"
          fontWeight="700"
          fontSize="66"
          textAnchor="middle"
          letterSpacing="2"
        >
          {/* Outer white sticker rim */}
          <text
            x="168"
            y="68"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="22"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            sky
          </text>
          {/* Warm cocoa drop shadow */}
          <text
            x="168"
            y="74"
            fill="#4A2C2A"
            stroke="#4A2C2A"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            sky
          </text>
          {/* Main fill + crisp brown stroke */}
          <text
            x="168"
            y="68"
            fill="url(#skyTextGrad)"
            stroke="#4A2C2A"
            strokeWidth="11"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            sky
          </text>
        </g>

        {/* Line 2: GLAZE — triple-layer die-cut sticker lettering */}
        <g
          fontFamily="'Fredoka', 'Nunito', sans-serif"
          fontWeight="700"
          fontSize="72"
          textAnchor="middle"
          letterSpacing="1.5"
        >
          {/* Outer white sticker rim */}
          <text
            x="180"
            y="134"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="22"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            glaze
          </text>
          {/* Warm cocoa 3D drop shadow */}
          <text
            x="180"
            y="140"
            fill="#4A2C2A"
            stroke="#4A2C2A"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            glaze
          </text>
          {/* Main strawberry glaze fill + stroke */}
          <text
            x="180"
            y="134"
            fill="url(#glazeTextGrad)"
            stroke="#4A2C2A"
            strokeWidth="11"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            glaze
          </text>
        </g>

        {/* Adorable tilted smiling glazed doughnut mascot perched on top right of logo */}
        <g transform="translate(274, 46) rotate(14)">
          {/* White sticker backing */}
          <circle cx="0" cy="0" r="34" fill="#FFFFFF" />
          {/* Golden dough ring */}
          <circle cx="0" cy="0" r="28" fill="#F2B165" stroke="#4A2C2A" strokeWidth="3.5" />
          {/* Scalloped pink strawberry frosting */}
          <path
            d="M -25 -2 C -24 -19 -12 -26 0 -26 C 14 -26 25 -17 25 -2 C 25 6 19 10 14 7 C 9 4 5 11 0 11 C -6 11 -10 5 -15 8 C -20 11 -25 5 -25 -2 Z"
            fill="#FF7FA3"
            stroke="#4A2C2A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Glossy highlight */}
          <path
            d="M -15 -14 C -10 -19 -2 -20 4 -18"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Doughnut hole */}
          <circle cx="0" cy="-2" r="8.5" fill="#FFFFFF" stroke="#4A2C2A" strokeWidth="3" />
          {/* Cute sprinkles */}
          <line x1="-17" y1="-5" x2="-12" y2="-8" stroke="#FFF275" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="13" y1="-13" x2="18" y2="-9" stroke="#7DE2FF" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="15" y1="2" x2="19" y2="-1" stroke="#FFFDF5" strokeWidth="3.2" strokeLinecap="round" />
          {/* Tiny smiling kawaii face on bottom dough */}
          <circle cx="-8" cy="14" r="2" fill="#4A2C2A" />
          <circle cx="8" cy="14" r="2" fill="#4A2C2A" />
          <ellipse cx="-12.5" cy="16.5" rx="3" ry="1.8" fill="#FF8DA8" opacity="0.65" />
          <ellipse cx="12.5" cy="16.5" rx="3" ry="1.8" fill="#FF8DA8" opacity="0.65" />
          <path
            d="M -3 15 Q 0 19 3 15"
            fill="none"
            stroke="#4A2C2A"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

export function MiniDonutIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="14.5" fill="#F2B165" stroke="#4A2C2A" strokeWidth="2.8" />
      <path
        d="M 5.5 17 C 6 8 11.5 4.5 18 4.5 C 24.5 4.5 30 8.5 30.5 17 C 30.5 21 27 23 24 21 C 21.5 19.5 20 22.5 18 22.5 C 15.5 22.5 14 19.5 11.5 21 C 8.5 23 5.5 20.5 5.5 17 Z"
        fill="#FF7FA3"
      />
      <path d="M 10 11 C 12.5 8.5 15.5 8 18.5 8.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="18" cy="18" r="4.6" fill="#5B3935" stroke="#4A2C2A" strokeWidth="2.4" />
      <circle cx="11" cy="16" r="1.4" fill="#FFF275" />
      <circle cx="25" cy="13" r="1.4" fill="#7DE2FF" />
      <circle cx="24" cy="19" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

export function MiniCrownIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M 6 26 L 4 12 L 12 17 L 18 8 L 24 17 L 32 12 L 30 26 Z"
        fill="#FFD447"
        stroke="#4A2C2A"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <rect x="6" y="25" width="24" height="5" rx="2.5" fill="#F5A623" stroke="#4A2C2A" strokeWidth="2.6" />
      <circle cx="18" cy="19.5" r="2.2" fill="#FF7A9E" />
    </svg>
  );
}

export function StarMedal({ filled, className = 'h-9 w-9' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M 20 4 L 24.8 13.8 L 35.6 15.4 L 27.8 23 L 29.6 33.8 L 20 28.7 L 10.4 33.8 L 12.2 23 L 4.4 15.4 L 15.2 13.8 Z"
        fill={filled ? '#FFD54F' : '#E7DAC6'}
        stroke="#4A2C2A"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M 16.5 14.5 L 19.5 9.5 L 21 13"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
      <path
        d="M 6 12.5 L 11.5 12.5 L 18 7.5 L 18 24.5 L 11.5 19.5 L 6 19.5 Z"
        fill={muted ? '#CBD5E1' : '#FFB84C'}
        stroke="#4A2C2A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {muted ? (
        <path
          d="M 22 12.5 L 28 18.5 M 28 12.5 L 22 18.5"
          stroke="#D94862"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path d="M 22 12.2 C 24 14 24 18 22 19.8" fill="none" stroke="#4A2C2A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 25.5 9.2 C 28.8 12.5 28.8 19.5 25.5 22.8" fill="none" stroke="#4A2C2A" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function PausePlayIcon({ paused }: { paused: boolean }) {
  if (paused) {
    return (
      <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
        <path
          d="M 10 7.5 L 25 16 L 10 24.5 Z"
          fill="#63C76A"
          stroke="#4A2C2A"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
      <rect x="8.5" y="7.5" width="5.5" height="17" rx="2.2" fill="#FF9EB5" stroke="#4A2C2A" strokeWidth="2.5" />
      <rect x="18" y="7.5" width="5.5" height="17" rx="2.2" fill="#FF9EB5" stroke="#4A2C2A" strokeWidth="2.5" />
    </svg>
  );
}

export function GuideIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
      <rect x="6.5" y="5.5" width="19" height="21" rx="4" fill="#FF9BB4" stroke="#4A2C2A" strokeWidth="2.5" />
      <rect x="10" y="9" width="12" height="14" rx="2" fill="#FFF9EE" />
      <path
        d="M 13.8 13.5 C 13.8 11.8 15 11 16.3 11 C 17.6 11 18.6 11.9 18.6 13 C 18.6 14.2 17.2 14.6 16.4 15.3 C 16 15.7 16 16.3 16 16.7"
        fill="none"
        stroke="#4A2C2A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="20" r="1.4" fill="#4A2C2A" />
    </svg>
  );
}

export function BakerPortrait({
  character,
  className = 'h-7 w-7',
}: {
  character: BakerCharacter;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {/* Mini chef toque */}
      <circle cx="18" cy="11" r="5" fill="#FFFFFF" stroke="#4A2C2A" strokeWidth="2.2" />
      <circle cx="24" cy="9" r="6" fill="#FFFFFF" stroke="#4A2C2A" strokeWidth="2.2" />
      <circle cx="30" cy="11" r="5" fill="#FFFFFF" stroke="#4A2C2A" strokeWidth="2.2" />
      <rect x="15" y="12" width="18" height="6" rx="2" fill="#FFFFFF" stroke="#4A2C2A" strokeWidth="2.2" />
      <rect x="16.5" y="15.2" width="15" height="2" fill="#FF7FA3" />

      {character === 'sunny' && (
        <>
          <circle cx="10" cy="30" r="6.5" fill="#F7C152" stroke="#4A2C2A" strokeWidth="2.4" />
          <circle cx="38" cy="30" r="6.5" fill="#F7C152" stroke="#4A2C2A" strokeWidth="2.4" />
        </>
      )}

      {character === 'mochi' && (
        <>
          <path d="M 12 24 L 15 14 L 21 20 Z" fill="#EFA35B" stroke="#4A2C2A" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M 36 24 L 33 14 L 27 20 Z" fill="#FFF6EA" stroke="#4A2C2A" strokeWidth="2.4" strokeLinejoin="round" />
        </>
      )}

      {/* Chibi face */}
      <ellipse
        cx="24"
        cy="30"
        rx="14"
        ry="12.5"
        fill={character === 'mochi' ? '#FFF6EA' : '#FFE0C4'}
        stroke="#4A2C2A"
        strokeWidth="2.6"
      />

      {character !== 'mochi' && (
        <path
          d="M 11 26 C 12 18 36 18 37 26 C 32 23 27 24 24 21 C 20 24 15 23 11 26 Z"
          fill={character === 'sunny' ? '#F7C152' : '#7A4C34'}
          stroke="#4A2C2A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {/* Cheeks */}
      <ellipse cx="16.5" cy="33" rx="3" ry="1.8" fill="#FF8DA8" opacity="0.6" />
      <ellipse cx="31.5" cy="33" rx="3" ry="1.8" fill="#FF8DA8" opacity="0.6" />

      {/* Eyes */}
      <circle cx="19" cy="29.5" r="2.2" fill="#4A2C2A" />
      <circle cx="29" cy="29.5" r="2.2" fill="#4A2C2A" />
      <circle cx="18.3" cy="28.7" r="0.8" fill="#FFFFFF" />
      <circle cx="28.3" cy="28.7" r="0.8" fill="#FFFFFF" />

      {/* Smile */}
      {character === 'mochi' ? (
        <path d="M 21 33.5 Q 22.5 35.5 24 33.5 Q 25.5 35.5 27 33.5" fill="none" stroke="#4A2C2A" strokeWidth="1.9" strokeLinecap="round" />
      ) : (
        <path d="M 21 33.5 Q 24 36.5 27 33.5" fill="none" stroke="#4A2C2A" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}
