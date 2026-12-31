import React, { useState, useMemo, useEffect, useRef } from 'react';
import './TryItAssessment.css';
import LearningContainer from './LearningContainer';

// Re-export character components and maps so existing importers keep working.
export { KawaiiStar, KawaiiApple, KawaiiBee } from './TryItCharacters';
export { CHARACTER_COMPONENTS, CHARACTER_PLURAL } from './tryItCharacterMaps';
import { KawaiiStar } from './TryItCharacters';
import { CHARACTER_COMPONENTS, CHARACTER_PLURAL } from './tryItCharacterMaps';

const CHARACTER_TYPES = ['star', 'apple', 'bee'];

// --- Helper Functions (module-level so they are not re-created on each render) ---

function getRandomCharacter() {
  return CHARACTER_TYPES[Math.floor(Math.random() * CHARACTER_TYPES.length)];
}

function generateGridItems(quantity) {
  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cells.push({ col: c, row: r });
    }
  }

  const shuffled = cells.sort(() => Math.random() - 0.5);
  const items = [];

  for (let i = 0; i < quantity; i++) {
    const cell = shuffled[i];
    const jitterX = Math.floor(Math.random() * 21) - 10; // -10 to 10 px
    const jitterY = Math.floor(Math.random() * 21) - 10; // -10 to 10 px

    items.push({
      col: cell.col,
      row: cell.row,
      jitterX,
      jitterY
    });
  }

  return items;
}

function generateOriginalQuestion(level) {
  let band = 'easy';
  let type = 'mc';
  let min = 2, max = 4;

  if (level === 1) {
    band = 'easy';
    type = 'mc';
    min = 2; max = 4;
  } else if (level === 2) {
    band = 'medium';
    type = 'mc';
    min = 5; max = 7;
  } else {
    band = 'hard';
    type = 'numeric';
    min = 7; max = 9;
  }

  const quantity = Math.floor(Math.random() * (max - min + 1)) + min;
  const characterType = getRandomCharacter();
  const items = generateGridItems(quantity);

  return {
    id: `orig_${level}_${Date.now()}`,
    level,
    type,
    band,
    quantity,
    characterType,
    items,
    isPractice: false
  };
}

function generatePracticeQuestion(level, previousPracticeCount) {
  let band = 'easy';
  let type = 'mc';
  let min = 2, max = 4;

  if (level === 1) {
    band = 'easy';
    type = 'mc';
    min = 2; max = 4;
  } else if (level === 2) {
    band = 'medium';
    type = 'mc';
    min = 5; max = 7;
  } else {
    band = 'hard';
    type = 'numeric';
    min = 7; max = 9;
  }

  let quantity = Math.floor(Math.random() * (max - min + 1)) + min;
  if (previousPracticeCount !== null && min < max) {
    while (quantity === previousPracticeCount) {
      quantity = Math.floor(Math.random() * (max - min + 1)) + min;
    }
  }

  const characterType = getRandomCharacter();
  const items = generateGridItems(quantity);

  return {
    id: `prac_${level}_${Date.now()}`,
    level,
    type,
    band,
    quantity,
    characterType,
    items,
    isPractice: true
  };
}

function generateOptions(target) {
  const start = Math.max(1, target - Math.floor(Math.random() * 2.9));
  const opts = [];
  for (let i = 0; i < 4; i++) {
    opts.push(start + i);
  }
  return opts;
}

// Module-level random pickers — not called during render, only inside event callbacks.
const CORRECT_ENCOURAGEMENTS = [
  "🌟 Great counting!",
  "Awesome!",
  "Nice work!",
  "Fantastic!",
  "Excellent counting!",
  "You're doing great!"
];

const INCORRECT_ENCOURAGEMENTS = [
  "Nice try! Let's count together.",
  "Good effort! Give it another go.",
  "You're learning with every try.",
  "That's okay. Let's work through it together.",
  "Keep going—you can do this.",
  "Almost there! Let's try again.",
  "You're getting better every time.",
  "Let's count carefully together.",
  "Don't worry, we'll figure it out.",
  "Great job sticking with it.",
  "Learning takes practice. Let's keep going.",
  "You're doing well. Try once more.",
  "Let's take another careful look.",
  "Every try helps you learn.",
  "Keep trying—you've got this."
];

function pickCorrectMsg() {
  return CORRECT_ENCOURAGEMENTS[Math.floor(Math.random() * CORRECT_ENCOURAGEMENTS.length)];
}

