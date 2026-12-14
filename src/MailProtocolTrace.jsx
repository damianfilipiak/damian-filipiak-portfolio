import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import './MailProtocolTrace.css';

const FORMSPREE_URL = 'https://formspree.io/f/xeelqkrz';

function playHopTone(stepIdx, isDone = false) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (isDone) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(1046.5, now + 0.16);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } else {
      osc.type = 'square';
      const baseFreq = 260 + stepIdx * 75;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.07);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    window.setTimeout(() => ctx.close().catch(() => {}), 450);
  } catch {
    // Ignore audio context errors
  }
}

function buildProtocolHops({ sender, subject, payloadBytes, isSimulation }) {
  const safeSender = sender || 'visitor@net-citadel.local';
  const safeSubject = (subject || 'SIGNAL FROM NET_CITADEL').slice(0, 42);
  const modeTag = isSimulation ? 'SIM_RELAY' : 'LIVE_RELAY';

  return [
    {
      id: 'tls',
      num: '01',
      title: 'HTTPS / TLS 1.3',
      layer: 'L7 · PORT 443',
      latency: '14 ms',
      summary: 'Browser encrypts envelope & opens TLS 1.3 tunnel',
      logs: [
        `[L7/TLS] ClientHello → X25519 · Cipher: TLS_AES_256_GCM_SHA384`,
        `[HTTP/2] POST /f/xeelqkrz [${modeTag}] (${payloadBytes} B) from <${safeSender}>`,
      ],
    },
    {
      id: 'dns',
      num: '02',
      title: 'DNS MX + SPF',
      layer: 'UDP 53 / DoH',
      latency: '9 ms',
      summary: 'Resolves destination MX server & sender DNS policies',
      logs: [
        `[DNS/MX] Query MX gmail.com → 5 gmail-smtp-in.l.google.com (TTL 300s)`,
        `[DNS/TXT] SPF v=spf1 verified · DKIM public key record fetched`,
      ],
    },
    {
      id: 'tcp',
      num: '03',
      title: 'TCP 3-WAY',
      layer: 'L4 · PORT 587',
      latency: '21 ms',
      summary: 'Establishes reliable TCP socket before mail handoff',
      logs: [
        `[L4/TCP] SYN seq=409201 → dst=587 (MSS=1460, WSCALE=7, SACK_PERM)`,
        `[L4/TCP] ← SYN-ACK ack=409202 | ACK → CONNECTION ESTABLISHED`,
      ],
    },
    {
      id: 'smtp',
      num: '04',
      title: 'SMTP STARTTLS',
      layer: 'RFC 5321 · TLS',
      latency: '38 ms',
      summary: 'Upgrades connection via STARTTLS & transmits MIME mail',
      logs: [
        `[SMTP] EHLO relay.citadel.net → 250-STARTTLS → TLS 1.3 active`,
        `[SMTP] MAIL FROM:<${safeSender}> → RCPT TO:<damian.filipiak02@gmail.com> · SUBJ="${safeSubject}"`,
      ],
    },
    {
      id: 'sec',
      num: '05',
      title: 'DKIM / DMARC',
      layer: 'SEC · ZERO-TRUST',
      latency: '19 ms',
      summary: 'Cryptographic signature check, DMARC alignment & scan',
      logs: [
        `[CRYPTO] DKIM-Signature RSA-SHA256 verified ✓ · DMARC policy PASS`,
        `[SEC_FILTER] Heuristic & anti-spam firewall inspection → CLEAN (0 threats)`,
      ],
    },
    {
      id: 'imap',
      num: '06',
      title: 'IMAP / INBOX',
      layer: 'L7 · PORT 993',
      latency: '11 ms',
      summary: '250 OK queued & delivered into Damian Filipiak’s inbox',
      logs: [
        `[SMTP] ← 250 2.0.0 OK · Message accepted by destination MTA`,
        `[IMAP/993] Stored in INBOX // DAMIAN_FILIPIAK (TLS encrypted at rest)`,
      ],
    },
  ];
}

