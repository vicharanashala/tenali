import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { useWhisperVoice, PushToTalkButton } from './index.js';
import './CarrotMarketApp.css';
import './PushToTalkButton.css';

const NUMBER_WORDS = {
  1: 'One',
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
  10: 'Ten'
};

const TOTAL_SHELF_CARROTS = 10;

// Web Audio sound synthesizer for realistic, delightful feedback
function playSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;

    if (type === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.12);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (type === 'bundle') {
      // Shimmer ribbon / goal reached sound
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.3, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.07 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.26);
      });
    } else if (type === 'crunch') {
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190 + i * 40, now + i * 0.08);
        osc.frequency.exponentialRampToValueAtTime(90, now + i * 0.08 + 0.07);
        gain.gain.setValueAtTime(0.3, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.08 + 0.07);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.08);
      }
    } else if (type === 'coin') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.08);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (type === 'cheer') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.25, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.09 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.3);
      });
    } else if (type === 'wobble') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.22);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  } catch (e) {
    // AudioContext blocked or not supported
  }
}

function speakWord(text) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.2;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      // Speech synthesis fallback
    }
  }
}

/**
 * Shopkeeper Rabbit & Shopping Cart Component
 * Cute rabbit in green apron pushing the shopping cart.
 */
function ShopkeeperRabbitWithCart({ cartCount, targetNumber, isDelivering, onRemoveFromCart }) {
  const isTargetMet = cartCount === targetNumber;

  return (
    <div className={`shopkeeper-cart-rig ${isDelivering ? 'is-delivering-roll' : ''}`}>
      {/* Shopkeeper Rabbit Character */}
      <div className="rabbit-figure-container">
        <svg
          viewBox="0 0 160 210"
          style={{ width: '135px', height: '180px', maxWidth: '100%', display: 'block' }}
          className="shopkeeper-rabbit-svg"
          aria-label="Shopkeeper Rabbit"
        >
          {/* Bunny Ears */}
          <path
            d="M 52 75 C 44 32, 38 12, 50 5 C 64 12, 66 32, 64 75"
            fill="#ffffff"
            stroke="#1e293b"
            strokeWidth="4"
          />
          <path
            d="M 52 70 C 47 36, 44 20, 50 14 C 58 20, 60 36, 58 70"
            fill="#f472b6"
            opacity="0.75"
          />

          <path
            d="M 96 75 C 92 32, 94 12, 108 5 C 122 12, 116 32, 108 75"
            fill="#ffffff"
            stroke="#1e293b"
            strokeWidth="4"
          />
          <path
            d="M 100 70 C 97 36, 99 20, 108 14 C 117 20, 112 36, 104 70"
            fill="#f472b6"
            opacity="0.75"
          />

          {/* Bunny Tail behind */}
          <circle cx="44" cy="156" r="14" fill="#ffffff" stroke="#1e293b" strokeWidth="3.5" />

          {/* Bunny Body */}
          <ellipse cx="80" cy="148" rx="34" ry="32" fill="#ffffff" stroke="#1e293b" strokeWidth="4.5" />

          {/* Cute Shopkeeper Apron (Bright green with straps & carrot embroidery) */}
          <path
            d="M 68 126 L 92 126 L 98 165 L 62 165 Z"
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth="3"
          />
          <line x1="68" y1="126" x2="56" y2="140" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="92" y1="126" x2="104" y2="140" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
          <text x="73" y="154" fontSize="15">🥕</text>

          {/* Feet */}
          <ellipse cx="64" cy="184" rx="15" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="3.5" />
          <ellipse cx="96" cy="184" rx="15" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="3.5" />

          {/* Bunny Head */}
          <circle cx="80" cy="88" r="44" fill="#ffffff" stroke="#1e293b" strokeWidth="4.5" />

          {/* Sparkly Anime Eyes */}
          <ellipse cx="62" cy="84" rx="8" ry="10" fill="#0f172a" />
          <circle cx="60" cy="81" r="3.5" fill="#ffffff" />
          <circle cx="64" cy="87" r="1.5" fill="#ffffff" />

          <ellipse cx="98" cy="84" rx="8" ry="10" fill="#0f172a" />
          <circle cx="96" cy="81" r="3.5" fill="#ffffff" />
          <circle cx="100" cy="87" r="1.5" fill="#ffffff" />

          {/* Pink Cheeks */}
          <ellipse cx="48" cy="95" rx="8" ry="5" fill="#fca5a5" opacity="0.8" />
          <ellipse cx="112" cy="95" rx="8" ry="5" fill="#fca5a5" opacity="0.8" />

          {/* Whiskers */}
          <line x1="38" y1="92" x2="20" y2="90" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="97" x2="22" y2="99" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="122" y1="92" x2="140" y2="90" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="122" y1="97" x2="138" y2="99" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />

          {/* Pink Nose */}
          <ellipse cx="80" cy="94" rx="6.5" ry="4.5" fill="#f43f5e" />

          {/* Cheerful Smile with Cute Buck Teeth */}
          <path
            d="M 73 99 Q 80 106 87 99"
            stroke="#1e293b"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <rect x="78" y="100" width="4.5" height="4.5" rx="1" fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" />

          {/* Arms Pushing Cart Handles */}
          <path
            d="M 94 134 Q 126 130 148 122"
            stroke="#1e293b"
            strokeWidth="16"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 94 134 Q 126 130 148 122"
            stroke="#ffffff"
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 88 144 Q 120 140 142 128"
            stroke="#1e293b"
            strokeWidth="14"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 88 144 Q 120 140 142 128"
            stroke="#ffffff"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <div className="shopkeeper-role-tag">Shopkeeper Rabbit 🐰</div>
      </div>

      {/* Shopping Cart (Cyan wireframe basket with red handle & wheels) */}
      <div className={`shopping-cart-container ${isTargetMet ? 'cart-goal-glow' : ''}`}>
        <div className="cart-handle-bar" />
        <div className="cart-wire-basket">
          {/* Wire basket grid texture */}
          <div className="cart-grid-lines" />

          {/* Carrots gathered in the cart */}
          <div className="cart-carrots-pile">
            {Array.from({ length: cartCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className="cart-carrot-token animate-pop"
                onClick={() => onRemoveFromCart(idx)}
                title="Tap to return carrot to shelf"
              >
                <span className="cart-carrot-emoji">🥕</span>
                <span className="cart-carrot-num">{idx + 1}</span>
              </button>
            ))}
            {cartCount === 0 && (
              <div className="empty-cart-hint">
                🛒 Cart is empty! Turn on mic & count!
              </div>
            )}
          </div>
        </div>

        {/* Wheels & Chassis */}
        <div className="cart-chassis">
          <div className="cart-wheel left-wheel" />
          <div className="cart-wheel right-wheel" />
        </div>
      </div>
    </div>
  );
}

