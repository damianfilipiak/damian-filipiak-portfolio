import React, { useEffect, useState } from 'react';

const HEX_POOL = ['1C', '55', 'BD', 'E9', '7A', 'FF', '09', 'C4', '3D', 'A1', '8E', '4B'];

const STEPS = [
  'INITIATING_SEC_HANDSHAKE...',
  'VERIFYING_TLS_1.3 // PORT_443...',
  'AUTHENTICATING_SSH_KEY [ROOT_SHELL]...',
  'HANDSHAKE_CONFIRMED // ACCESS_GRANTED',
];

function playBreachCue() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    osc.frequency.setValueAtTime(92, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.42);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(2.5, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio context restriction
  }
}

export default function BreachIntro({ soundEnabled, onComplete }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [progress, setProgress] = useState(18);
  const [matrix, setMatrix] = useState(() =>
    Array.from({ length: 16 }, (_, i) => HEX_POOL[i % HEX_POOL.length])
  );

  useEffect(() => {
    if (soundEnabled) {
      playBreachCue();
    }

    const matrixId = window.setInterval(() => {
      setMatrix(
        Array.from(
          { length: 16 },
          () => HEX_POOL[Math.floor(Math.random() * HEX_POOL.length)]
        )
      );
    }, 95);

    const stepId = window.setInterval(() => {
      setStepIdx((prev) => Math.min(STEPS.length - 1, prev + 1));
      setProgress((prev) => Math.min(100, prev + 28));
    }, 260);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 1150);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(matrixId);
      window.clearInterval(stepId);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [soundEnabled, onComplete]);

  return (
    <div
      className="breach-overlay breach-blackwall"
      onClick={onComplete}
      role="status"
      aria-label="Security handshake sequence"
    >
      <div className="breach-box" onClick={(e) => e.stopPropagation()}>
        <div className="breach-head">
          <span>SEC_OPS // SHELL_HANDSHAKE</span>
          <button type="button" className="breach-skip" onClick={onComplete}>
            [ SKIP ]
          </button>
        </div>

        <div className="breach-stage">
          {/* Digital cyber-security mask construct */}
          <div className="breach-face-wrap" aria-hidden="true">
            <svg
              viewBox="0 0 180 200"
              className="breach-face-svg"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Digital scanline grid inside face */}
              <g className="face-scan-lines" stroke="currentColor" strokeWidth="1" opacity="0.28">
                <line x1="25" y1="35" x2="155" y2="35" />
                <line x1="20" y1="55" x2="160" y2="55" />
                <line x1="18" y1="75" x2="162" y2="75" />
                <line x1="20" y1="95" x2="160" y2="95" />
                <line x1="24" y1="115" x2="156" y2="115" />
                <line x1="30" y1="135" x2="150" y2="135" />
                <line x1="40" y1="155" x2="140" y2="155" />
                <line x1="52" y1="175" x2="128" y2="175" />
              </g>

              {/* Outer cybernetic head & jaw silhouette */}
              <path
                d="M90 16 L132 30 L146 66 L144 114 L126 156 L104 182 L76 182 L54 156 L36 114 L34 66 L48 30 Z"
                fill="currentColor"
                fillOpacity="0.1"
                stroke="currentColor"
                strokeWidth="2"
              />

              {/* Inner cyberware seam lines */}
              <path
                d="M90 16 L90 182 M48 68 L74 80 M132 68 L106 80 M54 128 L76 138 L104 138 L126 128"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                opacity="0.55"
              />

              {/* Glowing optic visor / eyes */}
              <polygon
                points="52,78 82,84 78,94 56,90"
                fill="currentColor"
                className="face-optic"
              />
              <polygon
                points="128,78 98,84 102,94 124,90"
                fill="currentColor"
                className="face-optic"
              />

              {/* Nose bridge & breathing respirator cyber-grid */}
              <polygon points="86,98 94,98 92,120 88,120" fill="currentColor" opacity="0.6" />
              <rect x="70" y="142" width="40" height="4" fill="currentColor" opacity="0.75" />
              <rect x="76" y="152" width="28" height="3" fill="currentColor" opacity="0.5" />

              {/* Glitching digital corruption blocks around silhouette */}
              <rect x="16" y="62" width="26" height="6" fill="currentColor" className="glitch-bar-a" />
              <rect x="132" y="102" width="32" height="5" fill="currentColor" className="glitch-bar-b" />
              <rect x="28" y="138" width="20" height="4" fill="currentColor" className="glitch-bar-b" />
              <rect x="118" y="42" width="22" height="5" fill="currentColor" className="glitch-bar-a" />
            </svg>
            <div className="breach-face-tag">SEC_AUTH // ROOT_SHELL</div>
          </div>

          {/* Live hex handshake matrix */}
          <div className="breach-matrix-col">
            <div className="breach-subhead">CODE_MATRIX // BUFFER [ 1C BD 55 ]</div>
            <div className="breach-hex-grid">
              {matrix.map((byte, idx) => (
                <span
                  key={idx}
                  className={`breach-byte ${
                    byte === '1C' || byte === 'BD' || byte === '55' ? 'hot' : ''
                  }`}
                >
                  {byte}
                </span>
              ))}
            </div>
            <div className="breach-log-status">{STEPS[stepIdx]}</div>
          </div>
        </div>

        <div className="breach-progress-track">
          <div className="breach-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
