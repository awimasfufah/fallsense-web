import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  variant?: 'circle' | 'icon-only';
}

export const FallSenseLogo: React.FC<LogoProps> = ({
  size = 'md',
  className = '',
}) => {
  const sizeMap = {
    sm: 'w-9 h-9 sm:w-10 sm:h-10',
    md: 'w-14 h-14',
    lg: 'w-28 h-28 sm:w-32 sm:h-32',
    xl: 'w-40 h-40 sm:w-48 sm:h-48',
  };

  const containerSize = sizeMap[size] || sizeMap.md;

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${containerSize} ${className}`}
      title="FallSense Logo"
    >
      <svg
        viewBox="0 0 300 300"
        className="w-full h-full drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Vibrant Blue Circular Badge */}
        <circle cx="150" cy="150" r="148" fill="#4866f7" />

        {/* Secondary Outline Heart (Intertwined & tilted to top-right) */}
        <path
          d="M 112 80 C 122 52 148 42 178 42 C 205 42 228 56 235 78 C 244 72 254 73 260 82 C 267 93 261 112 248 132 C 228 162 186 202 153 224"
          stroke="#ffffff"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Main Solid White Heart */}
        <path
          d="M 135 232 C 135 232 55 174 55 124 C 55 94 78 74 108 74 C 122 74 130 80 135 87 C 140 80 148 74 162 74 C 192 74 215 94 215 124 C 215 174 135 232 135 232 Z"
          fill="#ffffff"
        />

        {/* Medical Stethoscope inside Heart (Blue #4866f7) */}
        {/* Left Earpiece Tip */}
        <circle cx="144" cy="116" r="3.5" fill="#4866f7" />
        {/* Right Earpiece Tip */}
        <circle cx="158" cy="116" r="3.5" fill="#4866f7" />
        {/* Binaural Headset Arch Tubes */}
        <path
          d="M 144 116 C 137 122 132 133 133 144 C 134 153 142 159 151 160 C 160 159 168 153 169 144 C 170 133 165 122 158 116"
          stroke="#4866f7"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Stem & Flexible Tube Loop to Chest Piece */}
        <path
          d="M 151 160 V 171 C 151 182 141 188 131 187 C 120 186 111 178 112 168 C 113 159 122 154 128 158 C 133 162 131 170 124 174 C 118 177 109 175 105 168"
          stroke="#4866f7"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Stethoscope Chest Piece / Diaphragm */}
        <circle cx="103" cy="166" r="7.5" stroke="#4866f7" strokeWidth="4.5" fill="#ffffff" />

        {/* "FallSense" Brand Text inside the circular logo */}
        <text
          x="150"
          y="263"
          textAnchor="middle"
          fill="#ffffff"
          fontFamily="system-ui, -apple-system, 'Plus Jakarta Sans', 'Segoe UI', Roboto, sans-serif"
          fontSize="28.5"
          fontWeight="800"
          letterSpacing="-0.3px"
        >
          FallSense
        </text>
      </svg>
    </div>
  );
};
