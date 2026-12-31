import React from 'react';

// --- Cute SVG Characters ---

export function KawaiiStar({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" style={{ display: 'block' }}>
      {/* Star outline and fill */}
      <path
        d="M 25,2 L 31.5,15.5 L 46.5,17.5 L 35.5,28 L 38.5,43 L 25,36 L 11.5,43 L 14.5,28 L 3.5,17.5 L 18.5,15.5 Z"
        fill="#fff8cf"
        stroke="#4a2c11"
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Rosy Cheeks */}
      <circle cx="15" cy="26" r="3.5" fill="#f9abb2" opacity="0.8" />
      <circle cx="35" cy="26" r="3.5" fill="#f9abb2" opacity="0.8" />
      {/* Cute eyes */}
      <ellipse cx="19" cy="23" rx="2" ry="3" fill="#4a2c11" />
      <ellipse cx="31" cy="23" rx="2" ry="3" fill="#4a2c11" />
      {/* Cute smiling mouth */}
      <path
        d="M 23,25 Q 25,27.5 27,25"
        stroke="#4a2c11"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* White shine highlight */}
      <path
        d="M 25,6 A 2,2 0 0,0 23.5,8"
        stroke="#ffffff"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function KawaiiApple({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" style={{ display: 'block' }}>
      {/* Stem */}
      <path
        d="M 25,12 Q 27,4 32,3"
        stroke="#5a3d28"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* Leaf */}
      <path
        d="M 26,10 Q 33,5 36,12 Q 29,14 26,10 Z"
        fill="#7ebd56"
        stroke="#4a2c11"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Apple body */}
      <path
        d="M 25,13 C 18,13 10,16 10,26 C 10,36 18,44 25,43 C 32,44 40,36 40,26 C 40,16 32,13 25,13 Z"
        fill="#ff6b6b"
        stroke="#4a2c11"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Rosy Cheeks */}
      <circle cx="16" cy="29" r="3" fill="#ff9b9b" />
      <circle cx="34" cy="29" r="3" fill="#ff9b9b" />
      {/* Happy closed eyes ^ ^ */}
      <path
        d="M 17,24 Q 20,21 22,24"
        stroke="#4a2c11"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 28,24 Q 30,21 33,24"
        stroke="#4a2c11"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* Cute smiling mouth */}
      <path
        d="M 23,28 Q 25,31 27,28"
        stroke="#4a2c11"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* White shine highlight */}
      <ellipse cx="16" cy="18" rx="3" ry="1.5" transform="rotate(-30 16 18)" fill="#ffffff" />
    </svg>
  );
}

export function KawaiiBee({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" style={{ display: 'block' }}>
      <defs>
        {/* Clip path to restrict stripes to the rounded ellipse body contour */}
        <clipPath id="tlf-bee-body-clip">
          <ellipse cx="25" cy="30" rx="16" ry="13.2" />
        </clipPath>
      </defs>

      {/* Rear Wing (behind front wing) */}
      <path
        d="M 21,18 C 12,13 12,2 20,5 C 26,7 24,18 21,18 Z"
        fill="#ffffff"
        stroke="#1c1917"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Front Wing (in front of rear wing) */}
      <path
        d="M 25,18 C 19,7 28,1 36,9 C 42,15 36,25 25,18 Z"
        fill="#ffffff"
        stroke="#1c1917"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Black Stinger (rear-right) */}
      <path
        d="M 39,27 L 46,30 L 39,33 Z"
        fill="#1c1917"
        stroke="#1c1917"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Clipped Group for Yellow/Black body stripes */}
      <g clipPath="url(#tlf-bee-body-clip)">
        {/* Base yellow color */}
        <rect x="5" y="10" width="40" height="40" fill="#f0c243" />
        {/* Stripe 1 (middle-left) */}
        <path d="M 16,10 C 20,25 20,35 16,50 L 22,50 C 26,35 26,25 22,10 Z" fill="#1c1917" />
        {/* Stripe 2 (middle-right) */}
        <path d="M 26,10 C 30,25 30,35 26,50 L 32,50 C 36,35 36,25 32,10 Z" fill="#1c1917" />
        {/* Rear black end */}
        <path d="M 35,10 C 39,25 39,35 35,50 L 45,50 L 45,10 Z" fill="#1c1917" />
      </g>

      {/* Body contour outline */}
      <ellipse
        cx="25"
        cy="30"
        rx="16"
        ry="13.2"
        fill="none"
        stroke="#1c1917"
        strokeWidth="3.2"
      />

      {/* Antennae */}
      <path
        d="M 14,22 Q 10,21 9,23"
        stroke="#1c1917"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="8" cy="23.5" r="2.2" fill="#1c1917" />

      <path
        d="M 16,20 Q 14,14 11,15"
        stroke="#1c1917"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="10" cy="15.5" r="2.2" fill="#1c1917" />

      {/* Side-facing single Eye */}
      <ellipse cx="14" cy="30" rx="1.5" ry="2.2" fill="#1c1917" />

      {/* Side-facing small smiling mouth on the contour edge of the face */}
      <path
        d="M 9.5,31.5 Q 11,33.5 10,35"
        stroke="#1c1917"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Map char names to Components — imported from tryItCharacterMaps.js
