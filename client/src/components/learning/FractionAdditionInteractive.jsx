
import React, { useState, useEffect } from 'react';

const additionQuestions = [
  { first: 1, second: 2, denominator: 5 },
  { first: 2, second: 3, denominator: 6 },
  { first: 1, second: 2, denominator: 4 },
  { first: 3, second: 2, denominator: 4 }
];
const FractionAdditionInteractive = ({ onComplete }) => {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [procedureStep, setProcedureStep] = useState(0);
  const [firstShaded, setFirstShaded] = useState([]);
const [secondShaded, setSecondShaded] = useState([]);
  const question = additionQuestions[questionIndex];
  const total = question.first + question.second;
  const togglePiece = (index, fraction) => {
  if (answered) return;

  if (fraction === 'first') {
    setFirstShaded(prev =>
      prev.includes(index)
        ? prev.filter(piece => piece !== index)
        : [...prev, index]
    );
  } else {
    setSecondShaded(prev =>
      prev.includes(index)
        ? prev.filter(piece => piece !== index)
        : [...prev, index]
    );
  }
};
  const [feedback, setFeedback] = useState('');
const handleAnswer = (answer) => {
  if (answered) return;

  if (
    firstShaded.length !== question.first ||
    secondShaded.length !== question.second
  ) {
    setFeedback('shade');
    return;
  }

  if (answer === total) {
    setFeedback('correct');
    setAnswered(true);
  } else {
    setFeedback('wrong');
  }
};

  useEffect(() => {
    if (!answered) return;

    const timer = setTimeout(() => {
      if (questionIndex === additionQuestions.length - 1) {
        setCompleted(true);
        if (onComplete) onComplete();
      } else {
  setQuestionIndex(prev => prev + 1);
  setAnswered(false);
  setFeedback('');
  setFirstShaded([]);
  setSecondShaded([]);
}    }, 1600);

    return () => clearTimeout(timer);
  }, [answered, questionIndex, onComplete]);

 if (completed) {
  const procedure = [
    {
      title: 'Step 1: Write the fractions',
      equation: '3/4 + 2/4'
    },
    {
      title: 'Step 2: Check the denominators',
      equation: '4 = 4'
    },
    {
      title: 'Step 3: Add the numerators',
      equation: '3 + 2 = 5'
    },
    {
      title: 'Step 4: Keep the denominator the same',
      equation: '5/4'
    },
    {
      title: 'Final Answer',
      equation: '3/4 + 2/4 = 5/4 = 1 1/4'
    }
  ];

  return (
    <div className="challenge-container success-pulse">
      <div className="challenge-header">
        🎉 Amazing! You learned to add like fractions!
      </div>

      <h3>Let's learn the addition procedure!</h3>

      {procedure.slice(0, procedureStep).map((step, index) => (
        <div key={index} style={{ textAlign: 'center', margin: 12 }}>
          <p><strong>{step.title}</strong></p>
          <h3>{step.equation}</h3>
        </div>
      ))}

      {procedureStep < procedure.length ? (
        <button
          type="button"
          onClick={() => setProcedureStep(prev => prev + 1)}
        >
          Show Next Step
        </button>
      ) : (
        <p style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
          Excellent! You know how to add like fractions!
        </p>
      )}
    </div>
  );
}
  const renderFraction = (numerator, denominator) => (
    <div
      className="fraction-display"
      style={{ fontSize: '2rem', display: 'inline-flex' }}
    >
      <div className="fraction-numerator">{numerator}</div>
      <div className="fraction-denominator">{denominator}</div>
    </div>
  );

  return (
    <div className="challenge-container" style={{ gap: 20 }}>
      <div className="challenge-header">
        Let's add like fractions!
      </div>

      <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
        Like fractions have the same denominator.
        Combine the shaded parts to find the answer.
      </p>

      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 16,
        flexWrap: 'wrap'
      }}>
        {renderFraction(question.first, question.denominator)}
        <strong>+</strong>
        {renderFraction(question.second, question.denominator)}
        <strong>=</strong>
        {answered
        ? renderFraction(total, question.denominator)
        : <strong style={{ fontSize: '2rem' }}>?</strong>
}
      </div>
      {/* First fraction */}
