
import React, { useState } from 'react';
import FractionShapeSVG from './FractionShapeSVG';

const FractionVisualizer = ({ onComplete }) => {
  const [shape, setShape] = useState('pizza');
  const [denominator, setDenominator] = useState(4);
  const [shaded, setShaded] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  const handlePieceClick = (index) => {
    setShaded(index + 1);

    if (!hasInteracted) {
      setHasInteracted(true);
      onComplete?.();
    }
  };

  const decimal = shaded / denominator;
  const percentage = decimal * 100;

  const shapeOptions = [
    { value: 'pizza', label: '🍕 Pizza' },
    { value: 'cake', label: '🎂 Cake' },
    { value: 'bar', label: '▰ Bar' },
  ];

  return (
    <div className="interactive-container" style={{ gap: 24 }}>
      <div className="instruction-badge">
        {hasInteracted
          ? 'Great! Explore different fractions.'
          : 'Choose a model and tap a part to explore fractions.'}
      </div>

      <section>
        <h3 style={{ textAlign: 'center', marginBottom: 12 }}>
          1. Choose your model
        </h3>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 10,
          flexWrap: 'wrap'
        }}>
          {shapeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setShape(option.value)}
              aria-pressed={shape === option.value}
              style={{
                padding: '10px 18px',
                borderRadius: 10,
                border: shape === option.value
                   ? '2px solid var(--frac-a)'
                  : '1px solid var(--clr-border)',
                background: shape === option.value
                  ? 'var(--frac-a)'
                 : 'var(--bg-card)',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                fontWeight: 600
               }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 style={{ textAlign: 'center', marginBottom: 12 }}>
          2. Choose the denominator
        </h3>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 10,
          flexWrap: 'wrap'
        }}>
          {[2, 3, 4, 6, 8].map((number) => (
            <button
              key={number}
              type="button"
              onClick={() => {
                setDenominator(number);
                setShaded(0);
              }}
              aria-pressed={denominator === number}
              style={{
                 minWidth: 44,
                 padding: '10px 14px',
                 borderRadius: 9,
                 border: denominator === number
                  ? '2px solid var(--frac-a)'
                  : '1px solid var(--clr-border)',
                background: denominator === number
                  ? 'var(--frac-a)'
                : 'var(--bg-card)',
                 color: 'var(--text-primary)',
                 cursor: 'pointer',
                 fontWeight: 700
              }}
            >
              {number}
            </button>
          ))}
        </div>
      </section>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: 28
      }}>
        <div style={{ width: 'min(100%, 300px)' }}>
          <FractionShapeSVG
            shape={shape}
            denominator={denominator}
            shaded={shaded}
            onPieceClick={handlePieceClick}
            label={`${shaded} out of ${denominator} parts shaded`}
          />
          <p style={{
            textAlign: 'center',
            color: 'var(--clr-text-soft)',
            fontSize: 13,
            marginTop: 12
          }}>
            Tap a part to select how many parts are shaded.
          </p>
        </div>

        <div style={{
          minWidth: 170,
          padding: 20,
          borderRadius: 16,
          border: '1px solid var(--clr-border)',
          background: 'var(--clr-card)',
          textAlign: 'center'
        }}>
          <h3 style={{ marginTop: 0 }}>Your fraction</h3>

          <div className="fraction-display">
            <div className="fraction-numerator">
              {shaded}
            </div>
            <div className="fraction-denominator">
              {denominator}
            </div>
          </div>

          <p style={{ color: 'var(--clr-text-soft)', marginBottom: 8 }}>
            {shaded} out of {denominator} parts
          </p>

          <p><strong>Decimal:</strong> {decimal.toFixed(3)}</p>
          <p><strong>Percentage:</strong> {percentage.toFixed(1)}%</p>

          <button
            type="button"
            onClick={() => setShaded(0)}
            style={{
              padding: '9px 16px',
              borderRadius: 9,
              border: '1px solid var(--clr-border)',
              background: 'var(--clr-surface)',
              color: 'var(--clr-text)',
              cursor: 'pointer'
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <div style={{
        padding: 14,
        borderRadius: 12,
        background: 'var(--clr-surface)',
        color: 'var(--clr-text)'
      }}>
        <strong>Remember:</strong> The denominator tells us the total
        number of equal parts. The numerator tells us how many parts
        are selected.
      </div>
    </div>
  );
};

export default FractionVisualizer;