/**
 * Customer Rabbit Component (Receives carrots)
 */
function CustomerRabbitAvatar({ isDelivered, targetNumber }) {
  return (
    <div className={`customer-rabbit-box ${isDelivered ? 'is-rabbit-eating' : ''}`}>
      <div className="rabbit-face-avatar">
        <div className="rabbit-ears-pair">
          <span className="rabbit-ear left-ear" />
          <span className="rabbit-ear right-ear" />
        </div>
        <div className="rabbit-head-oval">
          <span className="rabbit-eye left-eye" />
          <span className="rabbit-eye right-eye" />
          <span className="rabbit-pink-nose" />
          <span className="rabbit-mouth" />
          <span className="rabbit-blush left-blush" />
          <span className="rabbit-blush right-blush" />
        </div>
      </div>
      <div className="customer-role-tag">Customer Rabbit 🐰</div>
    </div>
  );
}

export default function CarrotMarketApp({ markTopicCompleted, onNavigateTrace }) {
  const [targetNumber, setTargetNumber] = useState(4);
  const [cartCarrots, setCartCarrots] = useState([]); // indices of carrots picked
  const [shelfSlots, setShelfSlots] = useState(() => Array(TOTAL_SHELF_CARROTS).fill(true)); // true = available on shelf
  const [isDelivering, setIsDelivering] = useState(false);
  const [isDelivered, setIsDelivered] = useState(false);

  // Shop state
  const [coins, setCoins] = useState(0);
  const [completedOrders, setCompletedOrders] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Turn on mic & count: "1, 2, 3..." to pack carrots!');
  const [voiceFeedback, setVoiceFeedback] = useState('');

  const cartCount = cartCarrots.length;
  const isGoalReached = cartCount === targetNumber;
  const isOverpacked = cartCount > targetNumber;
  const nextNumberToSay = cartCount + 1;

  // Start new customer order
  const startNewOrder = useCallback((forceNumber = null) => {
    const nextNum = forceNumber || Math.floor(Math.random() * 10) + 1;
    setTargetNumber(nextNum);
    setCartCarrots([]);
    setShelfSlots(Array(TOTAL_SHELF_CARROTS).fill(true));
    setIsDelivering(false);
    setIsDelivered(false);
    setStatusMessage(`Customer rabbit asked for ${nextNum} carrots! Turn on the mic and count "1, 2, 3..." to pack them!`);
    setVoiceFeedback('');
    speakWord(`Please give me ${nextNum} carrots! Turn on your mic and count for me!`);
  }, []);

  useEffect(() => {
    startNewOrder(4);
  }, [startNewOrder]);

  // Deliver carrots to Customer Rabbit
  const deliverCarrots = useCallback(() => {
    if (cartCount !== targetNumber || isDelivering || isDelivered) return;

    setIsDelivering(true);
    playSound('crunch');

    setTimeout(() => {
      setIsDelivering(false);
      setIsDelivered(true);
      playSound('cheer');
      setTimeout(() => playSound('coin'), 350);

      confetti({
        particleCount: 65,
        spread: 80,
        origin: { y: 0.55 }
      });

      setCoins((prev) => prev + 10);
      setCompletedOrders((prev) => {
        const next = prev + 1;
        if (next >= 5 && markTopicCompleted) {
          markTopicCompleted('numbers-1-to-10');
        }
        return next;
      });

      setStatusMessage(`🎉 Splendid! Customer Rabbit received the ${targetNumber} carrots! +10 🪙`);
      speakWord(`Yum! Exactly ${targetNumber} crunchy carrots! Thank you, Shopkeeper Rabbit!`);
    }, 700);
  }, [cartCount, targetNumber, isDelivering, isDelivered, markTopicCompleted]);

  // Remove carrot from cart and put back on shelf
  const returnCarrotToShelf = useCallback((cartIdx) => {
    if (isDelivering || isDelivered || cartCarrots.length === 0) return;

    const removedSlotIdx = cartCarrots[cartIdx];
    const nextCount = cartCarrots.length - 1;

    setCartCarrots((prevCart) => prevCart.filter((_, i) => i !== cartIdx));

    setShelfSlots((prevShelf) => {
      const updated = [...prevShelf];
      if (typeof removedSlotIdx === 'number' && removedSlotIdx >= 0) {
        updated[removedSlotIdx] = true;
      } else {
        const firstEmpty = updated.findIndex((avail) => !avail);
        if (firstEmpty !== -1) updated[firstEmpty] = true;
      }
      return updated;
    });

    playSound('pop');

    if (nextCount === targetNumber) {
      playSound('bundle');
      setStatusMessage(`✨ Exactly ${targetNumber} carrots! Ready to deliver!`);
    } else {
      setStatusMessage(`Returned a carrot to the shelf. Cart now has ${nextCount} carrots. Say "${nextCount + 1}" next!`);
    }
  }, [isDelivering, isDelivered, cartCarrots, targetNumber]);

  // Voice Recognizer Handler (Count out loud: 1, 2, 3...)
  const handleVoiceDetected = useCallback((number, heardText) => {
    setVoiceFeedback(`🎙️ Heard: "${heardText || number}" ➔ ${number}`);

    if (isDelivering || isDelivered) return;

    const expectedNumber = cartCarrots.length + 1;

    // Check if child spoke the next sequential number
    if (number === expectedNumber) {
      // Find first available slot on shelf
      setShelfSlots((prevShelf) => {
        const targetIdx = prevShelf.findIndex((avail) => avail);
        if (targetIdx === -1) return prevShelf;

        const nextShelf = [...prevShelf];
        nextShelf[targetIdx] = false;

        // Add to cart
        setCartCarrots((prevCart) => [...prevCart, targetIdx]);

        return nextShelf;
      });

      const nextCount = cartCarrots.length + 1;
      playSound('pop');

      if (nextCount === targetNumber) {
        playSound('bundle');
        setStatusMessage(`✨ Perfect! All ${targetNumber} carrots counted into the cart! Tap "Deliver Carrots" to give them to Customer Rabbit!`);
      } else {
        setStatusMessage(`🥕 Counted "${number}"! Great job! Now say "${nextCount + 1}"!`);
      }
    } else if (number < expectedNumber) {
      playSound('wobble');
      setStatusMessage(`You already have ${cartCarrots.length} carrots! Say "${expectedNumber}" to pack carrot #${expectedNumber}!`);
    } else if (number > expectedNumber) {
      playSound('wobble');
      setStatusMessage(`Heard "${number}"! Let's count in order: say "${expectedNumber}" next!`);
    }
  }, [cartCarrots.length, targetNumber, isDelivering, isDelivered]);

  // Hook up Whisper Voice Recognition with continuous counting mode
  const voice = useWhisperVoice({
    onNumberDetected: handleVoiceDetected,
    onTextHeard: (text) => {
      setVoiceFeedback(`🎙️ Heard: "${text}"`);
    },
    continuous: true
  });

  // Shelf carrot click handler: guides kid to speak into mic instead of picking by click
  const handleShelfCarrotClick = useCallback((slotIdx) => {
    if (isDelivering || isDelivered) return;

    if (cartCount >= targetNumber) {
      setStatusMessage(`All ${targetNumber} carrots already counted! Tap "Deliver Carrots" below!`);
      return;
    }

    const expected = cartCount + 1;
    setStatusMessage(`🎙️ Count aloud with your voice! Turn on the mic and say "${expected}"!`);

    // Auto-turn on mic if not yet active
    if (!voice.isRecording) {
      voice.startRecording();
    }
  }, [isDelivering, isDelivered, cartCount, targetNumber, voice]);

  return (
    <div className="babybus-supermarket-container">
      {/* 1. TOP CHECKLIST TRAY */}
      <section className="top-checklist-header-card">
        {/* Customer Rabbit Speech & Target Symbol */}
        <div className="customer-order-capsule">
          <span className="customer-rabbit-badge">🐰</span>
          <div className="customer-speech-line">
            <span className="speech-prefix">Customer Rabbit: "I need</span>
            <span className="order-target-symbol">{targetNumber}</span>
            <span className="order-carrot-symbol">🥕</span>
            <span className="speech-suffix">"</span>
          </div>
          <button
            type="button"
            className="order-audio-replay-btn"
            onClick={() => speakWord(`Please give me ${targetNumber} carrots! Count 1, 2, 3... into the mic!`)}
            title="Hear order again"
          >
            🔊
          </button>
        </div>

        {/* The Checklist Tray */}
        <div className="top-checklist-tray" aria-label="Order Checklist">
          <div className="checklist-items-grid">
            {Array.from({ length: targetNumber }).map((_, idx) => {
              const isChecked = idx < cartCount;
              return (
                <div
                  key={idx}
                  className={`checklist-slot-box ${isChecked ? 'is-collected-checked' : 'is-pending'}`}
                  title={isChecked ? `Carrot #${idx + 1} collected!` : `Carrot #${idx + 1} needed`}
                >
                  {isChecked ? (
                    <div className="green-checkmark-circle">
                      <span className="checkmark-glyph">✓</span>
                    </div>
                  ) : (
                    <span className="pending-carrot-icon">🥕</span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="cart-counter-pill">
            <span className="counter-icon">🛒</span>
            <strong>{cartCount} / {targetNumber}</strong>
          </div>
        </div>

        {/* Stats Pill */}
        <div className="top-stats-capsule">
          <div className="stat-pill-coin">
            <span>🪙</span> <strong>{coins}</strong>
          </div>
          <div className="stat-pill-orders">
            <span>🎁</span> <span>{completedOrders} Delivers</span>
          </div>
        </div>
      </section>

      {/* 2. MAIN SUPERMARKET SCENE */}
      <div className="market-aisle-stage">
        {/* Pastel Striped Wall in Background */}
        <div className="market-wall-backdrop" />

        {/* Wooden Supermarket Shelves with Carrots */}
        <div className="supermarket-shelves-rack">
          {/* Top Shelf */}
          <div className="wooden-shelf-row top-shelf">
            <div className="shelf-items-row">
              {shelfSlots.slice(0, 5).map((isAvailable, i) => {
                const globalIdx = i;
                const isNextTarget = isAvailable && globalIdx === cartCount && !isGoalReached;

                return (
                  <div key={globalIdx} className="shelf-slot">
                    {isAvailable ? (
                      <div
                        className={`shelf-carrot-card ${isNextTarget ? 'is-active-voice-target' : ''}`}
                        onClick={() => handleShelfCarrotClick(globalIdx)}
                        title={`Say "${globalIdx + 1}" into mic to pack!`}
                      >
                        <span className="shelf-carrot-emoji">🥕</span>
                        <span className="shelf-carrot-num-tag">{globalIdx + 1}</span>
                        {isNextTarget && (
                          <span className="say-prompt-tag">Say "{globalIdx + 1}"</span>
                        )}
                        <span className="item-glow-ring" />
                      </div>
                    ) : (
                      <div className="empty-shelf-silhouette" title="In cart" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="wooden-shelf-plank" />
          </div>

          {/* Bottom Shelf */}
          <div className="wooden-shelf-row bottom-shelf">
            <div className="shelf-items-row">
              {shelfSlots.slice(5, 10).map((isAvailable, i) => {
                const globalIdx = 5 + i;
                const isNextTarget = isAvailable && globalIdx === cartCount && !isGoalReached;

                return (
                  <div key={globalIdx} className="shelf-slot">
                    {isAvailable ? (
                      <div
                        className={`shelf-carrot-card ${isNextTarget ? 'is-active-voice-target' : ''}`}
                        onClick={() => handleShelfCarrotClick(globalIdx)}
                        title={`Say "${globalIdx + 1}" into mic to pack!`}
                      >
                        <span className="shelf-carrot-emoji">🥕</span>
                        <span className="shelf-carrot-num-tag">{globalIdx + 1}</span>
                        {isNextTarget && (
                          <span className="say-prompt-tag">Say "{globalIdx + 1}"</span>
                        )}
                        <span className="item-glow-ring" />
                      </div>
                    ) : (
                      <div className="empty-shelf-silhouette" title="In cart" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="wooden-shelf-plank" />
          </div>
        </div>

        {/* Center Prominent Voice Counting Banner */}
        <div className="center-voice-guidance-bar">
          <div className="voice-mic-main-slot">
            <PushToTalkButton
              whisperState={voice}
              label={voice.isRecording ? 'Listening... Speak!' : '🎙️ Turn On Mic to Count'}
              listeningPrompt={`🔴 Listening... Say "${nextNumberToSay}"!`}
            />
          </div>

          {!isGoalReached && !isDelivered && (
            <div className="voice-next-number-pill animate-pulse">
              <span className="pill-lead">👉 Say into mic:</span>
              <strong className="pill-target-digit">{nextNumberToSay}</strong>
              <span className="pill-carrot-icon">🥕</span>
            </div>
          )}

          {voiceFeedback && (
            <span className="voice-readout-badge">{voiceFeedback}</span>
          )}
        </div>

        {/* Supermarket Floor & Shopkeeper Rabbit Pushing Cart */}
        <div className="supermarket-floor">
          {/* Shopkeeper Rabbit with Cart */}
          <ShopkeeperRabbitWithCart
            cartCount={cartCount}
            targetNumber={targetNumber}
            isDelivering={isDelivering}
            onRemoveFromCart={returnCarrotToShelf}
          />

          {/* Customer Rabbit Station on the right */}
          <div className={`customer-rabbit-station ${isDelivered ? 'is-celebrating' : ''}`}>
            <CustomerRabbitAvatar
              isDelivered={isDelivered}
              targetNumber={targetNumber}
            />
            {isDelivered && (
              <div className="customer-thanks-bubble animate-bounce">
                😋 "Crunch crunch! Thank you, Shopkeeper Rabbit!"
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. BOTTOM BANNER & CONTROLS */}
      <footer className="supermarket-bottom-bar">
        <div className="bottom-instruction-banner">
          <span className="instruction-lead">
            {isDelivered
              ? `🎉 ORDER COMPLETE! DELIVERED ${targetNumber} CARROTS!`
              : isGoalReached
              ? `✨ ALL ${targetNumber} CARROTS COUNTED! READY TO DELIVER!`
              : isOverpacked
              ? `⚠️ TOO MANY CARROTS! TAP A CARROT IN THE CART TO RETURN IT.`
              : `SPEAK INTO MIC: COUNT 1, 2, 3... TO PACK ${targetNumber} CARROTS!`}
          </span>
        </div>

        <div className="bottom-controls-row">
          <div className="live-status-message-box">
            {statusMessage}
          </div>

          {/* Delivery & Next Action Buttons */}
          <div className="action-buttons-group">
            {isGoalReached && !isDelivered && (
              <button
                type="button"
                className="deliver-carrots-btn animate-bounce"
                onClick={deliverCarrots}
                disabled={isDelivering}
              >
                🚚 Deliver {targetNumber} Carrots to Customer Rabbit! 🥕
              </button>
            )}

            {isDelivered && (
              <button
                type="button"
                className="next-order-btn animate-bounce"
                onClick={() => startNewOrder()}
              >
                🐰 Next Customer Order ➔
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
