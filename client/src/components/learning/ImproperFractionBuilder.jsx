
import React, { useState, useEffect } from 'react';
import FractionShapeSVG from './FractionShapeSVG';

const ImproperFractionBuilder = ({ onComplete }) => {
  const [firstPizza, setFirstPizza] = useState(0);
  const [secondPizza, setSecondPizza] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [wholeAnswer, setWholeAnswer] = useState(null);
  const [remainingAnswer, setRemainingAnswer] = useState(null);
  const [conversionComplete, setConversionComplete] = useState(false);
  const [wholeFeedback, setWholeFeedback] = useState('');
  const [remainingFeedback, setRemainingFeedback] = useState('');

  const isCorrect = firstPizza === 4 && secondPizza === 1;
  useEffect(() => {
  if (isCorrect && !completed) {
    setCompleted(true);
  }
}, [isCorrect, completed]);

useEffect(() => {
  if (conversionComplete) {
    onComplete?.();
  }
}, [conversionComplete, onComplete]);
  const handleWholeAnswer = (value) => {
  setWholeAnswer(value);

  if (value === 1) {
    setWholeFeedback('correct');
    if (remainingAnswer === 1) {
      setConversionComplete(true);
    }
  } else {
    setWholeFeedback('wrong');
  }
};

const handleRemainingAnswer = (value) => {
  setRemainingAnswer(value);

  if (value === 1) {
    setRemainingFeedback('correct');
    if (wholeAnswer === 1) {
      setConversionComplete(true);
    }
  } else {
    setRemainingFeedback('wrong');
  }
};
    const reset = () => {
  setFirstPizza(0);
  setSecondPizza(0);
  setCompleted(false);
  setWholeAnswer(null);
  setRemainingAnswer(null);
  setConversionComplete(false);
  setWholeFeedback('');
setRemainingFeedback('');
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
     
    <p><strong>1. How many complete pizzas do you have?</strong></p>

   
{completed && (
  <div style={{ marginTop: 20 }}>
    <h3>Convert 5/4 into a Mixed Number</h3>

    <p>
      Look at the same two pizzas. One pizza is complete,
      and one quarter remains.
    </p>

    {[0, 1, 2].map((value) => (
      <button
        key={value}
        type="button"
        onClick={() => handleWholeAnswer(value)}
        disabled={conversionComplete}
        style={{
          margin: 5,
          padding: '8px 16px',
          background: wholeAnswer === value
  ? (value === 1 ? '#16a34a' : '#dc2626')
  : 'var(--clr-accent)',          outline: wholeAnswer === value ? '2px solid white' : 'none'
        }}
      >
        {value}
      </button>
    ))}
{wholeFeedback === 'correct' && (
  <p style={{ color: '#16a34a', fontWeight: 700 }}>
    Correct! You have 1 complete pizza.
  </p>
)}

{wholeFeedback === 'wrong' && (
  <p style={{ color: '#dc2626', fontWeight: 700 }}>
    Try again! You have 1 complete pizza.
  </p>
)}

    <p>
  <strong>
    2. Look at the shaded part of Pizza 2.
    How many of its 4 pieces are shaded?
  </strong>
</p>

    {[0, 1, 2, 3, 4].map((value) => (
      <button
        key={value}
        type="button"
        onClick={() => handleRemainingAnswer(value)}
        disabled={conversionComplete}
        style={{
          margin: 5,
          padding: '8px 16px',
         background: remainingAnswer === value
  ? (value === 1 ? '#16a34a' : '#dc2626')
  : 'var(--clr-accent)',          outline: remainingAnswer === value ? '2px solid white' : 'none'
        }}
      >
        {value}/4
      </button>
    ))}
{remainingFeedback === 'correct' && (
  <p style={{ color: '#16a34a', fontWeight: 700 }}>
    Correct! 1 out of 4 pieces is shaded.
  </p>
)}

{remainingFeedback === 'wrong' && (
  <p style={{ color: '#dc2626', fontWeight: 700 }}>
    Try again! Look at the shaded part of Pizza 2.
  </p>
)}

    <p>
      Your selected answers: {wholeAnswer === null ? '?' : wholeAnswer}
      {' '}and{' '}
      {remainingAnswer === null ? '?' : `${remainingAnswer}/4`}
    </p>

    {conversionComplete && (
      <div style={{
        marginTop: 16,
        color: 'var(--accent-success)',
        fontWeight: 700
      }}>
        Excellent! You converted the improper fraction!
        <h2>
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
    <span>5/4</span>
    <span>=</span>
    <span style={{ color: 'blue' }}>1</span>
    <span className="fraction-display">
      <span className="fraction-numerator">1</span>
      <span className="fraction-denominator">4</span>
    </span>
  </span>
</h2>      </div>
    )}
  </div>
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