export default function MailProtocolTrace({
  onClose,
  soundEnabled = false,
  onMailDispatched,
}) {
  const [phase, setPhase] = useState('compose'); // 'compose' | 'tracing' | 'done'
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [formError, setFormError] = useState('');

  const [isSimulation, setIsSimulation] = useState(false);
  const [activeHop, setActiveHop] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState('idle'); // 'idle' | 'sending' | 'sent' | 'simulated' | 'error'
  const [deliveryMessage, setDeliveryMessage] = useState('');

  const logBottomRef = useRef(null);
  const timersRef = useRef([]);
  const lastRealSendRef = useRef(0);

  const payloadBytes = useMemo(() => {
    const combined = `${email}|${subject}|${message}`;
    return Math.max(128, new TextEncoder().encode(combined).length + 214);
  }, [email, subject, message]);

  const hops = useMemo(
    () =>
      buildProtocolHops({
        sender: email.trim(),
        subject: subject.trim(),
        payloadBytes,
        isSimulation,
      }),
    [email, subject, payloadBytes, isSimulation]
  );

  const clearTraceTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTraceTimers();
  }, [clearTraceTimers]);

  useEffect(() => {
    logBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeHop, phase]);

  const skipTrace = useCallback(() => {
    clearTraceTimers();
    setSkipped(true);
    setActiveHop(hops.length);
    setPhase('done');
    if (soundEnabled) playHopTone(hops.length, true);
  }, [clearTraceTimers, hops.length, soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (phase === 'tracing' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        e.stopPropagation();
        skipTrace();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, phase, skipTrace]);

  const startTraceAnimation = useCallback(
    (simMode) => {
      clearTraceTimers();
      setIsSimulation(simMode);
      setSkipped(false);
      setActiveHop(0);
      setPhase('tracing');

      if (onMailDispatched) onMailDispatched();
      if (soundEnabled) playHopTone(0, false);

      const stepMs = 920;
      for (let idx = 1; idx < hops.length; idx++) {
        const id = window.setTimeout(() => {
          setActiveHop(idx);
          if (soundEnabled) playHopTone(idx, false);
        }, idx * stepMs);
        timersRef.current.push(id);
      }

      const finishId = window.setTimeout(() => {
        setActiveHop(hops.length);
        setPhase('done');
        if (soundEnabled) playHopTone(hops.length, true);
      }, hops.length * stepMs + 280);
      timersRef.current.push(finishId);
    },
    [clearTraceTimers, hops.length, onMailDispatched, soundEnabled]
  );

  const handleRealSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedMsg = message.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('INVALID_SENDER // ENTER A VALID EMAIL ADDRESS');
      return;
    }
    if (trimmedMsg.length < 2) {
      setFormError('EMPTY_PAYLOAD // WRITE A MESSAGE BEFORE DISPATCH');
      return;
    }

    // Bot honeypot trap — silently drop automated spam
    if (honeypot.trim() !== '') {
      setFormError('');
      setDeliveryStatus('sent');
      setDeliveryMessage('250 2.0.0 OK // MAIL DELIVERED TO DAMIAN FILIPIAK');
      startTraceAnimation(false);
      return;
    }

    const now = Date.now();
    if (now - lastRealSendRef.current < 15000) {
      setFormError('RATE_LIMITED // WAIT 15s BEFORE SENDING ANOTHER REAL MAIL');
      return;
    }
    lastRealSendRef.current = now;

    setFormError('');
    setDeliveryStatus('sending');
    setDeliveryMessage('AWAITING RELAY ACK FROM FORMSPREE GATEWAY...');
    startTraceAnimation(false);

    try {
      const response = await fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: trimmedEmail,
          message: trimmedMsg,
          _subject: subject.trim() || 'Mail from NET_CITADEL 3D Mailbox',
          _gotcha: '',
        }),
      });

      if (response.ok) {
        setDeliveryStatus('sent');
        setDeliveryMessage('250 2.0.0 OK // MAIL DELIVERED TO DAMIAN FILIPIAK');
      } else {
        setDeliveryStatus('error');
        setDeliveryMessage('554 RELAY_REJECTED // TRY DIRECT EMAIL: damian.filipiak02@gmail.com');
      }
    } catch {
      setDeliveryStatus('error');
      setDeliveryMessage('NETWORK_ERROR // CHECK CONNECTION OR USE damian.filipiak02@gmail.com');
    }
  };

  const handleSimulate = () => {
    setFormError('');
    if (!email.trim()) setEmail('guest@net-citadel.local');
    if (!subject.trim()) setSubject('SMTP Protocol Trace Demo');
    if (!message.trim()) setMessage('Testing encrypted packet path through TLS 1.3, DNS MX, TCP 587, SMTP & DMARC.');
    setDeliveryStatus('simulated');
    setDeliveryMessage('SIMULATION COMPLETE // DEMO TRACE ONLY (NO REAL EMAIL SENT)');
    startTraceAnimation(true);
  };

  const handleResetToCompose = () => {
    clearTraceTimers();
    setPhase('compose');
    setDeliveryStatus('idle');
    setDeliveryMessage('');
    setSkipped(false);
    setActiveHop(0);
  };

  const completedCount = phase === 'done' ? hops.length : activeHop;
  const progressPct = Math.round((completedCount / hops.length) * 100);
  const visibleLogHops = hops.slice(0, Math.min(hops.length, activeHop + 1));

  return (
    <div
      className="mpt-backdrop"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="Citadel Mailbox and Email Protocol Tracer"
    >
      <div className="mpt-window" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="mpt-header">
          <div className="mpt-header-left">
            <span className="mpt-dot" aria-hidden="true" />
            <span className="mpt-title">
              {phase === 'compose'
                ? 'MAIL_RELAY_07 // CITADEL_MAILBOX'
                : 'PACKET_TRACE // EMAIL_PROTOCOL_ROUTE'}
            </span>
          </div>
          <div className="mpt-header-actions">
            {phase === 'tracing' && (
              <button type="button" className="mpt-skip-btn" onClick={skipTrace}>
                [ SKIP_TRACE &gt;&gt; ]
              </button>
            )}
            <button type="button" className="mpt-close-btn" onClick={onClose}>
              [ CLOSE ]
            </button>
          </div>
        </div>

        {/* PHASE 1: RETRO MAIL COMPOSER */}
        {phase === 'compose' && (
          <div className="mpt-compose-body">
            <div className="mpt-route-preview">
              <span className="mpt-route-label">ROUTE:</span>
              <span>TLS 1.3</span>
              <span className="mpt-arrow">→</span>
              <span>DNS MX/SPF</span>
              <span className="mpt-arrow">→</span>
              <span>TCP :587</span>
              <span className="mpt-arrow">→</span>
              <span>SMTP</span>
              <span className="mpt-arrow">→</span>
              <span>DKIM/DMARC</span>
              <span className="mpt-arrow">→</span>
              <span>IMAP INBOX</span>
            </div>

            <form className="mpt-form" onSubmit={handleRealSubmit} noValidate>
              <input
                type="text"
                name="_gotcha"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                style={{ display: 'none' }}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />
              <div className="mpt-field-row">
                <label className="mpt-field">
                  <span className="mpt-label">RCPT_TO (DESTINATION)</span>
                  <input
                    type="text"
                    value="damian.filipiak02@gmail.com"
                    readOnly
                    className="mpt-input readonly"
                  />
                </label>
                <label className="mpt-field">
                  <span className="mpt-label">MAIL_FROM (YOUR EMAIL) *</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="mpt-input"
                    maxLength={120}
                    required
                    autoFocus
                  />
                </label>
              </div>

              <label className="mpt-field">
                <span className="mpt-label">SUBJECT_HEADER (OPTIONAL)</span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Network / Cloud / DevOps opportunity"
                  className="mpt-input"
                  maxLength={120}
                />
              </label>

              <label className="mpt-field">
                <span className="mpt-label">DATA_PAYLOAD (MESSAGE) *</span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a message to Damian — after clicking Send you can watch or skip the live network protocol trace..."
                  className="mpt-textarea"
                  rows={4}
                  maxLength={2000}
                  required
                />
              </label>

              {formError && <div className="mpt-error">{formError}</div>}

              <div className="mpt-actions">
                <button type="submit" className="mpt-btn-primary">
                  [ SEND_MAIL_&amp;_TRACE → ]
                </button>
                <button
                  type="button"
                  className="mpt-btn-secondary"
                  onClick={handleSimulate}
                >
                  [ SIMULATE_PROTOCOLS ]
                </button>
              </div>
            </form>
          </div>
        )}

        {/* PHASE 2 & 3: LIVE PROTOCOL JOURNEY VISUALIZER */}
        {phase !== 'compose' && (
          <div className="mpt-trace-body">
            <div className="mpt-trace-topbar">
              <div className="mpt-trace-meta">
                <span>
                  MODE: <strong>{isSimulation ? 'SIMULATION' : 'LIVE_DISPATCH'}</strong>
                </span>
                <span>·</span>
                <span>PAYLOAD: {payloadBytes} B</span>
                <span>·</span>
                <span>
                  HOPS: {completedCount}/{hops.length}
                </span>
              </div>
              <div className="mpt-progress-track" aria-label="Packet delivery progress">
                <div
                  className="mpt-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* 6-HOP INTERACTIVE PROTOCOL PIPELINE */}
            <div className="mpt-hops-grid">
              {hops.map((hop, idx) => {
                const state =
                  phase === 'done' || idx < activeHop
                    ? 'done'
                    : idx === activeHop
                    ? 'active'
                    : 'pending';

                return (
                  <div key={hop.id} className={`mpt-hop-card ${state}`}>
                    <div className="mpt-hop-head">
                      <span className="mpt-hop-num">{hop.num}</span>
                      <span className="mpt-hop-state">
                        {state === 'done'
                          ? `OK · ${hop.latency}`
                          : state === 'active'
                          ? 'ROUTING...'
                          : 'QUEUED'}
                      </span>
                    </div>
                    <div className="mpt-hop-title">{hop.title}</div>
                    <div className="mpt-hop-layer">{hop.layer}</div>
                    <p className="mpt-hop-desc">{hop.summary}</p>
                  </div>
                );
              })}
            </div>

            {/* LIVE PACKET WIRE-CAPTURE LOG */}
            <div className="mpt-wirelog" aria-live="polite">
              <div className="mpt-wirelog-head">
                <span>WIRE_CAPTURE // LIVE_PROTOCOL_TRACE</span>
                <span>{skipped ? 'FAST_FORWARDED' : '112 ms TOTAL RTT'}</span>
              </div>
              <div className="mpt-wirelog-lines">
                {visibleLogHops.map((hop) =>
                  hop.logs.map((line, lIdx) => (
                    <div key={`${hop.id}-${lIdx}`} className="mpt-log-line">
                      <span className="mpt-log-hop">[{hop.num}]</span>
                      <span>{line}</span>
                    </div>
                  ))
                )}
                <div ref={logBottomRef} />
              </div>
            </div>

            {/* FINAL STATUS BANNER + ACTIONS */}
            {phase === 'done' && (
              <div className={`mpt-result-banner ${deliveryStatus}`}>
                <div className="mpt-result-text">
                  {deliveryStatus === 'sending'
                    ? 'TRACE COMPLETE // WAITING FOR FORMSPREE RELAY ACK...'
                    : deliveryMessage}
                </div>
                <div className="mpt-result-actions">
                  {isSimulation ? (
                    <button
                      type="button"
                      className="mpt-btn-primary"
                      onClick={() => {
                        setEmail('');
                        setSubject('');
                        setMessage('');
                        handleResetToCompose();
                      }}
                    >
                      [ WRITE_REAL_MAIL ]
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="mpt-btn-secondary"
                      onClick={handleResetToCompose}
                    >
                      {deliveryStatus === 'error' ? '[ RETRY_MAIL ]' : '[ SEND_ANOTHER ]'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="mpt-btn-secondary"
                    onClick={onClose}
                  >
                    [ RETURN_TO_CITADEL ]
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
