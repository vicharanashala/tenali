
import React, { useState, useEffect } from 'react';
import FractionShapeSVG from './FractionShapeSVG';

const ImproperFractionBuilder = ({ onComplete }) => {
  const [firstPizza, setFirstPizza] = useState(0);
  const [secondPizza, setSecondPizza] = useState(0);
  const [completed, setCompleted] = useState(false);

  const isCorrect = firstPizza === 4 && secondPizza === 1;

  useEffect(() => {
    if (isCorrect && !completed) {
      setCompleted(true);
      onComplete?.();
    }
  }, [isCorrect, completed, onComplete]);

  const reset = () => {
    setFirstPizza(0);
    setSecondPizza(0);
    setCompleted(false);
  };

  return (
    <section style={{
      marginTop: 28,
      padding: 20,
      border: '1px solid var(--border-subtle)',
      borderRadius: 16,
      background: 'var(--bg-card-elevated)',
      color: 'var(--text-primary)'
    }}>
      <h3 style={{ textAlign: 'center' }}>
        Build an Improper Fraction: 5/4
      </h3>

      <p style={{ textAlign: 'center' }}>
        Each pizza has 4 equal pieces. Shade all 4 pieces
        of the first pizza and 1 piece of the second pizza.
      </p>

      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 24,
        flexWrap: 'wrap'
      }}>
        <div style={{ width: 'min(100%, 220px)', textAlign: 'center' }}>
          <strong>Pizza 1</strong>
          <FractionShapeSVG
            shape="pizza"
            denominator={4}
            shaded={firstPizza}
            onPieceClick={(index) => {
              if (!completed) setFirstPizza(index + 1);
            }}
            label={`${firstPizza} of 4 pieces shaded in first pizza`}
          />
          <p>{firstPizza}/4</p>
        </div>

        <div style={{ width: 'min(100%, 220px)', textAlign: 'center' }}>
          <strong>Pizza 2</strong>
          <FractionShapeSVG
            shape="pizza"
            denominator={4}
            shaded={secondPizza}
            onPieceClick={(index) => {
              if (!completed) setSecondPizza(index + 1);
            }}
            label={`${secondPizza} of 4 pieces shaded in second pizza`}
          />
          <p>{secondPizza}/4</p>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 12 }}>
        <strong>Your fraction: {firstPizza + secondPizza}/4</strong>

        {completed && (
          <p style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
            Excellent! You built 5/4 using two pizzas!
          </p>
        )}

        {!completed && (
          <p>Keep shading until you have exactly 5 pieces.</p>
        )}

        <button type="button" onClick={reset} style={{
          padding: '9px 18px',
          borderRadius: 9,
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-card)',
          color: 'var(--text-primary)',
          cursor: 'pointer'
        }}>
          Reset
        </button>
      </div>
    </section>
  );
};

export default ImproperFractionBuilder;