<div>
  <p style={{ textAlign: 'center', color: 'var(--text-primary)' }}>
    First fraction: {question.first}/{question.denominator}
    {' '}({firstShaded.length}/{question.denominator} shaded)
  </p>

  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
    {[...Array(question.denominator)].map((_, index) => (
      <button
        key={index}
        type="button"
        onClick={() => togglePiece(index, 'first')}
        disabled={answered}
        aria-label={`First fraction piece ${index + 1}`}
        style={{
          width: 40,
          height: 40,
          padding: 0,
          borderRadius: 6,
          border: '2px solid var(--border-subtle)',
          background: firstShaded.includes(index)
            ? '#3182CE'
            : 'var(--bg-card)'
        }}
      />
    ))}
  </div>
</div>
      <div style={{ textAlign: 'center', fontWeight: 700 }}>+</div>

     {/* Second fraction */}
<div>
  <p style={{ textAlign: 'center', color: 'var(--text-primary)' }}>
    Second fraction: {question.second}/{question.denominator}
    {' '}({secondShaded.length}/{question.denominator} shaded)
  </p>

  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
    {[...Array(question.denominator)].map((_, index) => (
      <button
        key={index}
        type="button"
        onClick={() => togglePiece(index, 'second')}
        disabled={answered}
        aria-label={`Second fraction piece ${index + 1}`}
        style={{
          width: 40,
          height: 40,
          padding: 0,
          borderRadius: 6,
          border: '2px solid var(--border-subtle)',
          background: secondShaded.includes(index)
            ? '#ED8936'
            : 'var(--bg-card)'
        }}
      />
    ))}
  </div>
</div>

      <div style={{ textAlign: 'center', fontWeight: 700 }}>=</div>

     {/* Combined fraction */}
<div>
  <p style={{ textAlign: 'center', color: 'var(--text-primary)' }}>
    Combined fraction: {answered ? `${total}/${question.denominator}` : '?'}
  </p>

  <div style={{
    display: 'flex',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
    maxWidth: 190,
    margin: '0 auto'
  }}>
    {[...Array(total)].map((_, index) => (
      <div
        key={index}
        style={{
          width: 40,
          height: 40,
          borderRadius: 6,
          border: '2px solid var(--border-subtle)',
          background: answered
            ? '#48BB78'
            : 'var(--bg-card)'
        }}
      />
    ))}
  </div>
</div>
          <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 12,
        flexWrap: 'wrap'
      }}>
        {[...new Set([
          Math.max(1, total - 2),
          Math.max(1, total - 1),
          total,
          total + 1,
          total + 2
        ])].map(answer => (
          <button
            key={answer}
            type="button"
            onClick={() => handleAnswer(answer)}
            disabled={answered}
            style={{
              padding: '12px 20px',
              borderRadius: 10,
              border: '2px solid var(--border-subtle)',
              background: answered && answer === total
                ? '#48BB78'
                : 'var(--bg-card)',
              color: 'var(--text-primary)',
              fontWeight: 700,
              cursor: answered ? 'default' : 'pointer'
            }}
          >
            {answer}/{question.denominator}
          </button>
        ))}
      </div>
  {feedback === 'shade' && (
  <div style={{
    textAlign: 'center',
    color: '#E53E3E',
    fontWeight: 700
  }}>
    First shade {question.first} pieces in blue and {question.second} pieces in orange.
  </div>
)}

{feedback === 'correct' && (
  <div style={{
    textAlign: 'center',
    color: 'var(--accent-success)',
    fontWeight: 700
  }}>
    Correct! {question.first} + {question.second} = {total}.
    The denominator stays {question.denominator}.
  </div>
)}

{feedback === 'wrong' && (
  <div style={{
    textAlign: 'center',
    color: '#E53E3E',
    fontWeight: 700
  }}>
    Not quite! Try again.
  </div>
)} </div>
  );
};

export default FractionAdditionInteractive;
