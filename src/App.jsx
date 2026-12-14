import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { BlackwallAudioEngine } from './blackwallAudio';
import './App.css';
import Terminal from './Terminal';
import BlackwallScene from './BlackwallScene';
import BreachIntro from './BreachIntro';
import { Analytics } from '@vercel/analytics/react';

const BlackwallWorld = React.lazy(() => import('./BlackwallWorld'));

function Snowfall({ onDone }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakeCount = window.innerWidth < 800 ? 90 : 180;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      r: Math.random() * 2.5 + 0.8,
      speed: Math.random() * 1.4 + 0.5,
      drift: Math.random() * 0.7 - 0.35,
      opacity: Math.random() * 0.55 + 0.35,
    }));

    let rafId = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(215, 240, 255, ${f.opacity})`;
        ctx.fill();
        f.y += f.speed;
        f.x += f.drift;
        if (f.y > canvas.height) {
          f.y = -8;
          f.x = Math.random() * canvas.width;
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };
    rafId = window.requestAnimationFrame(draw);

    const timeout = window.setTimeout(() => {
      onDone();
    }, 60000);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeout);
      window.removeEventListener('resize', resize);
    };
  }, [onDone]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999,
        pointerEvents: 'none',
        width: '100vw',
        height: '100vh',
      }}
    />
  );
}

function App() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [showBreach, setShowBreach] = useState(false);
  const [showCV, setShowCV] = useState(false);
  const [showWorld, setShowWorld] = useState(false);
  const [worldOpenMailbox, setWorldOpenMailbox] = useState(false);
  const [cvLang, setCvLang] = useState('EN');
  const [width, setWidth] = useState(window.innerWidth);
  const [showSnow, setShowSnow] = useState(false);
  const [eggDecoded, setEggDecoded] = useState(false);
  const [safeMode, setSafeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('damian_safe_mode');
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    } catch {
      return false;
    }
  });
  const [formState, setFormState] = useState({ status: 'idle', message: '' });

  const blackwallAudioRef = useRef(null);
  const lastFormSubmitRef = useRef(0);

  useEffect(() => {
    const bwAudio = new BlackwallAudioEngine();
    blackwallAudioRef.current = bwAudio;

    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => {
      bwAudio.dispose();
      blackwallAudioRef.current = null;
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Copyright-free procedural Web Audio Cyberpunk Blackwall engine
  useEffect(() => {
    const bw = blackwallAudioRef.current;
    if (!bw) return;
    if (isPlaying) {
      bw.start();
    } else {
      bw.stop();
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!showAbout && !showCV) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowAbout(false);
        setShowCV(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout, showCV]);

  const toggleAudio = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const toggleSafeMode = useCallback(() => {
    setSafeMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('damian_safe_mode', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const viewportMode = width < 800 ? 'mobile' : width <= 1300 ? 'tablet' : 'desktop';
  const anyModalOpen = showAbout || showTerminal || showCV || showBreach || showWorld;

  const handleBreachComplete = useCallback(() => {
    setShowBreach(false);
    setShowTerminal(true);
  }, []);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    // Bot honeypot trap — silently drop automated spam without hitting Formspree
    if (String(formData.get('_gotcha') || '').trim() !== '') {
      form.reset();
      setFormState({ status: 'success', message: 'TRANSMISSION_SENT // OK' });
      return;
    }

    const now = Date.now();
    if (now - lastFormSubmitRef.current < 15000) {
      setFormState({
        status: 'error',
        message: 'RATE_LIMITED // WAIT 15s BEFORE SENDING AGAIN',
      });
      return;
    }

    lastFormSubmitRef.current = now;
    setFormState({ status: 'sending', message: 'TRANSMITTING_DATA...' });

    try {
      const response = await fetch('https://formspree.io/f/xeelqkrz', {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json' },
      });

      if (response.ok) {
        form.reset();
        setFormState({
          status: 'success',
          message: 'TRANSMISSION_SENT // OK',
        });
      } else {
        setFormState({
          status: 'error',
          message: 'TRANSMISSION_FAILED // TRY DIRECT EMAIL',
        });
      }
    } catch {
      setFormState({
        status: 'error',
        message: 'NETWORK_ERROR // CHECK CONNECTION',
      });
    }
  };

  const currentPdfUrl =
    cvLang === 'EN' ? '/ITEng_Damian_Filipiak.pdf' : '/InzIT_Damian_Filipiak.pdf';

  const handlePrint = () => {
    const printWindow = window.open(currentPdfUrl, '_blank');
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    }
  };

  return (
    <div className={`portfolio-container blackwall-active ${safeMode ? 'safe-mode' : ''}`}>
      <div className="blackwall-vignette" aria-hidden="true" />
      {!safeMode && <div className="crt-scanlines" aria-hidden="true" />}
      {!safeMode && <div className="noise-overlay" aria-hidden="true" />}

      <div className="canvas-container">
        {!showWorld && (
          <BlackwallScene
            viewportMode={viewportMode}
            paused={anyModalOpen}
            safeMode={safeMode}
          />
        )}
      </div>

      <div className="ui-frame">
        <header className="header">
          <button
            type="button"
            className="brand"
            onClick={() => setShowSnow((prev) => !prev)}
            title="Toggle snowfall"
          >
            <span className="brand-dot" aria-hidden="true" />
            <span>CORE_v3.0 // DAMIAN_FILIPIAK</span>
          </button>

          <nav className="nav-group" aria-label="Navigation">
            <button
              type="button"
              className="play-btn"
              onClick={() => {
                setShowAbout(false);
                setShowCV(false);
                setShowTerminal(false);
                setShowBreach(false);
                setWorldOpenMailbox(false);
                setShowWorld(true);
              }}
              title="Enter 3D Network Citadel Mini-Game"
            >
              [ PLAY_3D ]
            </button>
            <button
              type="button"
              onClick={() => {
                if (showTerminal || showBreach) {
                  setShowTerminal(false);
                  setShowBreach(false);
                } else {
                  setShowAbout(false);
                  setShowCV(false);
                  if (safeMode) {
                    setShowTerminal(true);
                  } else {
                    setShowBreach(true);
                  }
                }
              }}
              className={showTerminal || showBreach ? 'active' : ''}
            >
              [ CONSOLE ]
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAbout((prev) => !prev);
                setShowCV(false);
                setShowTerminal(false);
                setShowBreach(false);
              }}
              className={showAbout ? 'active' : ''}
            >
              {showAbout ? '[ CLOSE ]' : '[ TECH_SPEC ]'}
            </button>
            <button
              type="button"
              className={`safe-btn ${safeMode ? 'active' : ''}`}
              onClick={toggleSafeMode}
              aria-pressed={safeMode}
              title="Reduced motion & anti-flicker mode (Photosensitivity Safe)"
            >
              {safeMode ? '[ SAFE_MODE: ON ]' : '[ SAFE_MODE ]'}
            </button>
            <button
              type="button"
              className={`audio-btn ${isPlaying ? 'playing' : ''}`}
              onClick={toggleAudio}
              title="Toggle original procedural dark-synth soundtrack"
            >
              {isPlaying ? '[ SOUND_ON ]' : '[ SOUND_OFF ]'}
            </button>
          </nav>
        </header>

        <div className="mobile-stage-spacer" aria-hidden="true" />

        <div className="main-content">
          <section className="hero-info">
            <h1 className="title">
              DAMIAN
              <br />
              FILIPIAK
            </h1>
            <p className="description">IT ENGINEER | CYBERSECURITY &amp; NETWORKS</p>
          </section>

          <section className="contact-area">
            <div className="contact-links">
              <a href="https://github.com/damianfilipiak" target="_blank" rel="noreferrer">
                GITHUB
              </a>
              <a
                href="https://www.linkedin.com/in/damian-filipiak-556690246/"
                target="_blank"
                rel="noreferrer"
              >
                LINKEDIN
              </a>
              <button
                type="button"
                className="cv-link-btn"
                onClick={() => {
                  setShowCV(true);
                  setShowAbout(false);
                  setShowTerminal(false);
                  setShowBreach(false);
                }}
              >
                CV
              </button>
            </div>

            <form
              action="https://formspree.io/f/xeelqkrz"
              method="POST"
              className="mail-form"
              onSubmit={handleFormSubmit}
            >
              <input type="text" name="_gotcha" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />
              <input type="email" name="email" placeholder="YOUR_EMAIL" maxLength={120} required />
              <textarea name="message" placeholder="MESSAGE_CONTENT" maxLength={2000} required />
              <button type="submit" disabled={formState.status === 'sending'}>
                {formState.status === 'sending' ? 'TRANSMITTING...' : 'SEND_TRANSMISSION_>'}
              </button>
              {formState.message && (
                <div className={`form-feedback ${formState.status}`}>
                  {formState.message}
                </div>
              )}
            </form>
          </section>
        </div>

        <footer className="footer">
          DAMIAN FILIPIAK © 2026 //{' '}
          <span className="highlight-white desktop-text">[ DRAG_TO_ROTATE ]</span>
          <span className="highlight-white mobile-text">[ AUTO_ROTATE ]</span> // LOC: WAŁBRZYCH_PL
        </footer>
      </div>

      {/* CYBERPUNK BREACH INTRUSION INTRO BEFORE CONSOLE */}
      {showBreach && (
        <BreachIntro
          soundEnabled={isPlaying}
          onComplete={handleBreachComplete}
        />
      )}

      {/* CONSOLE POPUP */}
      {showTerminal && (
        <Terminal
          onClose={() => setShowTerminal(false)}
          onOpenCV={() => {
            setShowCV(true);
            setShowTerminal(false);
          }}
          onOpenWorld={(openMailbox = false) => {
            setShowTerminal(false);
            setWorldOpenMailbox(Boolean(openMailbox));
            setShowWorld(true);
          }}
          safeMode={safeMode}
          onToggleSafeMode={toggleSafeMode}
        />
      )}

      {/* LAZY-LOADED 3D NETWORK CITADEL MINI-GAME */}
      {showWorld && (
        <Suspense
          fallback={
            <div className="world-loading-screen">
              INITIALIZING_NET_CITADEL_3D...
            </div>
          }
        >
          <BlackwallWorld
            onExit={() => {
              setShowWorld(false);
              setWorldOpenMailbox(false);
            }}
            onOpenCV={() => setShowCV(true)}
            soundEnabled={isPlaying}
            onToggleSound={toggleAudio}
            initialOpenMailbox={worldOpenMailbox}
            safeMode={safeMode}
            onToggleSafeMode={toggleSafeMode}
          />
        </Suspense>
      )}

      {/* TECH SPEC POPUP */}
      {showAbout && (
        <div
          className="modal-scrim"
          onClick={() => setShowAbout(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Technical specification"
        >
          <div className="terminal-overlay" onClick={(e) => e.stopPropagation()}>
            <div className="bio-terminal">
              <div className="term-head modal-top-bar">
                <span className="modal-top-title">INTERNAL_LOGS // DAMIAN_FILIPIAK // 22.04.2002</span>
                <div className="modal-top-actions">
                  <button
                    type="button"
                    className="modal-x-btn accent-action"
                    onClick={() => {
                      setShowAbout(false);
                      setShowCV(true);
                    }}
                  >
                    [ CV_PDF ]
                  </button>
                  <button
                    type="button"
                    className="modal-x-btn"
                    onClick={() => setShowAbout(false)}
                  >
                    [ CLOSE ]
                  </button>
                </div>
              </div>

              <div className="term-body spec-scroll">
                <section className="spec-block">
                  <h3 className="spec-section-title">01 // USER_BIO</h3>
                  <p className="spec-paragraph">
                    IT Engineer with hands-on experience in maintaining local production and office
                    infrastructure (~600 users, ~650 endpoints). Focused daily on server reliability,
                    LAN/VLAN stability, virtualization, and security compliance.
                  </p>
                  <p className="spec-highlight">
                    CAREER OBJECTIVE: Network Engineer / Cloud Engineer / DevOps.
                  </p>
                  <div className="spec-cipher-wrap">
                    <button
                      type="button"
                      className={`spec-cipher-btn ${eggDecoded ? 'decoded' : ''}`}
                      onClick={() => setEggDecoded((prev) => !prev)}
                      title="Hidden encrypted career signal — click to decode"
                    >
                      {eggDecoded
                        ? '✓ [ 0x44_53_4F // DECODED ]'
                        : '[ 0x44_53_4F // ENCRYPTED_NOTE ]'}
                    </button>
                    {eggDecoded && (
                      <p className="spec-egg-reveal">
                        // HIDDEN_SIGNAL: Also interested in{' '}
                        <strong>DevSecOps &amp; Cybersecurity</strong>.
                      </p>
                    )}
                  </div>
                  <p className="spec-note">
                    SIDE QUEST: Building creative interactive web interfaces like this portfolio.
                  </p>
                </section>

                <section className="spec-block">
                  <h3 className="spec-section-title">02 // WORK_EXPERIENCE</h3>
                  <div className="spec-entry">
                    <div className="spec-entry-head">
                      <span className="spec-role">JUNIOR IT SPECIALIST</span>
                      <span className="spec-date">03.2025 – PRESENT</span>
                    </div>
                    <div className="spec-org">Forvia S.A. · Wałbrzych, PL</div>
                  </div>
                  <div className="spec-rows">
                    <div className="spec-row">
                      <span className="spec-key">INFRA_OPS</span>
                      <span className="spec-val">Front/Back-office support (~600 users, ~650 endpoints)</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">NETWORKING</span>
                      <span className="spec-val">LAN/VLAN core &amp; access switches, Cisco IE → Siemens Scalance, NAT, Kepware</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">VIRTUAL_ENV</span>
                      <span className="spec-val">8× VMware ESXi hosts (SAP MII, Traceability), vSphere HA/Failover, Lenovo XClarity</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">MONITORING</span>
                      <span className="spec-val">Grafana, Checkmk, Hydra (CRIT/DOWN alerts, Security Compliance KPI &gt; 95%)</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">IAM &amp; BACKUP</span>
                      <span className="spec-val">Active Directory, SAP MII, Commvault retention &amp; LTO tape libraries</span>
                    </div>
                  </div>

                  <div className="spec-entry muted-entry">
                    <div className="spec-entry-head">
                      <span className="spec-role">JUNIOR PROCESS ENGINEER</span>
                      <span className="spec-date">06.2023 – 03.2025</span>
                    </div>
                    <div className="spec-org">Forvia S.A. · Wałbrzych, PL</div>
                  </div>
                </section>

                <section className="spec-block">
                  <h3 className="spec-section-title">03 // TECH_STACK &amp; LABS</h3>
                  <div className="spec-rows">
                    <div className="spec-row">
                      <span className="spec-key">NETWORKS</span>
                      <span className="spec-val">Cisco IOS · Siemens Scalance · LAN/VLAN · NAT/DHCP · pfSense</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">SYSTEMS</span>
                      <span className="spec-val">Windows Server · Active Directory · VMware vSphere · Lenovo XClarity · Linux CLI</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">CLOUD / IAC</span>
                      <span className="spec-val">AWS (VPC, ECS, OIDC) · Terraform · Ansible Vault · Docker · k3s · Nginx</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">TOOLS / WEB</span>
                      <span className="spec-val">Grafana · Checkmk · Prometheus · Commvault · Git · React · Vite · Three.js</span>
                    </div>
                  </div>
                </section>

                <section className="spec-block">
                  <h3 className="spec-section-title">04 // EDUCATION &amp; CERTS</h3>
                  <div className="spec-entry">
                    <div className="spec-entry-head">
                      <span className="spec-role">M.SC. COMPUTER SCIENCE</span>
                      <span className="spec-date">10.2026 – PRESENT</span>
                    </div>
                    <div className="spec-org">WSB Merito Poznań · Cloud Solutions Outsourcing</div>
                  </div>
                  <div className="spec-entry">
                    <div className="spec-entry-head">
                      <span className="spec-role">B.ENG. COMPUTER SCIENCE</span>
                      <span className="spec-date">10.2022 – 07.2026</span>
                    </div>
                    <div className="spec-org">
                      Akademia Techniczno-Artystyczna (WAB Wrocław) · Cybersecurity &amp; Computer Networks
                    </div>
                  </div>
                  <div className="spec-rows">
                    <div className="spec-row">
                      <span className="spec-key">CCNA</span>
                      <span className="spec-val">Cisco Networking Academy: Introduction to Networks (01/2025)</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">IN PROGRESS</span>
                      <span className="spec-val">AWS Solutions Architect Associate (SAA-C03) · Complete Linux Training</span>
                    </div>
                  </div>
                </section>

                <section className="spec-block">
                  <h3 className="spec-section-title">05 // CORE_PASSIONS</h3>
                  <p className="spec-note">
                    MUSIC · WEB ENGINEERING · SNOWBOARDING · ESPORTS · FOOTBALL
                  </p>
                </section>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CV PDF POPUP */}
      {showCV && (
        <div
          className="modal-scrim"
          onClick={() => setShowCV(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Curriculum Vitae"
        >
          <div className="terminal-overlay cv-overlay" onClick={(e) => e.stopPropagation()}>
            <div className="bio-terminal cv-container">
              <div className="term-head cv-head">
                <span>// CURRICULUM_VITAE</span>
                <div className="cv-controls">
                  <button
                    type="button"
                    className={cvLang === 'EN' ? 'active' : ''}
                    onClick={() => setCvLang('EN')}
                  >
                    [ EN ]
                  </button>
                  <button
                    type="button"
                    className={cvLang === 'PL' ? 'active' : ''}
                    onClick={() => setCvLang('PL')}
                  >
                    [ PL ]
                  </button>
                  <button type="button" onClick={handlePrint}>
                    [ PRINT ]
                  </button>
                  <a href={currentPdfUrl} download className="dl-btn">
                    [ DOWNLOAD ]
                  </a>
                  <button type="button" onClick={() => setShowCV(false)}>
                    [ CLOSE ]
                  </button>
                </div>
              </div>

              <div className="term-body pdf-wrapper">
                <iframe
                  src={`${currentPdfUrl}#view=FitH`}
                  title="Damian Filipiak CV"
                  className="pdf-iframe"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <Analytics />
      {showSnow && <Snowfall onDone={() => setShowSnow(false)} />}
    </div>
  );
}

export default App;
