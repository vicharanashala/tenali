
import React from 'react';

const FractionShapeSVG = ({
  shape = 'pizza',
  denominator = 4,
  shaded = 1,
  onPieceClick,
  label = 'Fraction model',
  color = 'var(--frac-a)',
  interactive = true,
}) => {
  const total = Math.max(2, Math.min(denominator, 12));
  const filled = Math.max(0, Math.min(shaded, total));
  const pieces = Array.from({ length: total }, (_, index) => index);

  const handleKeyDown = (event, index) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPieceClick?.(index);
    }
  };

  if (shape === 'bar') {
    return (
      <div
        className="fraction-shape-bar"
        role="group"
        aria-label={label}
      >
        {pieces.map((index) => (
          <button
            key={index}
            type="button"
            className={`fraction-bar-piece ${
              index < filled ? 'is-shaded' : ''
            }`}
            style={{ '--piece-color': color }}
            onClick={() => interactive && onPieceClick?.(index)}
            disabled={!interactive}
            aria-label={`Part ${index + 1} of ${total}`}
            aria-pressed={index < filled}
          />
        ))}
      </div>
    );
  }

  const radius = 90;
  const center = 100;

  const makeSlice = (index) => {
    const startAngle = (index / total) * 2 * Math.PI - Math.PI / 2;
    const endAngle = ((index + 1) / total) * 2 * Math.PI - Math.PI / 2;

    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center + radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center + radius * Math.sin(endAngle);

    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

    return `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  return (
    <svg
      className={`fraction-shape-svg fraction-shape-${shape}`}
      viewBox="0 0 200 200"
      role="group"
      aria-label={label}
    >
      {pieces.map((index) => (
        <path
          key={index}
          d={makeSlice(index)}
          fill={index < filled ? color : 'var(--frac-unshaded)'}
          stroke="var(--frac-slice-line)"
          strokeWidth="2"
          tabIndex={interactive ? 0 : undefined}
          role={interactive ? 'button' : undefined}
          aria-label={`Part ${index + 1} of ${total}`}
          aria-pressed={index < filled}
          onClick={() => interactive && onPieceClick?.(index)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          style={{
            cursor: interactive ? 'pointer' : 'default',
            transition: 'fill 220ms ease, opacity 220ms ease',
            outline: 'none',
          }}
        />
      ))}

      <circle
        cx="100"
        cy="100"
        r="90"
        fill="none"
        stroke={shape === 'cake' ? 'var(--frac-frosting)' : 'var(--frac-crust)'}
        strokeWidth={shape === 'cake' ? 8 : 6}
        pointerEvents="none"
      />
    </svg>
  );
};

export default FractionShapeSVG;