function pickIncorrectMsg(last) {
  let msg;
  do {
    msg = INCORRECT_ENCOURAGEMENTS[Math.floor(Math.random() * INCORRECT_ENCOURAGEMENTS.length)];
  } while (msg === last && INCORRECT_ENCOURAGEMENTS.length > 1);
  return msg;
}

// --- Main TryItAssessment Component ---

export default function TryItAssessment({ onFinished, initialCharacter }) {
  const [level, setLevel] = useState(1);
  const [originalQuestion, setOriginalQuestion] = useState(() => {
    const q = generateOriginalQuestion(1);
    if (initialCharacter) {
      q.characterType = initialCharacter;
    }
    return q;
  });
  const [currentQuestionState, setCurrentQuestionState] = useState(null);
  const [loopMode, setLoopMode] = useState('original'); // 'original' or 'practice'
  const [previousPracticeCount, setPreviousPracticeCount] = useState(null);

  const activeQuestion = currentQuestionState || originalQuestion;
  const currentQuestion = activeQuestion;

  // Multiple choice selections
  const [selectedOption, setSelectedOption] = useState(null);
  // Numeric Q3 input
  const [numericAnswer, setNumericAnswer] = useState('');

  // Feedback states
  const [isAnswered, setIsAnswered] = useState(false);
  const [answerStatus, setAnswerStatus] = useState(null); // 'correct' or 'incorrect'
  const [feedbackText, setFeedbackText] = useState('');

  // Active counting state
  const [markedIndices, setMarkedIndices] = useState({});

  // Guided Counting scaffold state
  const [scaffoldMode, setScaffoldMode] = useState('none'); // 'none' | 'guided' | 'assisted'
  const [scaffoldPhase, setScaffoldPhase] = useState('idle'); // 'idle' | 'animating' | 'revealed'
  const [consecutiveMistakes, setConsecutiveMistakes] = useState(0);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [animIndex, setAnimIndex] = useState(-1);
  const lastIncorrectMsgRef = useRef(null);

  const isInteractionLocked = scaffoldMode !== 'none' && scaffoldPhase === 'animating';

  const handleItemClick = (idx) => {
    if (isAnswered || isInteractionLocked) return;
    setMarkedIndices((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const canvasRef = useRef(null);
  const [canvasSize, setCanvasSize] = useState({ width: 420, height: 260 });

  useEffect(() => {
    if (!canvasRef.current) return;
    const updateSize = () => {
      if (canvasRef.current) {
        setCanvasSize({
          width: canvasRef.current.clientWidth || 420,
          height: canvasRef.current.clientHeight || 260
        });
      }
    };

    const observer = new ResizeObserver(() => updateSize());
    observer.observe(canvasRef.current);
    updateSize();

    return () => observer.disconnect();
  }, []);

  // Start counting animation when scaffold is active and question is fresh
  useEffect(() => {
    if (scaffoldMode !== 'none' && scaffoldPhase === 'idle' && !isAnswered) {
      const timer = setTimeout(() => {
        setScaffoldPhase('animating');
        setAnimIndex(0);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [scaffoldMode, scaffoldPhase, isAnswered]);

  // Sequence the counting animation: one item glows per tick
  useEffect(() => {
    if (scaffoldPhase !== 'animating' || animIndex < 0) return;
    if (animIndex < activeQuestion.quantity) {
      const timer = setTimeout(() => setAnimIndex(prev => prev + 1), 1500);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => setScaffoldPhase('revealed'), 500);
      return () => clearTimeout(timer);
    }
  }, [animIndex, scaffoldPhase, activeQuestion.quantity]);

  // Smaller pictures on a narrow (phone) box, so they do not sit on each other.
  const isNarrow = canvasSize.width < 260;
  const pictureSize = isNarrow ? 36 : 56;
  const margin = isNarrow ? 8 : 16;

  // Compute position coordinates dynamically inside the safe boundaries margin
  const scatterPositions = useMemo(() => {
    if (!activeQuestion || !activeQuestion.items) return [];

    const charWidth = pictureSize;
    const charHeight = pictureSize;

    const xMin = margin;
    const xMax = canvasSize.width - margin - charWidth;
    const yMin = margin;
    const yMax = canvasSize.height - margin - charHeight;

    return activeQuestion.items.map((item) => {
      const fractionX = item.col / 2;
      const fractionY = item.row / 2;

      const baseX = xMin + fractionX * (xMax - xMin);
      const baseY = yMin + fractionY * (yMax - yMin);

      let x = baseX + item.jitterX;
      let y = baseY + item.jitterY;

      x = Math.max(xMin, Math.min(xMax, x));
      y = Math.max(yMin, Math.min(yMax, y));

      return { x, y };
    });
  }, [activeQuestion, canvasSize, pictureSize, margin]);

  // In assisted mode every question, typed ones too, gets answer buttons so the
  // correct one can glow ("Tap the glowing answer!").
  const usesButtons = activeQuestion?.type === 'mc' || scaffoldMode === 'assisted';

  // Generate options for multiple choice questions
  const options = useMemo(() => {
    if (!activeQuestion) return [];
    return generateOptions(activeQuestion.quantity);
  }, [activeQuestion?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMCSelect = (val) => {
    if (isAnswered || isInteractionLocked) return;
    setSelectedOption(val);
  };

  const handleNumericChange = (e) => {
    if (isAnswered || isInteractionLocked) return;
    const val = e.target.value;
    if (val === '' || /^\d+$/.test(val)) {
      setNumericAnswer(val);
    }
  };

  const handleSubmit = () => {
    if (isAnswered || isInteractionLocked) return;

    let userAnswer = 0;
    if (usesButtons) {
      if (selectedOption === null) return;
      userAnswer = selectedOption;
    } else {
      if (numericAnswer === '') return;
      userAnswer = parseInt(numericAnswer, 10);
    }

    const isCorrect = userAnswer === activeQuestion.quantity;
    setIsAnswered(true);

    if (isCorrect) {
      setAnswerStatus('correct');
      setFeedbackText(pickCorrectMsg());

      // Transition automatically after 1.2 seconds
      setTimeout(() => {
        advanceQuestion(true);
      }, 1200);
    } else {
      setAnswerStatus('incorrect');
      const msg = pickIncorrectMsg(lastIncorrectMsgRef.current);
      lastIncorrectMsgRef.current = msg;
      setFeedbackText(msg);

      // Transition automatically after 3 seconds
      setTimeout(() => {
        advanceQuestion(false);
      }, 3000);
    }
  };

  const advanceQuestion = (isCorrect) => {
    setSelectedOption(null);
    setNumericAnswer('');
    setIsAnswered(false);
    setAnswerStatus(null);
    setFeedbackText('');
    setMarkedIndices({});
    setScaffoldPhase('idle');
    setAnimIndex(-1);

    // --- Scaffold state machine ---
    let newScaffoldMode = scaffoldMode;
    let newConsecutive = consecutiveMistakes;
    let newTotal = totalMistakes;

    if (scaffoldMode !== 'none') {
      if (isCorrect) {
        if (scaffoldMode === 'guided') {
          newScaffoldMode = 'none';
          newConsecutive = 0;
          newTotal = 0;
        } else {
          newScaffoldMode = 'guided';
          newConsecutive = 0;
        }
      } else {
        if (scaffoldMode === 'guided') {
          newScaffoldMode = 'assisted';
        }
        newConsecutive += 1;
        newTotal += 1;
      }
    } else {
      if (!isCorrect) {
        newConsecutive += 1;
        newTotal += 1;
        if (newConsecutive >= 3 || newTotal >= 3) {
          newScaffoldMode = 'guided';
        }
      } else {
        newConsecutive = 0;
      }
    }

    setScaffoldMode(newScaffoldMode);
    setConsecutiveMistakes(newConsecutive);
    setTotalMistakes(newTotal);
    // --- End scaffold state machine ---

    if (isCorrect) {
      if (loopMode === 'original') {
        if (level < 3) {
          const nextLevel = level + 1;
          const newOrig = generateOriginalQuestion(nextLevel);

          setLevel(nextLevel);
          setOriginalQuestion(newOrig);
          setCurrentQuestionState(newOrig);
          setLoopMode('original');
          setPreviousPracticeCount(null);
        } else {
          onFinished(activeQuestion?.characterType || 'apple');
        }
      } else {
        setLoopMode('original');
        setCurrentQuestionState(originalQuestion);
      }
    } else {
      const newPractice = generatePracticeQuestion(level, previousPracticeCount);

      setLoopMode('practice');
      setPreviousPracticeCount(newPractice.quantity);
      setCurrentQuestionState(newPractice);
    }
  };

  if (!currentQuestion) return null;

  const CharComponent = CHARACTER_COMPONENTS[currentQuestion.characterType] || KawaiiStar;
  const pluralName = CHARACTER_PLURAL[currentQuestion.characterType] || 'objects';

  return (
    <LearningContainer>
      <div className="tlf-assessment-wrapper">
        <div className="tlf-assessment-card">
          <h2 className="tlf-assessment-title">
            Count the {pluralName}.
          </h2>

          {/* Scaffold banner */}
          {scaffoldMode !== 'none' && !isAnswered && (
            <div className={`tlf-scaffold-banner ${scaffoldPhase}`}>
              {scaffoldPhase === 'animating'
                ? `Tenali is counting the ${pluralName}...`
                : scaffoldMode === 'assisted'
                  ? 'Tap the glowing answer!'
                  : `Now you count the ${pluralName}!`}
            </div>
          )}

          <p className="tlf-assessment-helper">
            {isAnswered
              ? '\u00A0'
              : scaffoldMode !== 'none' && scaffoldPhase !== 'idle'
                ? '\u00A0'
                : usesButtons
                  ? 'Choose the correct answer.'
                  : 'Type your answer.'}
          </p>

          {/* Natural scattered characters container */}
          <div className="tlf-scatter-canvas" ref={canvasRef}>
            {scatterPositions.map((pos, idx) => {
              const isMarked = !!markedIndices[idx];
              const isGlowing = scaffoldMode !== 'none' && scaffoldPhase === 'animating' && idx === animIndex;
              const hasCountLabel = scaffoldMode !== 'none' && animIndex >= 0 && idx <= animIndex;
              return (
                <div
                  key={idx}
                  className={`tlf-scatter-item${isMarked ? ' marked' : ''}${isGlowing ? ' counting-glow' : ''}`}
                  onClick={() => handleItemClick(idx)}
                  style={{
                    left: `${pos.x}px`,
                    top: `${pos.y}px`,
                    animationDelay: `${idx * 0.05}s`,
                    width: `${pictureSize}px`,
                    height: `${pictureSize}px`,
                    pointerEvents: isInteractionLocked ? 'none' : undefined
                  }}
                >
                  <CharComponent size={pictureSize} />
                  {isMarked && (
                    <div className="tlf-item-checkmark-badge">✓</div>
                  )}
                  {hasCountLabel && (
                    <div className="tlf-counting-label">{idx + 1}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Multiple choice rendering */}
          {usesButtons && (
            <div className={`tlf-options-row${isInteractionLocked ? ' scaffold-hidden' : ''}${scaffoldMode !== 'none' && scaffoldPhase === 'revealed' ? ' scaffold-revealed' : ''}`}>
              {options.map((opt) => {
                let statusClass = '';
                if (isAnswered) {
                  if (opt === currentQuestion.quantity) {
                    statusClass = 'correct';
                  } else if (opt === selectedOption && answerStatus === 'incorrect') {
                    statusClass = 'incorrect';
                  }
                } else if (selectedOption === opt) {
                  statusClass = 'selected';
                } else if (scaffoldMode === 'assisted' && scaffoldPhase === 'revealed' && opt === currentQuestion.quantity) {
                  statusClass = 'assisted-highlight';
                }

                return (
                  <button
                    key={opt}
                    className={`tlf-option-btn ${statusClass}`}
                    onClick={() => handleMCSelect(opt)}
                    disabled={isAnswered || isInteractionLocked}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {/* Free numeric input rendering */}
          {!usesButtons && (
            <div className={`tlf-input-container${isInteractionLocked ? ' scaffold-hidden' : ''}${scaffoldMode !== 'none' && scaffoldPhase === 'revealed' ? ' scaffold-revealed' : ''}`}>
              <input
                className={`tlf-numeric-input ${isAnswered && answerStatus === 'incorrect' ? 'incorrect' : ''}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={numericAnswer}
                onChange={handleNumericChange}
                disabled={isAnswered || isInteractionLocked}
                autoFocus
                placeholder="?"
              />
            </div>
          )}

          {/* Submit button */}
          <button
            className={`tlf-submit-btn${isInteractionLocked ? ' scaffold-hidden' : ''}${scaffoldMode !== 'none' && scaffoldPhase === 'revealed' ? ' scaffold-revealed' : ''}`}
            onClick={handleSubmit}
            disabled={
              isAnswered ||
              isInteractionLocked ||
              (usesButtons ? selectedOption === null : numericAnswer === '')
            }
          >
            Submit
          </button>

          {/* Feedback area */}
          <div className="tlf-feedback-area">
            {isAnswered && (
              <div className={`tlf-feedback-message ${answerStatus}`}>
                {feedbackText.split('\n').map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </LearningContainer>
  );
}
