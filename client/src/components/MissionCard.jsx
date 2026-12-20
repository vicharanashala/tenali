import React, { useEffect, useState, useMemo, useRef } from 'react';
import './MissionCard.css';
import LearningContainer from './LearningContainer';

// Module-level helper: generates confetti particle data.
// Called from useEffect only (not during render), so Math.random() is fine here.
function buildConfettiParticles(count) {
  const colors = ['#F5C75D', '#FF9D42', '#5CB85C', '#5BC0DE', '#F06292'];
  return Array.from({ length: count }, (_, idx) => ({
    idx,
    color: colors[Math.floor(Math.random() * colors.length)],
    left: Math.random() * 100,
    delay: Math.random() * 1.5,
    duration: 2.0 + Math.random() * 1.0,
    size: 6 + Math.floor(Math.random() * 6),
    rot: Math.random() * 360,
  }));
}

/**
 * MissionCard Component
 * 
 * A reusable progress card for the Tenali Learning Framework (TLF).
 * Introduces today's adventure at the start of a lesson and reappears as a milestone.
 * Features an animation for newly completed checkboxes while keeping previously completed checks solid.
 *
 * @param {Object} props
 * @param {string} props.title - Title for the mission card
 * @param {Array<string>} props.items - List of mission items/activities
 * @param {Array<boolean>} props.completedStates - Completed states matching each item index
 * @param {Function} props.onContinue - Callback fired when pressing the CTA button
 * @param {string} props.buttonText - Text label for the CTA button
 */
export default function MissionCard({ 
  title, 
  items, 
  completedStates, 
  onContinue, 
  buttonText = "Start Mission" 
}) {
  const cacheKey = `tlf_mission_completed_${title.replace(/\s+/g, '_').toLowerCase()}`;

  // Read previously completed items on component mount (stable — never changes after init).
  const [previouslyCompleted] = useState(() => {
    if (completedStates.every(v => !v)) {
      sessionStorage.removeItem(cacheKey);
      return [];
    }
    try {
      const cached = sessionStorage.getItem(cacheKey);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  // Derive which indices are newly completed this render (no setState needed).
  const animateIndices = useMemo(() => {
    return completedStates.reduce((acc, isCompleted, idx) => {
      if (isCompleted && !previouslyCompleted.includes(idx)) acc.push(idx);
      return acc;
    }, []);
  }, [completedStates, previouslyCompleted]);

  // Persist newly completed indices to sessionStorage whenever animateIndices changes.
  useEffect(() => {
    if (animateIndices.length === 0) return;
    const updated = [...previouslyCompleted, ...animateIndices];
    sessionStorage.setItem(cacheKey, JSON.stringify(updated));
  }, [animateIndices, previouslyCompleted, cacheKey]);

  // Show confetti when Mission 3 ("Discover + and =", index 2) is newly completed.
  // Derived directly — no effect needed.
  const shouldShowConfetti = animateIndices.includes(2);
  const [confettiVisible, setConfettiVisible] = useState(false);
  const [confettiParticles, setConfettiParticles] = useState([]);
  const confettiShownRef = useRef(false);

  // Track confetti visibility and auto-dismiss after 5 s.
  useEffect(() => {
    if (!shouldShowConfetti) return;
    if (confettiShownRef.current) return; // only trigger once per mount
    confettiShownRef.current = true;
    // Use setTimeout so setState is in an async callback, not synchronous effect body.
    const showTimer = setTimeout(() => {
      setConfettiParticles(buildConfettiParticles(50));
      setConfettiVisible(true);
    }, 0);
    const hideTimer = setTimeout(() => setConfettiVisible(false), 5000);
    return () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  }, [shouldShowConfetti]);

  return (
    <LearningContainer>
      <div className="tlf-mission-card-wrapper">
        <div className="tlf-mission-card">
          <h2 className="tlf-mission-card-title">{title}</h2>
          
          <div className="tlf-mission-items-list">
            {items.map((item, idx) => {
              const isCompleted = completedStates[idx];
              const shouldAnimate = animateIndices.includes(idx);
              
              return (
                <div 
                  key={idx} 
                  className={`tlf-mission-item-row${isCompleted ? ' completed' : ''}`}
                >
                  <div className="tlf-mission-checkbox-outer">
                    {isCompleted && (
                      <svg className="tlf-checkmark-svg" viewBox="0 0 24 24">
                        <path 
                          className={`tlf-checkmark-path${shouldAnimate ? ' animate' : ''}`}
                          d="M4.5 12.75l6 6 9-13.5"
                        />
                      </svg>
                    )}
                  </div>
                  <span className="tlf-mission-item-text">{item}</span>
                </div>
              );
            })}
          </div>

          <button className="tlf-mission-btn-continue" onClick={onContinue}>
            {buttonText}
          </button>
        </div>
      </div>
      {confettiVisible && (
        <div className="tlf-confetti-container">
          {confettiParticles.map((p) => (
            <div
              key={p.idx}
              className="tlf-confetti-particle"
              style={{
                backgroundColor: p.color,
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: `${p.size * 1.2}px`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
                transform: `rotate(${p.rot}deg)`
              }}
            />
          ))}
        </div>
      )}
    </LearningContainer>
  );
}
