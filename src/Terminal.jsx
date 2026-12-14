import React, { useState, useEffect, useRef, useCallback } from 'react';
import './Terminal.css';

function useCmdHistory() {
  const [history, setHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('nettk_terminal_history');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (parsed.expires && Date.now() > parsed.expires) return [];
      return parsed.value || [];
    } catch {
      return [];
    }
  });

  const save = useCallback((updater) => {
    setHistory((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(
          'nettk_terminal_history',
          JSON.stringify({
            value: next,
            expires: Date.now() + 30 * 24 * 60 * 60 * 1000,
          })
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return [history, save];
}

const COMMANDS = {
  help: () => ({
    type: 'list',
    lines: [
      { text: '// AVAILABLE COMMANDS', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'neofetch     → system & engineer profile card', cls: 'cyan' },
      { text: 'about        → info about me', cls: '' },
      { text: 'skills       → tech stack & cloud tools', cls: '' },
      { text: 'projects     → AWS & homelab projects', cls: '' },
      { text: 'experience   → work history @ Forvia', cls: '' },
      { text: 'education    → academic background', cls: '' },
      { text: 'certs        → certificates & courses', cls: '' },
      { text: 'contact      → how to reach me', cls: '' },
      { text: 'cv           → open CV PDF modal', cls: '' },
      { text: 'play         → launch 3D NET_CITADEL mini-game', cls: 'magenta' },
      { text: 'mail         → open 3D Mailbox & SMTP protocol tracer', cls: 'magenta' },
      { text: 'safe         → toggle anti-flicker / epilepsy safe mode', cls: 'cyan' },
      { text: 'ping         → test connection latency', cls: '' },
      { text: 'hire me      → initiate direct message', cls: 'magenta' },
      { text: 'whoami / ls  → identify user / list dirs', cls: '' },
      { text: 'clear / exit → clear or close terminal', cls: '' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: '// tip: click any command chip below or press TAB', cls: 'dim' },
    ],
  }),

  neofetch: () => ({
    type: 'list',
    lines: [
      { text: '   ▄▄▄▄▄  ▄▄   ▄▄   DAMIAN@CORE_v3.0', cls: 'cyan' },
      { text: '  ██   ██ ███ ███   ──────────────────────────────', cls: 'cyan' },
      { text: '  ██   ██ ██ █ ██   ROLE     IT Engineer · Net & Cyber', cls: '' },
      { text: '  ██▄▄▄██ ██   ██   COMPANY  Forvia S.A. (Wałbrzych)', cls: '' },
      { text: '  ██   ██ ██   ██   CLUSTER  8× VMware ESXi · 600+ Users', cls: '' },
      { text: '   ▀▀▀▀▀  ▀▀   ▀▀   NETWORK  Cisco IOS → Siemens Scalance', cls: '' },
      { text: '   [ FIREWALL  ]    CLOUD    AWS · Terraform · Ansible', cls: 'magenta' },
      { text: '   [ CYBER_OS  ]    CERTS    CCNA · AWS SAA-C03 (WIP)', cls: 'cyan' },
      { text: '                    STATUS   Open to Network / Cloud / DevOps', cls: 'magenta' },
    ],
  }),

  about: () => ({
    type: 'list',
    lines: [
      { text: '// INTERNAL_LOGS // DAMIAN_FILIPIAK', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'Junior IT Specialist @ Forvia S.A., Wałbrzych PL', cls: '' },
      { text: 'Maintaining production & office IT infrastructure (~600 users).', cls: '' },
      { text: 'Daily work: LAN/VLAN, 8× ESXi, AD, Commvault, Grafana, Checkmk.', cls: '' },
      { text: 'Goal: Network Engineer / Cloud / DevOps.', cls: 'cyan' },
      { text: '', cls: '' },
      { text: 'Passions: music, snowboarding, web engineering, esports, football.', cls: 'magenta' },
    ],
  }),

  skills: () => ({
    type: 'list',
    lines: [
      { text: '// TECH_STACK // LOADED', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'NETWORKS     Cisco IOS · Siemens Scalance · VLAN · NAT · DHCP · pfSense', cls: 'cyan' },
      { text: 'VIRTUALISE   VMware vSphere (8× ESXi) · Lenovo XClarity · HA/Failover', cls: 'magenta' },
      { text: 'SYSTEMS      Windows Server · Active Directory · SAP MII · Linux CLI', cls: '' },
      { text: 'CLOUD / IAC  AWS (VPC/ECS/OIDC) · Terraform · Ansible Vault · Docker · k3s', cls: 'cyan' },
      { text: 'MONITORING   Grafana · Checkmk · Prometheus · Hydra (KPI > 95%)', cls: 'magenta' },
      { text: 'BACKUP       Commvault · LTO Tape Libraries', cls: '' },
      { text: 'WEB          HTML · CSS · JavaScript · React · Vite · Three.js', cls: 'cyan' },
    ],
  }),

  projects: () => ({
    type: 'list',
    lines: [
      { text: '// PROJECTS_&_LABS', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: '01. AWS Cloud Infrastructure & GitOps (Lab/PoC)', cls: 'cyan' },
      { text: '    → Terraform VPC/ECS/VPN, AWS OIDC, Ansible Vault, Samba4 AD DC', cls: '' },
      { text: '02. Homelab & Local Infrastructure', cls: 'cyan' },
      { text: '    → pfSense firewall, VLAN segmentation, AD GPO/RBAC, Docker/k3s, Grafana', cls: '' },
    ],
  }),

  experience: () => ({
    type: 'list',
    lines: [
      { text: '// WORK_HISTORY', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'Junior IT Specialist · Forvia S.A. (03.2025 – present)', cls: 'cyan' },
      { text: '→ Local IT infrastructure support (~600 users, ~650 endpoints)', cls: '' },
      { text: '→ Network/server monitoring (Hydra + Grafana + Checkmk, KPI > 95%)', cls: '' },
      { text: '→ 8× VMware ESXi hosts, vSphere HA/Failover, Lenovo XClarity', cls: '' },
      { text: '→ LAN/VLAN migration: Cisco IE → Siemens Scalance', cls: '' },
      { text: '→ Active Directory, SAP MII, Commvault + LTO tape libraries', cls: '' },
      { text: '', cls: '' },
      { text: 'Junior Process Engineer · Forvia S.A. (06.2023 – 03.2025)', cls: 'magenta' },
    ],
  }),

  education: () => ({
    type: 'list',
    lines: [
      { text: '// EDUCATION_MODULE', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'Master’s Studies · Computer Science', cls: 'cyan' },
      { text: 'Cloud Solutions Outsourcing · WSB Merito Poznań (10.2026 – present)', cls: '' },
      { text: '', cls: '' },
      { text: 'Bachelor of Engineering · Computer Science', cls: 'cyan' },
      { text: 'Cybersecurity & Computer Networks', cls: '' },
      { text: 'Akademia Techniczno-Artystyczna (WAB Wrocław) · 10.2022 – 07.2026', cls: 'dim' },
    ],
  }),

  certs: () => ({
    type: 'list',
    lines: [
      { text: '// CERTIFICATES_&_COURSES', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: '[ 01/2025 ] Cisco Networking Academy: CCNA — Introduction to Networks', cls: 'cyan' },
      { text: '[ WIP     ] AWS Certified Solutions Architect Associate (SAA-C03)', cls: 'magenta' },
      { text: '[ WIP     ] Complete Linux Training Course (Udemy)', cls: 'magenta' },
    ],
  }),

  contact: () => ({
    type: 'list',
    lines: [
      { text: '// CONTACT_MODULE // ONLINE', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: '✉  damian.filipiak02@gmail.com', cls: '' },
      { text: '☎  +48 780 127 927', cls: '' },
      { text: '⌥  github.com/damianfilipiak', cls: 'cyan' },
      { text: '⌗  linkedin.com/in/damian-filipiak-556690246', cls: 'magenta' },
    ],
  }),

  whoami: () => ({
    type: 'list',
    lines: [
      { text: 'DAMIAN_FILIPIAK', cls: 'cyan' },
      { text: 'ROLE    → B.Eng Computer Science, Junior IT Specialist', cls: '' },
      { text: 'COMPANY → Forvia S.A.', cls: '' },
      { text: 'LOC     → Wałbrzych, PL', cls: '' },
      { text: 'STATUS  → open to Network / Cloud / DevOps opportunities', cls: 'magenta' },
    ],
  }),

  ping: () => ({
    type: 'list',
    lines: [
      { text: 'PING damianfilipiak.vercel.app', cls: 'dim' },
      { text: 'Reply: bytes=64 time=1ms TTL=64', cls: 'cyan' },
      { text: 'Reply: bytes=64 time=1ms TTL=64', cls: 'cyan' },
      { text: 'Reply: bytes=64 time=2ms TTL=64', cls: 'cyan' },
      { text: 'Reply: bytes=64 time=1ms TTL=64', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'Packets: Sent=4 Received=4 Lost=0 (0% loss)', cls: '' },
      { text: 'min=1ms avg=1ms max=2ms', cls: 'magenta' },
    ],
  }),

  ls: () => ({
    type: 'list',
    lines: [
      { text: 'total 6 entries', cls: 'dim' },
      { text: 'drwxr-xr-x  projects/', cls: 'cyan' },
      { text: 'drwxr-xr-x  skills/', cls: 'cyan' },
      { text: 'drwxr-xr-x  experience/', cls: 'cyan' },
      { text: 'drwxr-xr-x  education/', cls: 'cyan' },
      { text: 'drwxr-xr-x  contact/', cls: 'cyan' },
      { text: '-r--------  .classified.enc   [HINT: run `decrypt` or `cat .classified.enc`]', cls: 'magenta' },
    ],
  }),

  cv: () => ({ type: 'cv' }),
  play: () => ({ type: 'play' }),
  explore: () => ({ type: 'play' }),
  mail: () => ({ type: 'mail' }),
  smtp: () => ({ type: 'mail' }),
  decrypt: () => ({
    type: 'list',
    lines: [
      { text: '// DECRYPTING .classified.enc...', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
      { text: 'EASTER_EGG_UNLOCKED // HIDDEN CAREER TRACK', cls: 'magenta' },
      { text: 'Public CV: Network Engineer · Cloud · DevOps.', cls: '' },
      { text: 'Hidden signal: Also interested in DevSecOps & Cybersecurity.', cls: 'cyan' },
      { text: '──────────────────────────────────────────', cls: 'dim' },
    ],
  }),
  'cat .classified.enc': () => COMMANDS.decrypt(),
  'cat classified': () => COMMANDS.decrypt(),
  devsecops: () => COMMANDS.decrypt(),
  cybersec: () => COMMANDS.decrypt(),
  safe: () => ({ type: 'safe' }),
  safemode: () => ({ type: 'safe' }),

  'sudo rm -rf /': () => ({
    type: 'list',
    lines: [
      { text: 'sudo: nice try.', cls: 'magenta' },
      { text: 'this system is not yours.', cls: 'dim' },
    ],
  }),

  'cd ..': () => ({
    type: 'list',
    lines: [{ text: "you can't escape. you're already home.", cls: 'magenta' }],
  }),

  'cd /': () => ({
    type: 'list',
    lines: [{ text: 'you are already at root.', cls: 'dim' }],
  }),

  pwd: () => ({
    type: 'list',
    lines: [{ text: '/home/damian/portfolio', cls: 'cyan' }],
  }),

  uname: () => ({
    type: 'list',
    lines: [{ text: 'CORE_v3.0 // DAMIAN_FILIPIAK_OS // SEC_KERNEL', cls: 'cyan' }],
  }),

  'hire me': () => ({ type: 'hire' }),
  hireme: () => ({ type: 'hire' }),
  exit: () => ({ type: 'exit' }),
  quit: () => ({ type: 'exit' }),
  close: () => ({ type: 'exit' }),
  clear: () => ({ type: 'clear' }),
  cls: () => ({ type: 'clear' }),
  '': () => ({ type: 'empty' }),
};

const QUICK_CHIPS = [
  'help',
  'play',
  'mail',
  'neofetch',
  'about',
  'skills',
  'projects',
  'experience',
  'certs',
  'ls',
  'ping',
  'hire me',
];

function HireProtocol({ onDone }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  const handleKeyDown = async (e) => {
    if (e.key === 'Escape') {
      onDone();
      return;
    }

    if (e.key === 'Enter') {
      if (step === 'email') {
        if (!email.includes('@')) {
          setStatus('Invalid email format. Try again.');
          return;
        }
        setStatus('');
        setStep('message');
      } else if (step === 'message') {
        if (message.trim().length < 2) return;
        setStep('sending');

        try {
          const res = await fetch('https://formspree.io/f/xeelqkrz', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              email,
              message,
              _gotcha: '',
              _subject: 'Wiadomość z Terminala (Hire Me)',
            }),
          });

          if (res.ok) {
            setStatus('Transmission successful. I will contact you soon.');
          } else {
            setStatus('Transmission failed. Server rejected the request.');
          }
        } catch {
          setStatus('Network error. Transmission failed.');
        }

        setStep('done');
        setTimeout(() => onDone(), 3000);
      }
    }
  };

  return (
    <div className="term-hire-module">
      <div className="term-line" style={{ color: '#ff4764' }}>
        // INITIATING SECURE HIRE PROTOCOL...
      </div>
      <div className="term-line t-dim">Press ESC to abort.</div>
      <br />

      {step !== 'email' && (
        <div className="term-inputline">
          <span className="term-prompt">recruiter_email:~$</span>
          <span className="term-inputecho">{email}</span>
        </div>
      )}

      {step === 'email' && (
        <div className="term-inputline">
          <span className="term-prompt">enter_your_email:~$</span>
          <input
            ref={inputRef}
            className="term-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="term-cursor" />
        </div>
      )}

      {(step === 'sending' || step === 'done') && (
        <div className="term-inputline">
          <span className="term-prompt">message_content:~$</span>
          <span className="term-inputecho">{message}</span>
        </div>
      )}

      {step === 'message' && (
        <div className="term-inputline">
          <span className="term-prompt">message_content:~$</span>
          <input
            ref={inputRef}
            className="term-input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="term-cursor" />
        </div>
      )}

      {status && (
        <div
          className="term-line"
          style={{ color: step === 'done' ? '#38e8ff' : '#ff4466' }}
        >
          {status}
        </div>
      )}
      {step === 'sending' && (
        <div className="term-line" style={{ color: '#ff4764' }}>
          Encrypting and routing package...
        </div>
      )}
    </div>
  );
}

export default function Terminal({
  onClose,
  onOpenCV,
  onOpenWorld,
  safeMode = false,
  onToggleSafeMode,
}) {
  const [history, setHistory] = useState([
    {
      type: 'output',
      lines: [
        { text: 'CORE_v3.0 // DAMIAN_FILIPIAK_TERMINAL', cls: 'cyan' },
        { text: 'Type `help` or click any command chip below.', cls: 'dim' },
        { text: '──────────────────────────────────────────', cls: 'dim' },
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useCmdHistory();
  const [cmdIndex, setCmdIndex] = useState(-1);
  const [specialOutput, setSpecialOutput] = useState(null);
  const inputRef = useRef(null);
  const bottomRef = useRef(null);
  const konamiRef = useRef([]);

  useEffect(() => {
    const KONAMI = [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'b',
      'a',
    ];
    const handler = (e) => {
      konamiRef.current = [...konamiRef.current, e.key].slice(-10);
      if (konamiRef.current.join(',') === KONAMI.join(',')) {
        setHistory((prev) => [
          ...prev,
          { type: 'input', text: '// KONAMI CODE DETECTED' },
          {
            type: 'output',
            lines: [
              { text: 'CHEAT CODE ACTIVATED // ↑↑↓↓←→←→BA', cls: 'cyan' },
              { text: 'You found the secret. Only respect.', cls: 'dim' },
              { text: '// now go hire me', cls: 'magenta' },
            ],
          },
        ]);
        konamiRef.current = [];
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [history, specialOutput]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const runCommand = useCallback(
    (raw) => {
      const cmd = raw.trim().toLowerCase();
      setCmdHistory((prev) => (cmd ? [raw, ...prev].slice(0, 50) : prev));
      setCmdIndex(-1);

      setHistory((prev) => [...prev, { type: 'input', text: raw || ' ' }]);
      if (!cmd) return;

      const handler = COMMANDS[cmd];
      if (!handler) {
        setHistory((prev) => [
          ...prev,
          {
            type: 'output',
            lines: [{ text: `command not found: ${cmd}. Type \`help\`.`, cls: 'err' }],
          },
        ]);
        return;
      }

      const result = handler();

      if (result.type === 'exit') {
        handleClose();
        return;
      }

      if (result.type === 'cv') {
        onOpenCV();
        return;
      }

      if (result.type === 'play') {
        if (onOpenWorld) onOpenWorld(false);
        return;
      }

      if (result.type === 'mail') {
        if (onOpenWorld) onOpenWorld(true);
        return;
      }

      if (result.type === 'safe') {
        if (onToggleSafeMode) onToggleSafeMode();
        setHistory((prev) => [
          ...prev,
          {
            type: 'output',
            lines: [
              {
                text: safeMode
                  ? '// SAFE_MODE DISABLED // FULL VISUAL EFFECTS RESTORED'
                  : '// SAFE_MODE ENABLED // FLICKER, GLITCH & STROBE EFFECTS DISABLED',
                cls: 'cyan',
              },
            ],
          },
        ]);
        return;
      }

      if (result.type === 'clear') {
        setHistory([]);
        return;
      }

      if (result.type === 'empty') return;

      if (result.type === 'hire') {
        setSpecialOutput(result.type);
        return;
      }

      setHistory((prev) => [...prev, { type: 'output', lines: result.lines }]);
    },
    [handleClose, onOpenCV, onOpenWorld, onToggleSafeMode, safeMode, setCmdHistory]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const newIndex = Math.min(cmdIndex + 1, cmdHistory.length - 1);
      setCmdIndex(newIndex);
      setInput(cmdHistory[newIndex] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const newIndex = Math.max(cmdIndex - 1, -1);
      setCmdIndex(newIndex);
      setInput(cmdIndex <= 0 ? '' : cmdHistory[newIndex] || '');
    } else if (e.key === 'Escape') {
      handleClose();
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setHistory([]);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const partial = input.toLowerCase();
      const match = Object.keys(COMMANDS).find(
        (k) => k.startsWith(partial) && k !== partial && k !== ''
      );
      if (match) setInput(match);
    }
  };

  const specialDone = useCallback(() => {
    setSpecialOutput(null);
    setHistory((prev) => [
      ...prev,
      {
        type: 'output',
        lines: [{ text: '// sequence complete', cls: 'dim' }],
      },
    ]);
    window.setTimeout(() => inputRef.current?.focus(), 40);
  }, []);

  const clsMap = {
    cyan: '#ff526b',
    magenta: '#ff964f',
    dim: '#9a7a80',
    err: '#ff1738',
    default: '#ece6e7',
    '': '#ece6e7',
  };

  const promptText = 'damian@core-sec:~$';

  return (
    <div
      className="term-backdrop term-blackwall"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Console"
    >
      <div className="term-window" onClick={(e) => e.stopPropagation()}>
        <div className="term-titlebar">
          <span className="term-title">SEC_CONSOLE // DAMIAN_FILIPIAK_OS</span>
          <div className="term-titlebar-right">
            <span className="term-hint">ESC to close · TAB autocomplete · ↑↓ history</span>
            <button type="button" className="term-closebtn" onClick={handleClose}>
              [ CLOSE ]
            </button>
          </div>
        </div>

        <div className="term-output" onClick={() => inputRef.current?.focus()}>
          {history.map((entry, i) => (
            <div key={i} className="term-entry">
              {entry.type === 'input' && (
                <div className="term-inputline">
                  <span className="term-prompt">{promptText}</span>
                  <span className="term-inputecho">{entry.text}</span>
                </div>
              )}
              {entry.type === 'output' &&
                entry.lines.map((line, j) => (
                  <div
                    key={j}
                    className="term-line"
                    style={{ color: clsMap[line.cls] || '#e6e6e6' }}
                  >
                    {line.text || '\u00A0'}
                  </div>
                ))}
            </div>
          ))}

          {specialOutput === 'hire' && <HireProtocol onDone={specialDone} />}

          {!specialOutput && (
            <div className="term-inputline">
              <span className="term-prompt">{promptText}</span>
              <input
                ref={inputRef}
                className="term-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                aria-label="Terminal input"
              />
              <span className="term-cursor" />
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {!specialOutput && (
          <div className="term-chips">
            {QUICK_CHIPS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="term-chip"
                onClick={() => {
                  runCommand(cmd);
                  inputRef.current?.focus();
                }}
              >
                {cmd}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
