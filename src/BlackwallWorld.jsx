import React, { useEffect, useMemo, useRef, useState, useCallback, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import MailProtocolTrace from './MailProtocolTrace';
import './BlackwallWorld.css';

const MAILBOX_POS = [4.6, 0, -1.8];
const MAILBOX_ROT_Y = -Math.PI * 0.25;
const MONUMENT_POS = [0, 0, -9];

/* ============================================================================
   6 INTERACTIVE DATA SHRINES ALONG THE CYBER-BRIDGE & CITADEL PLAZA
   ============================================================================ */
const DATA_NODES = [
  {
    id: 'bio',
    code: 'NODE_01',
    title: 'USER_BIO',
    subtitle: 'DAMIAN FILIPIAK // IT ENGINEER',
    position: [-4.6, 0, 10],
    rotationY: Math.PI * 0.34,
    lines: [
      'Junior IT Specialist @ Forvia S.A. (Wałbrzych, PL).',
      'Maintaining production & office IT infrastructure (~600 users, ~650 endpoints).',
      'Daily focus: LAN/VLAN stability, VMware virtualization, backups & security compliance.',
      'Target roles: Network Engineer · Cloud Engineer · DevOps.',
    ],
    tags: ['WAŁBRZYCH_PL', 'CYBERSECURITY', 'NETWORKS', 'DEVOPS'],
  },
  {
    id: 'experience',
    code: 'NODE_02',
    title: 'EXPERIENCE',
    subtitle: 'FORVIA S.A. // 03.2025 – PRESENT',
    position: [4.6, 0, 6],
    rotationY: -Math.PI * 0.34,
    lines: [
      '• 8× VMware ESXi hosts (SAP MII, Traceability) + HA/Failover & Lenovo XClarity.',
      '• 2 core + access switches: LAN/VLAN migration Cisco IE → Siemens Scalance.',
      '• Global security compliance KPI > 95% (AD, AV, WDE, RSE, Patch Management).',
      '• Monitoring & backups: Grafana, Checkmk, Hydra, Commvault + LTO tape libraries.',
      '• Prev: Junior Process Engineer @ Forvia S.A. (06.2023 – 03.2025).',
    ],
    tags: ['8× ESXI', '600+ USERS', 'KPI > 95%', 'CISCO → SCALANCE'],
  },
  {
    id: 'stack',
    code: 'NODE_03',
    title: 'TECH_STACK',
    subtitle: 'INFRASTRUCTURE · CLOUD · WEB',
    position: [-8.2, 0, -4],
    rotationY: Math.PI * 0.3,
    lines: [
      'NETWORKS: Cisco IOS · Siemens Scalance · LAN/VLAN · NAT/DHCP · pfSense',
      'SYSTEMS:  Windows Server · Active Directory · VMware vSphere · Linux CLI',
      'CLOUD/IAC: AWS (VPC/ECS/OIDC) · Terraform · Ansible Vault · Docker · k3s',
      'OBSERVABILITY: Grafana · Checkmk · Prometheus · Commvault · Git · React',
    ],
    tags: ['CISCO IOS', 'VMWARE', 'TERRAFORM', 'DOCKER / K3S'],
  },
  {
    id: 'labs',
    code: 'NODE_04',
    title: 'CLOUD_&_LABS',
    subtitle: 'AWS GITOPS · HOMELAB',
    position: [8.2, 0, -4],
    rotationY: -Math.PI * 0.3,
    lines: [
      'AWS Cloud & GitOps (PoC): Terraform VPC/NAT/ECS/VPN, AWS OIDC, Ansible Vault, Samba4 AD DC.',
      'Local Homelab: pfSense multi-VLAN segmentation, AD (GPO/RBAC), Docker/k3s, Prometheus + Grafana.',
    ],
    tags: ['AWS VPC', 'OIDC', 'ANSIBLE', 'PFSENSE'],
  },
  {
    id: 'education',
    code: 'NODE_05',
    title: 'EDU_&_CERTS',
    subtitle: 'M.SC. · B.ENG. · CISCO CCNA',
    position: [-6.4, 0, -15],
    rotationY: Math.PI * 0.2,
    lines: [
      'M.Sc. Computer Science — WSB Merito Poznań (10.2026 – present) · Cloud Solutions Outsourcing.',
      'B.Eng. Computer Science — Akademia Techniczno-Artystyczna WAB Wrocław (2022 – 2026) · Cybersecurity & Networks.',
      'Certs: Cisco CCNA Intro to Networks (01/2025) · AWS SAA-C03 (in progress) · Complete Linux (in progress).',
    ],
    tags: ['CCNA', 'AWS SAA-C03', 'M.SC. CLOUD', 'B.ENG. CYBER'],
  },
  {
    id: 'contact',
    code: 'NODE_06',
    title: 'UPLINK_&_CV',
    subtitle: 'DIRECT CONTACT // DOWNLOAD CV',
    position: [6.4, 0, -15],
    rotationY: -Math.PI * 0.2,
    lines: [
      'EMAIL:    damian.filipiak02@gmail.com',
      'PHONE:    +48 780 127 927',
      'GITHUB:   github.com/damianfilipiak',
      'LINKEDIN: linkedin.com/in/damian-filipiak-556690246',
    ],
    tags: ['OPEN TO ROLES', 'EN / PL CV', 'GITHUB'],
    hasCvAction: true,
  },
];

/* ============================================================================
   5 COLLECTIBLE ENCRYPTED DATA SHARDS AROUND THE MAP
   ============================================================================ */
const DATA_SHARDS = [
  { id: 'shard_1', pos: [0, 1.35, 11.5], color: '#38e8ff' },
  { id: 'shard_2', pos: [-9.2, 1.45, 0.5], color: '#ff9d3b' },
  { id: 'shard_3', pos: [9.2, 1.45, 0.5], color: '#38e8ff' },
  { id: 'shard_4', pos: [0, 1.5, -14.2], color: '#ff3a4c' },
  { id: 'shard_5', pos: [0, 1.55, -20.5], color: '#ffaa44' },
];

/* ============================================================================
   RETRO PS1 WEB AUDIO CHIME (only plays if soundEnabled is true)
   ============================================================================ */
function playRetroBlip(type = 'shard') {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'shard' ? 'triangle' : 'sawtooth';

    if (type === 'shard') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.07);
      osc.frequency.setValueAtTime(1046.5, now + 0.14);
    } else {
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
    }

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
    window.setTimeout(() => ctx.close().catch(() => {}), 400);
  } catch {
    // Ignore audio errors
  }
}

/* ============================================================================
   PROCEDURAL 64×64 PS1 BITMAP TEXTURES (NearestFilter — authentic 1998 3D!)
   ============================================================================ */
function makePixelTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createBridgeFloorTexture() {
  return makePixelTexture(
    64,
    (ctx, s) => {
      ctx.fillStyle = '#141726';
      ctx.fillRect(0, 0, s, s);

      for (let y = 0; y < s; y += 2) {
        for (let x = 0; x < s; x += 2) {
          const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const v = n - Math.floor(n);
          if (v > 0.72) {
            ctx.fillStyle = '#20263b';
            ctx.fillRect(x, y, 2, 2);
          } else if (v < 0.2) {
            ctx.fillStyle = '#0c0e18';
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }

      ctx.fillStyle = '#090a12';
      ctx.fillRect(0, 0, s, 2);
      ctx.fillRect(0, s / 2, s, 2);
      ctx.fillRect(0, 0, 2, s);
      ctx.fillRect(s / 2, 0, 2, s);

      ctx.fillStyle = '#1b5066';
      ctx.fillRect(30, 0, 4, s);
      ctx.fillStyle = '#38d9ff';
      ctx.fillRect(31, 6, 2, 12);
      ctx.fillRect(31, 38, 2, 14);

      ctx.fillStyle = '#a81c30';
      ctx.fillRect(4, 4, 2, 2);
      ctx.fillRect(s - 6, 4, 2, 2);
      ctx.fillRect(4, s / 2 + 4, 2, 2);
      ctx.fillRect(s - 6, s / 2 + 4, 2, 2);
    },
    6,
    18
  );
}

function createServerRackTexture() {
  return makePixelTexture(
    64,
    (ctx, s) => {
      ctx.fillStyle = '#111320';
      ctx.fillRect(0, 0, s, s);

      for (let y = 2; y < s; y += 8) {
        ctx.fillStyle = '#1d2236';
        ctx.fillRect(3, y, s - 6, 6);
        ctx.fillStyle = '#0a0b14';
        ctx.fillRect(5, y + 1, s - 10, 4);

        ctx.fillStyle = '#2b324d';
        for (let vx = 7; vx < 34; vx += 4) {
          ctx.fillRect(vx, y + 2, 2, 2);
        }

        const seed = (y * 17) % 11;
        ctx.fillStyle = seed < 4 ? '#ff2a3c' : seed < 7 ? '#ff8c2b' : '#2be3ff';
        ctx.fillRect(42, y + 2, 3, 2);
        ctx.fillStyle = seed % 2 === 0 ? '#ff2a3c' : '#264259';
        ctx.fillRect(48, y + 2, 3, 2);
        ctx.fillStyle = seed > 5 ? '#38f0ff' : '#3a1420';
        ctx.fillRect(54, y + 2, 3, 2);
      }

      ctx.fillStyle = '#2a3047';
      ctx.fillRect(0, 0, 2, s);
      ctx.fillRect(s - 2, 0, 2, s);
    },
    1,
    3
  );
}

function createCyberStoneTexture() {
  return makePixelTexture(
    64,
    (ctx, s) => {
      ctx.fillStyle = '#161524';
      ctx.fillRect(0, 0, s, s);

      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        const offset = (row % 2) * 16;
        for (let col = -1; col < 3; col++) {
          const x = col * 32 + offset;
          const shade = ((row * 7 + col * 13) & 3) * 5;
          ctx.fillStyle = `rgb(${24 + shade}, ${24 + shade}, ${39 + shade})`;
          ctx.fillRect(x + 1, y + 1, 30, 14);
          ctx.fillStyle = '#0d0c16';
          ctx.fillRect(x + 6, y + 5, 2, 2);
          ctx.fillRect(x + 19, y + 10, 2, 2);
          ctx.fillStyle = '#2d314d';
          ctx.fillRect(x + 2, y + 2, 28, 1);
        }
      }

      ctx.fillStyle = '#33204a';
      ctx.fillRect(10, 15, 14, 2);
      ctx.fillRect(38, 47, 16, 2);
    },
    2,
    4
  );
}

function createNeonSignTexture(label, accent = '#ff2a3c') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0a0710';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 122, 42);
  ctx.fillStyle = accent;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 64, 31);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function createMailboxFrontTexture() {
  return makePixelTexture(
    64,
    (ctx, s) => {
      ctx.fillStyle = '#12101d';
      ctx.fillRect(0, 0, s, s);

      // Amber steel frame
      ctx.strokeStyle = '#ffaa44';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, s - 6, s - 6);

      // Glowing mail drop slot near top
      ctx.fillStyle = '#06040a';
      ctx.fillRect(10, 10, s - 20, 7);
      ctx.fillStyle = '#ffcf4d';
      ctx.fillRect(12, 12, s - 24, 3);

      // Pixel-art envelope icon in center
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 24, 36, 22);
      ctx.beginPath();
      ctx.moveTo(14, 24);
      ctx.lineTo(32, 36);
      ctx.lineTo(50, 24);
      ctx.stroke();

      // Tiny LED status bar at bottom
      ctx.fillStyle = '#ff2438';
      ctx.fillRect(14, 52, 10, 4);
      ctx.fillStyle = '#ffaa44';
      ctx.fillRect(27, 52, 10, 4);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(40, 52, 10, 4);
    },
    1,
    1
  );
}

function createBinarySkyBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 256);

  ctx.font = 'bold 16px monospace';
  for (let row = 0; row < 14; row++) {
    let str = '';
    for (let c = 0; c < 10; c++) {
      str += ((row * 7 + c * 13) % 3 === 0 ? '1' : '0') + ' ';
    }
    ctx.fillStyle =
      row % 4 === 0
        ? 'rgba(255, 68, 88, 0.72)'
        : row % 3 === 0
        ? 'rgba(56, 232, 255, 0.45)'
        : 'rgba(180, 75, 105, 0.35)';
    ctx.fillText(str, 6, 18 + row * 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMonolithTexture(node, breached) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = breached ? '#18050b' : '#0b0a14';
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = breached ? 'rgba(255, 85, 55, 0.1)' : 'rgba(56, 217, 255, 0.06)';
  for (let y = 0; y < 640; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = breached ? '#ff5733' : '#ff2042';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 616);

  ctx.fillStyle = breached ? '#ff2a3c' : 'rgba(255, 32, 66, 0.25)';
  ctx.fillRect(28, 30, 456, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`${node.code} // ${breached ? 'SYNCED' : '01_LOCKED'}`, 44, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(node.title, 32, 152);

  ctx.fillStyle = breached ? '#ff9d5c' : '#4ce6ff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(node.subtitle.slice(0, 34), 32, 194);

  ctx.fillStyle = '#ff2a3c';
  ctx.fillRect(32, 214, 448, 4);

  ctx.fillStyle = '#ede6e8';
  ctx.font = '19px monospace';
  let y = 258;
  node.lines.slice(0, 4).forEach((line) => {
    const words = line.split(' ');
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const test = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > 442) {
        ctx.fillText(current, 32, y);
        y += 28;
        current = words[i];
        if (y > 530) break;
      } else {
        current = test;
      }
    }
    if (current && y <= 530) {
      ctx.fillText(current, 32, y);
      y += 38;
    }
  });

  ctx.fillStyle = breached ? '#ffaa66' : '#859ab0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(breached ? '[ DATA_EXTRACTED ✓ ]' : '[ WALK UP TO ACCESS ]', 32, 594);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
   SHADER: COLOSSAL FIERY BLACKWALL ECLIPSE & CITADEL SKY
   ============================================================================ */
const SKY_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = `
  uniform float uTime;
  uniform float uSafeMode;
  varying vec2 vUv;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv = floor(vUv * vec2(260.0, 150.0)) / vec2(260.0, 150.0);

    vec3 skyTop = vec3(0.04, 0.03, 0.11);
    vec3 skyMid = vec3(0.09, 0.04, 0.16);
    vec3 skyHorizon = vec3(0.24, 0.03, 0.08);
    vec3 col = mix(skyHorizon, skyMid, smoothstep(0.05, 0.45, uv.y));
    col = mix(col, skyTop, smoothstep(0.45, 0.92, uv.y));

    float cloud = noise(vec2(uv.x * 6.0 + uTime * 0.02, uv.y * 4.5)) * 0.65
                + noise(vec2(uv.x * 13.0 - uTime * 0.03, uv.y * 9.0)) * 0.35;
    col += vec3(0.11, 0.03, 0.16) * smoothstep(0.45, 0.82, cloud) * (1.0 - uv.y * 0.4);

    vec2 sunCenter = vec2(0.5, 0.42);
    vec2 aspectUv = vec2((uv.x - sunCenter.x) * 1.9, uv.y - sunCenter.y);
    float dist = length(aspectUv);

    float flareNoise = noise(aspectUv * 10.0 + vec2(0.0, -uTime * 0.45));
    float corona = exp(-dist * 3.8) * (0.8 + flareNoise * 0.6);
    float ring = smoothstep(0.27, 0.21, dist) * smoothstep(0.11, 0.19, dist);
    float core = smoothstep(0.16, 0.05, dist);

    vec2 voxel = floor(uv * vec2(130.0, 65.0));
    float vRand = hash21(voxel + floor(uTime * 4.0) * 0.13);
    float pixelTear = step(0.76, vRand) * smoothstep(0.38, 0.14, dist) * (1.0 - uSafeMode);

    vec3 crimson = vec3(0.95, 0.08, 0.16);
    vec3 fieryAmber = vec3(1.0, 0.42, 0.12);
    vec3 hotCore = vec3(1.0, 0.85, 0.55);

    col += crimson * corona * 1.15;
    col += fieryAmber * ring * (0.95 + flareNoise * 0.6);
    col += mix(fieryAmber, hotCore, 0.6) * core * 1.25;
    col += crimson * pixelTear * 0.85;

    vec2 starCell = floor(vUv * vec2(220.0, 120.0));
    float star = step(0.992, hash21(starCell)) * smoothstep(0.32, 0.68, uv.y);
    float twinkle = mix(0.65 + 0.35 * sin(uTime * 3.0 + starCell.x * 4.0), 0.85, uSafeMode);
    col += mix(vec3(0.55, 0.88, 1.0), vec3(1.0, 0.8, 0.9), hash21(starCell + 5.0)) * star * twinkle;

    col = floor(col * 28.0) / 28.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ============================================================================
   CENTRAL LANDMARK: DAMIAN'S 3D SNOWBOARD STATUE MONUMENT + HIDDEN EASTER EGG
   ============================================================================ */
function SnowboardMonumentModel({ safeMode, onInspect }) {
  const { scene } = useGLTF('/snowboard.glb');
  const groupRef = useRef(null);

  const { clonedScene, norm } = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    return {
      clonedScene: clone,
      norm: { center, minY: box.min.y, maxDim },
    };
  }, [scene]);

  useEffect(() => {
    const holoMat = new THREE.MeshStandardMaterial({
      color: '#2b0710',
      emissive: '#ff1f3d',
      emissiveIntensity: 0.72,
      roughness: 0.5,
      metalness: 0.25,
      flatShading: true,
    });

    clonedScene.traverse((child) => {
      if (child.isMesh) {
        child.material = holoMat;
      }
    });

    return () => {
      holoMat.dispose();
    };
  }, [clonedScene]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    groupRef.current.rotation.y += dt * (safeMode ? 0.14 : 0.45);
    if (!safeMode) {
      groupRef.current.position.y = 0.82 + Math.sin(state.clock.elapsedTime * 1.6) * 0.07;
    } else {
      groupRef.current.position.y = 0.82;
    }
  });

  const targetHeight = 2.85;
  const scale = targetHeight / norm.maxDim;

  return (
    <group
      ref={groupRef}
      position={[0, 0.82, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onInspect();
      }}
    >
      <primitive
        object={clonedScene}
        scale={scale}
        position={[
          -norm.center.x * scale,
          -norm.minY * scale,
          -norm.center.z * scale,
        ]}
      />
    </group>
  );
}

function CentralCoreMonument({ stoneTex, safeMode, onInspectSecret }) {
  const ringARef = useRef(null);
  const ringBRef = useRef(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05) * (safeMode ? 0.18 : 1.0);
    const t = state.clock.elapsedTime;
    if (ringARef.current) {
      ringARef.current.rotation.z += dt * 0.65;
      ringARef.current.rotation.x = safeMode
        ? Math.PI * 0.34
        : Math.PI * 0.34 + Math.sin(t * 0.8) * 0.14;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z -= dt * 0.85;
      ringBRef.current.rotation.y = safeMode
        ? Math.PI * 0.25
        : Math.PI * 0.25 + Math.cos(t * 0.65) * 0.18;
    }
  });

  return (
    <group position={MONUMENT_POS}>
      {/* Stepped octagonal PS1 cyber-stone altar base */}
      <mesh
        position={[0, 0.22, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInspectSecret();
        }}
      >
        <cylinderGeometry args={[2.4, 2.75, 0.44, 8]} />
        <meshStandardMaterial map={stoneTex} flatShading roughness={0.9} />
      </mesh>
      <mesh
        position={[0, 0.58, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInspectSecret();
        }}
      >
        <cylinderGeometry args={[1.55, 1.9, 0.34, 8]} />
        <meshStandardMaterial color="#1d1830" flatShading roughness={0.85} />
      </mesh>

      {/* Glowing ground conduits radiating toward the 4 plaza shrines */}
      {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((ang, i) => (
        <mesh key={i} position={[0, 0.03, 0]} rotation={[0, ang, 0]}>
          <boxGeometry args={[0.16, 0.03, 10.5]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#ff2438' : '#38d9ff'} />
        </mesh>
      ))}

      {/* Damian's 3D Snowboarder Hologram Statue */}
      <Suspense fallback={null}>
        <SnowboardMonumentModel safeMode={safeMode} onInspect={onInspectSecret} />
      </Suspense>

      {/* Subtle cyan secret Easter Egg glyph embedded behind the pedestal */}
      <mesh
        position={[0, 1.02, -1.78]}
        onClick={(e) => {
          e.stopPropagation();
          onInspectSecret();
        }}
      >
        <octahedronGeometry args={[0.24, 0]} />
        <meshBasicMaterial color="#38e8ff" />
      </mesh>

      {/* Counter-rotating firewall gyroscope rings framing the snowboard statue */}
      <mesh ref={ringARef} position={[0, 2.35, 0]}>
        <torusGeometry args={[2.05, 0.045, 6, 18]} />
        <meshBasicMaterial color="#ff2438" />
      </mesh>
      <mesh ref={ringBRef} position={[0, 2.35, 0]}>
        <torusGeometry args={[1.72, 0.038, 6, 18]} />
        <meshBasicMaterial color="#38e8ff" />
      </mesh>

      <pointLight position={[0, 2.8, 0]} color="#ff3a4c" intensity={10} distance={15} decay={2} />
    </group>
  );
}

// Glowing floor ring indicator showing where Tap-to-Walk Autopilot is heading
function WalkTargetRing({ autopilotRef, safeMode }) {
  const ringRef = useRef(null);

  useFrame((state, delta) => {
    if (!ringRef.current) return;
    const ap = autopilotRef.current;
    if (!ap) {
      ringRef.current.visible = false;
      return;
    }
    ringRef.current.visible = true;
    ringRef.current.position.set(ap.x, 0.07, ap.z);
    if (!safeMode) {
      const s = 0.9 + Math.sin(state.clock.elapsedTime * 6.0) * 0.14;
      ringRef.current.scale.set(s, s, 1);
      ringRef.current.rotation.z += Math.min(delta, 0.05) * 1.8;
    }
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[0.42, 0.58, 16]} />
      <meshBasicMaterial color="#38e8ff" side={THREE.DoubleSide} />
    </mesh>
  );
}

// Live glowing network packets racing along floor conduits & overhead fiber cables into the Citadel
function LiveDataPackets({ safeMode }) {
  const groupRef = useRef(null);
  const tracks = useMemo(
    () => [
      { x: -2.4, y: 0.16, zStart: 19, zEnd: -23, speed: 7.5, offset: 0, color: '#38e8ff' },
      { x: -2.4, y: 0.16, zStart: 19, zEnd: -23, speed: 7.5, offset: 0.5, color: '#ff2a3c' },
      { x: 2.4, y: 0.16, zStart: 19, zEnd: -23, speed: 8.2, offset: 0.25, color: '#38e8ff' },
      { x: 2.4, y: 0.16, zStart: 19, zEnd: -23, speed: 8.2, offset: 0.75, color: '#ff8a33' },
      { x: -5.8, y: 6.45, zStart: 16, zEnd: -23, speed: 10.5, offset: 0.15, color: '#ff2a3c' },
      { x: 5.8, y: 6.45, zStart: 16, zEnd: -23, speed: 10.5, offset: 0.65, color: '#38e8ff' },
      { x: 0, y: 6.8, zStart: 15, zEnd: -23, speed: 12.0, offset: 0.4, color: '#ffaa44' },
    ],
    []
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime * (safeMode ? 0.25 : 1.0);
    const children = groupRef.current.children;
    for (let i = 0; i < tracks.length; i++) {
      const tr = tracks[i];
      const mesh = children[i];
      if (!mesh) continue;
      const dist = tr.zStart - tr.zEnd;
      const prog = (t * (tr.speed / dist) + tr.offset) % 1;
      mesh.position.set(tr.x, tr.y, tr.zStart - prog * dist);
    }
  });

  return (
    <group ref={groupRef}>
      {tracks.map((tr, idx) => (
        <mesh key={idx} position={[tr.x, tr.y, tr.zStart]}>
          <boxGeometry args={[0.18, 0.18, 0.75]} />
          <meshBasicMaterial color={tr.color} />
        </mesh>
      ))}
    </group>
  );
}

// Overhead fiber-optic cable bundles connecting towers & arches
function OverheadCables() {
  const cableLines = useMemo(() => {
    const specs = [
      { from: [-11.5, 9.5, 10], to: [11.5, 9.5, 10], sag: 1.8 },
      { from: [-12.5, 11.2, -2], to: [12.5, 11.2, -2], sag: 2.2 },
      { from: [-11.0, 12.5, -15], to: [11.0, 12.5, -15], sag: 2.0 },
      { from: [-5.8, 6.45, 14], to: [-5.8, 6.45, -24], sag: 0.4 },
      { from: [5.8, 6.45, 14], to: [5.8, 6.45, -24], sag: 0.4 },
    ];
    return specs.map(({ from, to, sag }) => {
      const pts = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = THREE.MathUtils.lerp(from[0], to[0], t);
        const y = THREE.MathUtils.lerp(from[1], to[1], t) - Math.sin(t * Math.PI) * sag;
        const z = THREE.MathUtils.lerp(from[2], to[2], t);
        pts.push(new THREE.Vector3(x, y, z));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });
  }, []);

  useEffect(() => {
    return () => {
      cableLines.forEach((g) => g.dispose());
    };
  }, [cableLines]);

  return (
    <group>
      {cableLines.map((geom, i) => (
        <line key={i} geometry={geom}>
          <lineBasicMaterial color={i >= 3 ? '#ff2438' : '#2c2f4a'} />
        </line>
      ))}
    </group>
  );
}

// Collectible hovering encrypted Data Shards
function CollectibleShard({ shard, collected }) {
  const ref = useRef(null);

  useFrame((state, delta) => {
    if (!ref.current || collected) return;
    ref.current.rotation.y += Math.min(delta, 0.05) * 2.2;
    ref.current.rotation.x += Math.min(delta, 0.05) * 0.9;
    ref.current.position.y = shard.pos[1] + Math.sin(state.clock.elapsedTime * 3.0 + shard.pos[0]) * 0.25;
  });

  if (collected) return null;

  return (
    <group ref={ref} position={shard.pos}>
      <mesh>
        <octahedronGeometry args={[0.36, 0]} />
        <meshBasicMaterial color={shard.color} />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.5, 0]} />
        <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

// Floating glowing embers drifting upward from the burning Blackwall horizon
function FloatingEmbers() {
  const ref = useRef(null);
  const count = 48;

  const { positions, colors, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (((i * 67) % 100) / 100 - 0.5) * 28;
      pos[i * 3 + 1] = (((i * 43) % 100) / 100) * 12 + 0.5;
      pos[i * 3 + 2] = (((i * 89) % 100) / 100) * 40 - 22;
      const isCyan = i % 4 === 0;
      col[i * 3] = isCyan ? 0.22 : 1.0;
      col[i * 3 + 1] = isCyan ? 0.88 : 0.32 + (i % 3) * 0.12;
      col[i * 3 + 2] = isCyan ? 1.0 : 0.14;
      spd[i] = 0.35 + (((i * 23) % 100) / 100) * 0.55;
    }
    return { positions: pos, colors: col, speeds: spd };
  }, []);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const dt = Math.min(delta, 0.05);
    const attr = ref.current.geometry.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < count; i++) {
      let y = arr[i * 3 + 1] + speeds[i] * dt;
      if (y > 12.5) y = 0.5;
      arr[i * 3 + 1] = y;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.14}
        vertexColors
        transparent
        opacity={0.85}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// Sweeping Citadel NetWatch Searchlights cutting across the midnight sky
function CitadelSearchlights({ safeMode }) {
  const beamL = useRef(null);
  const beamR = useRef(null);

  useFrame((state) => {
    if (safeMode) return;
    const t = state.clock.elapsedTime;
    if (beamL.current) {
      beamL.current.rotation.z = -0.35 + Math.sin(t * 0.45) * 0.35;
    }
    if (beamR.current) {
      beamR.current.rotation.z = 0.35 + Math.cos(t * 0.38) * 0.35;
    }
  });

  if (safeMode) return null;

  return (
    <group position={[0, 10, -25]}>
      <mesh ref={beamL} position={[-6.8, 4.5, 0]}>
        <coneGeometry args={[2.8, 18, 6, 1, true]} />
        <meshBasicMaterial
          color="#ff2438"
          transparent
          opacity={0.075}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={beamR} position={[6.8, 4.5, 0]}>
        <coneGeometry args={[2.8, 18, 6, 1, true]} />
        <meshBasicMaterial
          color="#38d9ff"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

function NeonWarningSign({ position, rotationY = 0, texture }) {
  if (!texture) return null;
  return (
    <mesh position={position} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[2.8, 1.05]} />
      <meshBasicMaterial map={texture} side={THREE.DoubleSide} />
    </mesh>
  );
}

// Retro PS1 Cyber Mailbox / SMTP Relay Terminal on the Citadel Plaza
function CitadelMailbox({ stoneTex, mailFrontTex, signTex, isNear, mailPulseCount, onOpen }) {
  const glyphRef = useRef(null);
  const packetRef = useRef(null);
  const launchProgressRef = useRef(1.2); // >= 1 means idle
  const lastPulseRef = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (glyphRef.current) {
      glyphRef.current.rotation.y += dt * 1.8;
      glyphRef.current.position.y = 3.25 + Math.sin(t * 2.8) * 0.18;
    }

    if (mailPulseCount !== lastPulseRef.current) {
      lastPulseRef.current = mailPulseCount;
      launchProgressRef.current = 0;
    }

    if (packetRef.current) {
      if (launchProgressRef.current < 1.0) {
        launchProgressRef.current += dt * 0.62;
        const p = Math.min(1, launchProgressRef.current);
        packetRef.current.visible = true;
        // Rocket up from mailbox slot and streak north toward the Blackwall Citadel Gate
        packetRef.current.position.set(
          THREE.MathUtils.lerp(0, -4.6, p),
          2.2 + Math.sin(p * Math.PI) * 5.2,
          THREE.MathUtils.lerp(0, -23.5, p)
        );
        packetRef.current.rotation.z += dt * 6.0;
      } else {
        packetRef.current.visible = false;
      }
    }
  });

  return (
    <group
      position={MAILBOX_POS}
      rotation={[0, MAILBOX_ROT_Y, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    >
      {/* Cyber-stone pedestal */}
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[1.65, 0.84, 1.35]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>

      {/* Main retro mailbox housing */}
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[1.25, 1.35, 0.92]} />
        <meshStandardMaterial color="#1a182b" flatShading roughness={0.75} metalness={0.25} />
      </mesh>

      {/* Slanted cyber canopy roof */}
      <mesh position={[0, 2.28, 0.04]} rotation={[0.16, 0, 0]}>
        <boxGeometry args={[1.45, 0.2, 1.15]} />
        <meshStandardMaterial color="#2a243d" flatShading roughness={0.8} />
      </mesh>

      {/* Pixel-art front SMTP mailbox faceplate */}
      {mailFrontTex && (
        <mesh position={[0, 1.5, 0.48]}>
          <planeGeometry args={[1.08, 1.16]} />
          <meshBasicMaterial map={mailFrontTex} />
        </mesh>
      )}

      {/* Side glowing amber trim rails */}
      <mesh position={[-0.66, 1.5, 0.1]}>
        <boxGeometry args={[0.08, 1.38, 0.25]} />
        <meshBasicMaterial color={isNear ? '#38e8ff' : '#ffaa44'} />
      </mesh>
      <mesh position={[0.66, 1.5, 0.1]}>
        <boxGeometry args={[0.08, 1.38, 0.25]} />
        <meshBasicMaterial color={isNear ? '#38e8ff' : '#ffaa44'} />
      </mesh>

      {/* Floating pixel sign above mailbox */}
      {signTex && (
        <mesh position={[0, 2.74, 0]}>
          <planeGeometry args={[1.95, 0.72]} />
          <meshBasicMaterial map={signTex} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Hovering glowing envelope/packet beacon */}
      <group ref={glyphRef} position={[0, 3.25, 0]}>
        <mesh>
          <boxGeometry args={[0.52, 0.34, 0.1]} />
          <meshBasicMaterial color="#ffcf4d" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.62, 0.44, 0.18]} />
          <meshBasicMaterial color="#38e8ff" wireframe />
        </mesh>
      </group>

      {/* Express dispatched mail packet streaking toward the Citadel */}
      <mesh ref={packetRef} visible={false}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshBasicMaterial color="#ffcf4d" />
      </mesh>

      <pointLight
        position={[0, 2.3, 1.1]}
        color={isNear ? '#38e8ff' : '#ffaa44'}
        intensity={isNear ? 10 : 6.5}
        distance={11}
        decay={2}
      />
    </group>
  );
}

function ServerTower({ position, size, serverTex, stoneTex, hasLight = false, hasDish = false }) {
  const [w, h, d] = size;
  const dishRef = useRef(null);

  useFrame((_, delta) => {
    if (dishRef.current) {
      dishRef.current.rotation.y += Math.min(delta, 0.05) * 0.45;
    }
  });

  return (
    <group position={[position[0], h / 2, position[2]]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={serverTex} roughness={0.85} metalness={0.2} />
      </mesh>
      <mesh position={[0, h / 2 + 0.4, 0]}>
        <boxGeometry args={[w + 0.4, 0.8, d + 0.4]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[0, h / 2 + 2.2, 0]}>
        <cylinderGeometry args={[0.06, 0.14, 3.2, 5]} />
        <meshStandardMaterial color="#1f2336" flatShading />
      </mesh>
      <mesh position={[0, h / 2 + 3.9, 0]}>
        <boxGeometry args={[0.35, 0.35, 0.35]} />
        <meshBasicMaterial color="#ff2438" />
      </mesh>
      {hasDish && (
        <group ref={dishRef} position={[0, h / 2 + 1.4, 0]}>
          <mesh rotation={[0.5, 0, 0]}>
            <coneGeometry args={[1.1, 0.65, 6, 1, true]} />
            <meshStandardMaterial color="#2a314d" side={THREE.DoubleSide} flatShading />
          </mesh>
        </group>
      )}
      {hasLight && (
        <pointLight
          position={[0, 1.2, d / 2 + 1.4]}
          color="#ff4d24"
          intensity={6}
          distance={12}
          decay={2}
        />
      )}
    </group>
  );
}

function CyberTorchPillar({ position, stoneTex, color = '#ff5a22', safeMode = false }) {
  const flameRef = useRef(null);
  const lightRef = useRef(null);

  useFrame((state) => {
    if (safeMode) {
      if (flameRef.current) flameRef.current.scale.y = 0.92;
      if (lightRef.current) lightRef.current.intensity = 6.2;
      return;
    }
    const t = state.clock.elapsedTime + position[0] * 1.3 + position[2] * 0.7;
    if (flameRef.current) {
      flameRef.current.scale.y = 0.88 + Math.sin(t * 11.0) * 0.18;
      flameRef.current.rotation.y = t * 1.4;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 6.5 + Math.sin(t * 13.0) * 1.4;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[0.72, 2.3, 0.72]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <boxGeometry args={[0.96, 0.25, 0.96]} />
        <meshStandardMaterial color="#25283d" flatShading />
      </mesh>
      <mesh ref={flameRef} position={[0, 2.85, 0]}>
        <octahedronGeometry args={[0.34, 0]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[0, 3.1, 0]}
        color={color}
        intensity={6.5}
        distance={13}
        decay={2}
      />
    </group>
  );
}

function NetworkArch({ z, stoneTex, binaryTex, signTex }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[-6.4, 3.4, 0]}>
        <boxGeometry args={[1.4, 6.8, 1.4]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[6.4, 3.4, 0]}>
        <boxGeometry args={[1.4, 6.8, 1.4]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[0, 7.1, 0]}>
        <boxGeometry args={[14.4, 0.95, 1.5]} />
        <meshStandardMaterial map={stoneTex} roughness={0.85} />
      </mesh>
      <mesh position={[0, 6.55, 0.78]}>
        <boxGeometry args={[12.0, 0.14, 0.1]} />
        <meshBasicMaterial color="#ff2438" />
      </mesh>

      {signTex && <NeonWarningSign position={[0, 7.15, 0.8]} texture={signTex} />}

      {binaryTex && (
        <>
          <mesh position={[-4.6, 5.1, 0]}>
            <planeGeometry args={[1.4, 3.2]} />
            <meshBasicMaterial
              map={binaryTex}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh position={[4.6, 5.1, 0]}>
            <planeGeometry args={[1.4, 3.2]} />
            <meshBasicMaterial
              map={binaryTex}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

function BlackwallCitadel({ serverTex, stoneTex, portalNear, safeMode }) {
  const gateRef = useRef(null);

  useFrame((state) => {
    if (gateRef.current) {
      const pulse = safeMode ? 0.88 : 0.8 + Math.sin(state.clock.elapsedTime * 5.0) * 0.2;
      gateRef.current.material.opacity = portalNear ? 1.0 : pulse;
    }
  });

  return (
    <group position={[0, 0, -26]}>
      <mesh position={[0, 6.5, 0]}>
        <boxGeometry args={[7.5, 13, 5.5]} />
        <meshStandardMaterial map={serverTex} roughness={0.85} />
      </mesh>
      <mesh position={[0, 14.5, 0]}>
        <coneGeometry args={[4.4, 5.5, 4]} />
        <meshStandardMaterial map={stoneTex} flatShading />
      </mesh>
      <mesh position={[-6.8, 5.0, 1.2]}>
        <boxGeometry args={[4.2, 10, 4.2]} />
        <meshStandardMaterial map={stoneTex} />
      </mesh>
      <mesh position={[6.8, 5.0, 1.2]}>
        <boxGeometry args={[4.2, 10, 4.2]} />
        <meshStandardMaterial map={stoneTex} />
      </mesh>
      <mesh ref={gateRef} position={[0, 2.8, 2.82]}>
        <planeGeometry args={[3.4, 5.2]} />
        <meshBasicMaterial color={portalNear ? '#ffaa44' : '#ff2438'} transparent />
      </mesh>
      <pointLight position={[0, 4.2, 5.2]} color="#ff3318" intensity={18} distance={26} decay={2} />
    </group>
  );
}

function DataShrine({ node, isActive, isBreached, stoneTex }) {
  const texture = useMemo(() => createMonolithTexture(node, isBreached), [node, isBreached]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  const trimColor = isActive ? '#ffaa55' : isBreached ? '#ff4455' : '#38d9ff';

  return (
    <group position={node.position} rotation={[0, node.rotationY, 0]}>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[3.6, 0.7, 1.3]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.55, 0]}>
        <boxGeometry args={[3.15, 3.85, 0.45]} />
        <meshStandardMaterial map={stoneTex} roughness={0.85} />
      </mesh>

      {texture && (
        <mesh position={[0, 2.55, 0.25]}>
          <planeGeometry args={[2.82, 3.5]} />
          <meshBasicMaterial map={texture} />
        </mesh>
      )}

      <mesh position={[-1.62, 2.55, 0.1]}>
        <boxGeometry args={[0.1, 3.95, 0.3]} />
        <meshBasicMaterial color={trimColor} />
      </mesh>
      <mesh position={[1.62, 2.55, 0.1]}>
        <boxGeometry args={[0.1, 3.95, 0.3]} />
        <meshBasicMaterial color={trimColor} />
      </mesh>

      <pointLight
        position={[0, 2.6, 1.4]}
        color={isActive ? '#ff6a2b' : isBreached ? '#ff2a44' : '#2bc9ff'}
        intensity={isActive ? 9 : 4.5}
        distance={10}
        decay={2}
      />
    </group>
  );
}

function BinarySkyRain({ binaryTex }) {
  const texRef = useRef(null);
  const columns = useMemo(
    () => [
      [-13, 8, 8],
      [13, 9, 7],
      [-15, 10, -4],
      [15, 9.5, -5],
      [-12, 11, -15],
      [12, 11, -16],
    ],
    []
  );

  useEffect(() => {
    texRef.current = binaryTex;
  }, [binaryTex]);

  useFrame((_, delta) => {
    const tex = texRef.current;
    if (tex) {
      tex.offset.y = (tex.offset.y + Math.min(delta, 0.05) * 0.22) % 1;
    }
  });

  if (!binaryTex) return null;

  return (
    <group>
      {columns.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, x < 0 ? 0.4 : -0.4, 0]}>
          <planeGeometry args={[2.8, 9.5]} />
          <meshBasicMaterial
            map={binaryTex}
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

function HorizonSkyBackdrop({ safeMode }) {
  const matRef = useRef(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSafeMode: { value: 0 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05) * (safeMode ? 0.15 : 1.0);
      matRef.current.uniforms.uSafeMode.value = safeMode ? 1.0 : 0.0;
    }
  });

  return (
    <mesh position={[0, 11, -38]}>
      <planeGeometry args={[125, 58]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ============================================================================
   MAIN FIRST-PERSON PS1 DARK-CYBER SCENE
   ============================================================================ */
function WorldScene({
  keysRef,
  playerStateRef,
  autopilotRef,
  dragRef,
  activeNodeId,
  breachedSet,
  collectedShards,
  portalNear,
  mailboxNear,
  mailPulseCount,
  safeMode,
  onActiveNodeChange,
  onCollectShard,
  onPortalNearChange,
  onMailboxNearChange,
  onMonumentNearChange,
  onOpenMailbox,
  onInspectSecret,
  onFloorTapWalk,
  onAutopilotDone,
  radarCanvasRef,
  speedReadoutRef,
}) {
  const textures = useMemo(() => {
    return {
      floor: createBridgeFloorTexture(),
      server: createServerRackTexture(),
      stone: createCyberStoneTexture(),
      binary: createBinarySkyBannerTexture(),
      mailFront: createMailboxFrontTexture(),
      signVlan: createNeonSignTexture('VLAN_10', '#38e8ff'),
      signFirewall: createNeonSignTexture('FIREWALL', '#ff2438'),
      signRoot: createNeonSignTexture('ROOT_01', '#ff8c33'),
      signIce: createNeonSignTexture('DMZ_GATE', '#38e8ff'),
      signMail: createNeonSignTexture('MAIL_SMTP', '#ffcf4d'),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t?.dispose());
    };
  }, [textures]);

  const lastNodeRef = useRef(null);
  const lastPortalRef = useRef(false);
  const lastMailboxRef = useRef(false);
  const lastMonumentRef = useRef(false);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const keys = keysRef.current;
    const p = playerStateRef.current;

    const turnInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    const moveInput = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0);

    // Manual WASD / Arrow input immediately takes precedence over autopilot
    if (turnInput !== 0 || moveInput !== 0) {
      if (autopilotRef.current) {
        autopilotRef.current = null;
        onAutopilotDone();
      }
    }

    let nextX = p.x;
    let nextZ = p.z;
    const ap = autopilotRef.current;

    if (ap) {
      const dx = ap.x - p.x;
      const dz = ap.z - p.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.45) {
        p.speed = 0;
        if (typeof ap.finalHeading === 'number') {
          let hDiff = ap.finalHeading - p.heading;
          while (hDiff > Math.PI) hDiff -= Math.PI * 2;
          while (hDiff < -Math.PI) hDiff += Math.PI * 2;
          p.heading += hDiff * Math.min(1, 9.0 * dt);
          if (Math.abs(hDiff) < 0.06) {
            p.heading = ap.finalHeading;
            const arriveCb = ap.onArrive;
            autopilotRef.current = null;
            onAutopilotDone();
            if (arriveCb) arriveCb();
          }
        } else {
          const arriveCb = ap.onArrive;
          autopilotRef.current = null;
          onAutopilotDone();
          if (arriveCb) arriveCb();
        }
      } else {
        // Desired walking direction toward target, with smooth avoidance around central pedestal [0, -9]
        let dirX = dx / dist;
        let dirZ = dz / dist;

        const pedDx = p.x - MONUMENT_POS[0];
        const pedDz = p.z - MONUMENT_POS[2];
        const pedDist = Math.hypot(pedDx, pedDz);
        if (pedDist < 4.3 && pedDist > 0.01) {
          const push = (4.3 - pedDist) * 0.9;
          // Tangential steering around pedestal so autopilot never gets stuck on center statue
          const tangX = -pedDz / pedDist;
          const tangZ = pedDx / pedDist;
          const tangSign = tangX * dirX + tangZ * dirZ >= 0 ? 1 : -1;
          dirX += (pedDx / pedDist) * push + tangX * tangSign * 0.65;
          dirZ += (pedDz / pedDist) * push + tangZ * tangSign * 0.65;
          const norm = Math.hypot(dirX, dirZ) || 1;
          dirX /= norm;
          dirZ /= norm;
        }

        const desiredHeading = Math.atan2(-dirX, -dirZ);
        let hDiff = desiredHeading - p.heading;
        while (hDiff > Math.PI) hDiff -= Math.PI * 2;
        while (hDiff < -Math.PI) hDiff += Math.PI * 2;
        p.heading += hDiff * Math.min(1, 5.5 * dt);

        const autoSpeed = Math.min(9.4, Math.max(3.6, dist * 2.2));
        p.speed = THREE.MathUtils.lerp(p.speed, autoSpeed, Math.min(1, 7.5 * dt));
        nextX = p.x + dirX * p.speed * dt;
        nextZ = p.z + dirZ * p.speed * dt;
      }
    } else {
      p.heading += turnInput * 2.15 * dt;
      const maxSpeed = 8.6;
      const targetSpeed = moveInput * maxSpeed;
      p.speed = THREE.MathUtils.lerp(p.speed, targetSpeed, Math.min(1, 7.5 * dt));
      nextX = p.x - Math.sin(p.heading) * p.speed * dt;
      nextZ = p.z - Math.cos(p.heading) * p.speed * dt;
    }

    // Gentle collision push-out around central Snowboard Monument pedestal ([0, -9], radius ~3.0)
    const coreDx = nextX;
    const coreDz = nextZ + 9;
    const coreDistSq = coreDx * coreDx + coreDz * coreDz;
    if (coreDistSq < 3.05 * 3.05 && coreDistSq > 0.001) {
      const dist = Math.sqrt(coreDistSq);
      nextX = (coreDx / dist) * 3.05;
      nextZ = -9 + (coreDz / dist) * 3.05;
    }

    const maxHalfW = nextZ > 2 ? 4.8 : 11.4;
    p.x = THREE.MathUtils.clamp(nextX, -maxHalfW, maxHalfW);
    p.z = THREE.MathUtils.clamp(nextZ, -21.8, 19.5);

    if (keys.jump && p.y <= 0.02) {
      p.vy = 6.2;
      keys.jump = false;
    }
    p.vy -= 17.5 * dt;
    p.y += p.vy * dt;
    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
    }

    const walking = Math.abs(p.speed) > 0.4 && p.y <= 0.02;
    const bob = walking && !safeMode ? Math.sin(state.clock.elapsedTime * 9.5) * 0.065 : 0;
    const eyeY = p.y + 1.85 + bob;

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, p.x, 0.28);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, eyeY, 0.28);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, p.z, 0.28);

    const lookX = p.x - Math.sin(p.heading) * 12;
    const lookZ = p.z - Math.cos(p.heading) * 12;
    state.camera.lookAt(lookX, eyeY - 0.1 + p.pitch * 4.0, lookZ);

    if (speedReadoutRef?.current) {
      const sec =
        p.z < -18.5
          ? 'SECTOR: CITADEL_GATE'
          : p.z > 2
          ? 'SECTOR: NET_BRIDGE'
          : 'SECTOR: CORE_PLAZA';
      speedReadoutRef.current.textContent = sec;
    }

    // Check Citadel Portal Gate proximity
    const nearGate = p.z < -19.2 && Math.abs(p.x) < 3.6;
    if (nearGate !== lastPortalRef.current) {
      lastPortalRef.current = nearGate;
      onPortalNearChange(nearGate);
    }

    // Check 3D Mailbox proximity
    const mbDx = p.x - MAILBOX_POS[0];
    const mbDz = p.z - MAILBOX_POS[2];
    const nearMail = mbDx * mbDx + mbDz * mbDz < 4.5 * 4.5;
    if (nearMail !== lastMailboxRef.current) {
      lastMailboxRef.current = nearMail;
      onMailboxNearChange(nearMail);
    }

    // Check Central Snowboard Monument proximity (hidden DevSecOps Easter Egg trigger)
    const monDx = p.x - MONUMENT_POS[0];
    const monDz = p.z - MONUMENT_POS[2];
    const nearMonument = monDx * monDx + monDz * monDz < 4.6 * 4.6;
    if (nearMonument !== lastMonumentRef.current) {
      lastMonumentRef.current = nearMonument;
      onMonumentNearChange(nearMonument);
    }

    // Check collectible Data Shards
    for (let i = 0; i < DATA_SHARDS.length; i++) {
      const s = DATA_SHARDS[i];
      if (collectedShards.has(s.id)) continue;
      const dx = p.x - s.pos[0];
      const dz = p.z - s.pos[2];
      if (dx * dx + dz * dz < 2.2 * 2.2) {
        onCollectShard(s.id);
      }
    }

    // Check proximity to the 6 Data Shrines
    let nearest = null;
    let nearestDistSq = 4.9 * 4.9;
    for (let i = 0; i < DATA_NODES.length; i++) {
      const n = DATA_NODES[i];
      const dx = p.x - n.position[0];
      const dz = p.z - n.position[2];
      const dSq = dx * dx + dz * dz;
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearest = n.id;
      }
    }
    if (nearest !== lastNodeRef.current) {
      lastNodeRef.current = nearest;
      onActiveNodeChange(nearest);
    }

    // Live 2D radar (nodes + central core + uncollected shards + player)
    const radar = radarCanvasRef.current;
    if (radar) {
      const rCtx = radar.getContext('2d');
      if (rCtx) {
        const rw = radar.width;
        const rh = radar.height;
        rCtx.clearRect(0, 0, rw, rh);

        rCtx.strokeStyle = 'rgba(255, 68, 88, 0.22)';
        rCtx.lineWidth = 1;
        rCtx.beginPath();
        rCtx.moveTo(rw / 2, 0);
        rCtx.lineTo(rw / 2, rh);
        rCtx.moveTo(0, rh / 2);
        rCtx.lineTo(rw, rh / 2);
        rCtx.stroke();

        // Citadel horizon bar
        rCtx.fillStyle = '#ff3a28';
        rCtx.fillRect(10, 4, rw - 20, 3);

        const mapX = (wx) => ((wx + 14) / 28) * rw;
        const mapY = (wz) => ((wz + 25) / 48) * rh;

        // Central core marker
        rCtx.strokeStyle = '#ff3a4c';
        rCtx.beginPath();
        rCtx.arc(mapX(0), mapY(-9), 5, 0, Math.PI * 2);
        rCtx.stroke();

        // Uncollected shards (small amber dots)
        DATA_SHARDS.forEach((s) => {
          if (collectedShards.has(s.id)) return;
          rCtx.fillStyle = '#ffaa44';
          rCtx.fillRect(mapX(s.pos[0]) - 1.5, mapY(s.pos[2]) - 1.5, 3, 3);
        });

        // Data shrines
        DATA_NODES.forEach((n) => {
          const nx = mapX(n.position[0]);
          const ny = mapY(n.position[2]);
          const done = breachedSet.has(n.id);
          rCtx.fillStyle = n.id === activeNodeId ? '#ffffff' : done ? '#ff9955' : '#38d9ff';
          rCtx.fillRect(nx - 3, ny - 3, 6, 6);
        });

        // 3D Mailbox blip (bright gold square with dark center)
        const mbx = mapX(MAILBOX_POS[0]);
        const mby = mapY(MAILBOX_POS[2]);
        rCtx.fillStyle = '#ffcf4d';
        rCtx.fillRect(mbx - 3.5, mby - 3.5, 7, 7);
        rCtx.fillStyle = '#140c18';
        rCtx.fillRect(mbx - 1.5, mby - 1.5, 3, 3);

        const px = mapX(p.x);
        const py = mapY(p.z);
        rCtx.strokeStyle = '#ffffff';
        rCtx.lineWidth = 1.5;
        rCtx.beginPath();
        rCtx.moveTo(px, py);
        rCtx.lineTo(px - Math.sin(p.heading) * 10, py - Math.cos(p.heading) * 10);
        rCtx.stroke();

        rCtx.fillStyle = '#ffffff';
        rCtx.fillRect(px - 2.5, py - 2.5, 5, 5);
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#090614']} />
      <fog attach="fog" args={['#140819', 14, 46]} />

      <ambientLight intensity={0.62} color="#6370b5" />
      <directionalLight position={[6, 16, 12]} intensity={0.85} color="#7ea8ff" />
      <directionalLight position={[0, 12, -26]} intensity={2.2} color="#ff4b28" />

      {/* Pixelated PS1 Bridge & Citadel Plaza Deck — Tap/Click any floor tile to Auto-Walk! */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (dragRef.current.moved > 8) return;
          onFloorTapWalk(e.point.x, e.point.z);
        }}
      >
        <planeGeometry args={[30, 54]} />
        <meshStandardMaterial map={textures.floor} roughness={0.9} metalness={0.18} />
      </mesh>

      <WalkTargetRing autopilotRef={autopilotRef} safeMode={safeMode} />

      {/* Low bridge parapets flanking the entrance walkway */}
      <mesh position={[-5.9, 0.55, 11.5]}>
        <boxGeometry args={[0.7, 1.1, 18]} />
        <meshStandardMaterial map={textures.stone} roughness={0.9} />
      </mesh>
      <mesh position={[5.9, 0.55, 11.5]}>
        <boxGeometry args={[0.7, 1.1, 18]} />
        <meshStandardMaterial map={textures.stone} roughness={0.9} />
      </mesh>

      {/* Low-poly server rack clusters lining the plaza edges */}
      {[-11.8, 11.8].map((x, idx) => (
        <group key={idx} position={[x, 1.4, -9]}>
          <mesh>
            <boxGeometry args={[1.4, 2.8, 4.4]} />
            <meshStandardMaterial map={textures.server} roughness={0.85} />
          </mesh>
        </group>
      ))}

      <HorizonSkyBackdrop safeMode={safeMode} />
      <BlackwallCitadel serverTex={textures.server} stoneTex={textures.stone} portalNear={portalNear} safeMode={safeMode} />
      <CitadelSearchlights safeMode={safeMode} />

      {/* Central Plaza Damian's 3D Snowboard Statue Monument */}
      <CentralCoreMonument
        stoneTex={textures.stone}
        safeMode={safeMode}
        onInspectSecret={onInspectSecret}
      />

      {/* Interactive 3D PS1 Mailbox / SMTP Relay Kiosk */}
      <CitadelMailbox
        stoneTex={textures.stone}
        mailFrontTex={textures.mailFront}
        signTex={textures.signMail}
        isNear={mailboxNear}
        mailPulseCount={mailPulseCount}
        onOpen={onOpenMailbox}
      />

      {/* Live Animated Data Packets Flowing Into the Citadel */}
      <LiveDataPackets safeMode={safeMode} />
      <OverheadCables />
      {!safeMode && <FloatingEmbers />}

      {/* Overhead Brutalist Network Arches with Pixel Neon Signs & 0/1 Banners */}
      <NetworkArch z={14} stoneTex={textures.stone} binaryTex={textures.binary} signTex={textures.signVlan} />
      <NetworkArch z={2} stoneTex={textures.stone} binaryTex={textures.binary} signTex={textures.signFirewall} />

      {/* Towering Pixelated Server-Rack Monolith Towers + Satellite Dishes */}
      <ServerTower position={[-13.5, 0, 10]} size={[4.2, 11, 4.2]} serverTex={textures.server} stoneTex={textures.stone} hasDish />
      <ServerTower position={[13.5, 0, 10]} size={[4.2, 11, 4.2]} serverTex={textures.server} stoneTex={textures.stone} />
      <ServerTower position={[-14.5, 0, -2]} size={[5.0, 14, 5.0]} serverTex={textures.server} stoneTex={textures.stone} hasLight />
      <ServerTower position={[14.5, 0, -2]} size={[5.0, 14, 5.0]} serverTex={textures.server} stoneTex={textures.stone} hasLight hasDish />
      <ServerTower position={[-13.0, 0, -15]} size={[4.8, 16, 4.8]} serverTex={textures.server} stoneTex={textures.stone} hasLight hasDish />
      <ServerTower position={[13.0, 0, -15]} size={[4.8, 16, 4.8]} serverTex={textures.server} stoneTex={textures.stone} hasLight />

      {/* Additional Neon Pixel Signs mounted on flanking towers */}
      <NeonWarningSign position={[-11.8, 5.2, -2]} rotationY={Math.PI * 0.5} texture={textures.signRoot} />
      <NeonWarningSign position={[11.8, 5.2, -2]} rotationY={-Math.PI * 0.5} texture={textures.signIce} />

      {/* Flickering Fiery Cyber-Torches & Cyan Network Beacons */}
      <CyberTorchPillar position={[-5.4, 0, 16]} stoneTex={textures.stone} color="#ff5e22" safeMode={safeMode} />
      <CyberTorchPillar position={[5.4, 0, 16]} stoneTex={textures.stone} color="#ff5e22" safeMode={safeMode} />
      <CyberTorchPillar position={[-5.4, 0, 4]} stoneTex={textures.stone} color="#2ee0ff" safeMode={safeMode} />
      <CyberTorchPillar position={[5.4, 0, 4]} stoneTex={textures.stone} color="#2ee0ff" safeMode={safeMode} />
      <CyberTorchPillar position={[-9.8, 0, -10]} stoneTex={textures.stone} color="#ff4422" safeMode={safeMode} />
      <CyberTorchPillar position={[9.8, 0, -10]} stoneTex={textures.stone} color="#ff4422" safeMode={safeMode} />

      <BinarySkyRain binaryTex={textures.binary} />

      {/* 5 Collectible Data Shards */}
      {DATA_SHARDS.map((shard) => (
        <CollectibleShard
          key={shard.id}
          shard={shard}
          collected={collectedShards.has(shard.id)}
        />
      ))}

      {/* 6 Interactive Retro CRT Data Shrines */}
      {DATA_NODES.map((node) => (
        <DataShrine
          key={node.id}
          node={node}
          isActive={activeNodeId === node.id}
          isBreached={breachedSet.has(node.id)}
          stoneTex={textures.stone}
        />
      ))}
    </>
  );
}

export default function BlackwallWorld({
  onExit,
  onOpenCV,
  soundEnabled = false,
  onToggleSound,
  initialOpenMailbox = false,
  safeMode = false,
  onToggleSafeMode,
}) {
  const [activeNodeId, setActiveNodeId] = useState(null);
  const [breachedIds, setBreachedIds] = useState(() => new Set());
  const [collectedShards, setCollectedShards] = useState(() => new Set());
  const [portalNear, setPortalNear] = useState(false);
  const [mailboxNear, setMailboxNear] = useState(initialOpenMailbox);
  const [monumentNear, setMonumentNear] = useState(false);
  const [mailboxOpen, setMailboxOpen] = useState(initialOpenMailbox);
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [showSecretBanner, setShowSecretBanner] = useState(false);
  const [autopilotLabel, setAutopilotLabel] = useState(null);
  const [mailPulseCount, setMailPulseCount] = useState(0);

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
  });
  const autopilotRef = useRef(null);
  const playerStateRef = useRef({
    x: initialOpenMailbox ? MAILBOX_POS[0] + Math.sin(MAILBOX_ROT_Y) * 3.1 : 0,
    y: 0,
    z: initialOpenMailbox ? MAILBOX_POS[2] + Math.cos(MAILBOX_ROT_Y) * 3.1 : 17.5,
    vy: 0,
    speed: 0,
    heading: initialOpenMailbox ? MAILBOX_ROT_Y : 0,
    pitch: 0.04,
  });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, moved: 0 });
  const radarCanvasRef = useRef(null);
  const speedReadoutRef = useRef(null);

  const cancelAutopilot = useCallback(() => {
    autopilotRef.current = null;
    setAutopilotLabel(null);
  }, []);

  const unlockSecretEasterEgg = useCallback(() => {
    setSecretUnlocked(true);
    setShowSecretBanner(true);
    if (soundEnabled) playRetroBlip('shard');
  }, [soundEnabled]);

  const openMailboxModal = useCallback(() => {
    cancelAutopilot();
    keysRef.current.forward = false;
    keysRef.current.backward = false;
    keysRef.current.left = false;
    keysRef.current.right = false;
    keysRef.current.jump = false;
    dragRef.current.active = false;
    setMailboxOpen(true);
  }, [cancelAutopilot]);

  const handleActiveNodeChange = useCallback(
    (nodeId) => {
      setActiveNodeId(nodeId);
      if (nodeId) {
        setBreachedIds((prev) => {
          if (prev.has(nodeId)) return prev;
          if (soundEnabled) playRetroBlip('node');
          const next = new Set(prev);
          next.add(nodeId);
          return next;
        });
      }
    },
    [soundEnabled]
  );

  const handleCollectShard = useCallback(
    (shardId) => {
      setCollectedShards((prev) => {
        if (prev.has(shardId)) return prev;
        if (soundEnabled) playRetroBlip('shard');
        const next = new Set(prev);
        next.add(shardId);
        if (next.size === DATA_SHARDS.length) {
          setSecretUnlocked(true);
          setShowSecretBanner(true);
        }
        return next;
      });
    },
    [soundEnabled]
  );

  useEffect(() => {
    if (mailboxOpen) return;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'e' && mailboxNear) {
        e.preventDefault();
        openMailboxModal();
        return;
      }
      if (k === 'w' || e.key === 'ArrowUp') keysRef.current.forward = true;
      if (k === 's' || e.key === 'ArrowDown') keysRef.current.backward = true;
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = true;
      if (e.code === 'Space') {
        e.preventDefault();
        keysRef.current.jump = true;
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keysRef.current.forward = false;
      if (k === 's' || e.key === 'ArrowDown') keysRef.current.backward = false;
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onExit, mailboxOpen, mailboxNear, openMailboxModal]);

  const activeNode = useMemo(
    () => DATA_NODES.find((n) => n.id === activeNodeId) || null,
    [activeNodeId]
  );

  const handleCanvasPointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: 0 };
  };

  const handleCanvasPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.moved += Math.hypot(dx, dy);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    playerStateRef.current.heading -= dx * 0.0055;
    playerStateRef.current.pitch = THREE.MathUtils.clamp(
      playerStateRef.current.pitch - dy * 0.003,
      -0.35,
      0.42
    );
  };

  const handleCanvasPointerUp = () => {
    dragRef.current.active = false;
  };

  const handleFloorTapWalk = useCallback((wx, wz) => {
    let tx = wx;
    let tz = THREE.MathUtils.clamp(wz, -21.4, 19.0);
    const maxHalfW = tz > 2 ? 4.6 : 11.0;
    tx = THREE.MathUtils.clamp(tx, -maxHalfW, maxHalfW);

    const dx = tx - MONUMENT_POS[0];
    const dz = tz - MONUMENT_POS[2];
    const d = Math.hypot(dx, dz);
    if (d < 3.45 && d > 0.001) {
      tx = MONUMENT_POS[0] + (dx / d) * 3.45;
      tz = MONUMENT_POS[2] + (dz / d) * 3.45;
    }

    autopilotRef.current = { x: tx, z: tz, label: 'FLOOR_TILE' };
    setAutopilotLabel('WALKING → TILE');
  }, []);

  // Smooth Auto-Walk to any Data Shrine (01-06)
  const walkToNode = (node) => {
    const dist = 3.2;
    const tx = node.position[0] + Math.sin(node.rotationY) * dist;
    const tz = node.position[2] + Math.cos(node.rotationY) * dist;
    setShowSecretBanner(false);
    autopilotRef.current = {
      x: tx,
      z: tz,
      finalHeading: node.rotationY,
      label: node.code,
      onArrive: () => handleActiveNodeChange(node.id),
    };
    setAutopilotLabel(`WALKING → ${node.code}`);
  };

  // Smooth Auto-Walk to 3D Mailbox (opens composer on arrival, or immediately if already close)
  const walkToMailbox = () => {
    const dist = 3.1;
    const tx = MAILBOX_POS[0] + Math.sin(MAILBOX_ROT_Y) * dist;
    const tz = MAILBOX_POS[2] + Math.cos(MAILBOX_ROT_Y) * dist;
    const cur = playerStateRef.current;
    if (Math.hypot(cur.x - tx, cur.z - tz) < 2.2) {
      openMailboxModal();
      return;
    }
    setActiveNodeId(null);
    setShowSecretBanner(false);
    autopilotRef.current = {
      x: tx,
      z: tz,
      finalHeading: MAILBOX_ROT_Y,
      label: 'MAIL_SMTP',
      onArrive: () => {
        setMailboxNear(true);
        openMailboxModal();
      },
    };
    setAutopilotLabel('WALKING → MAILBOX');
  };

  const walkToMonument = () => {
    setActiveNodeId(null);
    autopilotRef.current = {
      x: 0,
      z: -4.8,
      finalHeading: 0,
      label: 'STATUE',
      onArrive: () => setMonumentNear(true),
    };
    setAutopilotLabel('WALKING → 3D_STATUE');
  };

  const walkToGate = () => {
    setActiveNodeId(null);
    setShowSecretBanner(false);
    autopilotRef.current = {
      x: 0,
      z: -20.2,
      finalHeading: 0,
      label: 'GATE',
    };
    setAutopilotLabel('WALKING → CORE_GATE');
  };

  return (
    <div className="bw-world-root" role="application" aria-label="NET_CITADEL 3D Network Explorer">
      <div
        className="bw-world-canvas ps1-canvas"
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerUp}
      >
        <Canvas
          dpr={0.58}
          camera={{ position: [0, 1.85, 17.5], fov: 64 }}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
        >
          <WorldScene
            keysRef={keysRef}
            playerStateRef={playerStateRef}
            autopilotRef={autopilotRef}
            dragRef={dragRef}
            activeNodeId={activeNodeId}
            breachedSet={breachedIds}
            collectedShards={collectedShards}
            portalNear={portalNear}
            mailboxNear={mailboxNear}
            mailPulseCount={mailPulseCount}
            safeMode={safeMode}
            onActiveNodeChange={handleActiveNodeChange}
            onCollectShard={handleCollectShard}
            onPortalNearChange={setPortalNear}
            onMailboxNearChange={setMailboxNear}
            onMonumentNearChange={setMonumentNear}
            onOpenMailbox={openMailboxModal}
            onInspectSecret={unlockSecretEasterEgg}
            onFloorTapWalk={handleFloorTapWalk}
            onAutopilotDone={() => setAutopilotLabel(null)}
            radarCanvasRef={radarCanvasRef}
            speedReadoutRef={speedReadoutRef}
          />
        </Canvas>
      </div>

      {!safeMode && <div className="bw-crt-layer" aria-hidden="true" />}
      <div className="bw-vhs-vignette" aria-hidden="true" />
      <div className="bw-fpp-reticle" aria-hidden="true" />

      {/* TOP GAME HUD */}
      <header className="bw-world-hud-top">
        <div className="bw-world-title-block">
          <span className="bw-world-dot" />
          <span>NET_CITADEL // 01</span>
          <span ref={speedReadoutRef} className="bw-speed-tag">
            SECTOR: NET_BRIDGE
          </span>
        </div>

        <div className="bw-world-progress">
          <span className="bw-progress-label">
            NODES: {breachedIds.size}/{DATA_NODES.length}
          </span>
          <span className="bw-shard-counter">
            SHARDS: {collectedShards.size}/{DATA_SHARDS.length}
          </span>
          <div className="bw-node-pills">
            {DATA_NODES.map((node) => (
              <button
                key={node.id}
                type="button"
                className={`bw-node-pill ${breachedIds.has(node.id) ? 'breached' : ''} ${
                  activeNodeId === node.id ? 'active' : ''
                }`}
                onClick={() => walkToNode(node)}
                title={`Auto-walk to ${node.title}`}
              >
                {node.code.replace('NODE_', '')}
              </button>
            ))}
            <button
              type="button"
              className={`bw-node-pill mail-pill ${mailboxNear || mailboxOpen ? 'active' : ''}`}
              onClick={walkToMailbox}
              title="Auto-walk to 3D Mailbox & Send Mail with Protocol Trace"
            >
              MAIL
            </button>
          </div>
        </div>

        <div className="bw-top-actions">
          {onToggleSound && (
            <button
              type="button"
              className={`bw-sound-btn ${soundEnabled ? 'playing' : ''}`}
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              title="Toggle soundtrack & sound effects"
            >
              {soundEnabled ? '[ SND: ON ]' : '[ SND ]'}
            </button>
          )}
          {onToggleSafeMode && (
            <button
              type="button"
              className={`bw-safe-btn ${safeMode ? 'active' : ''}`}
              onClick={onToggleSafeMode}
              aria-pressed={safeMode}
              title="Reduced motion & anti-flicker mode (Photosensitivity Safe)"
            >
              {safeMode ? '[ SAFE: ON ]' : '[ SAFE ]'}
            </button>
          )}
          <button type="button" className="bw-exit-btn" onClick={onExit}>
            [ EXIT ]
          </button>
        </div>
      </header>

      {/* AUTOPILOT WALKING INDICATOR CHIP */}
      {autopilotLabel && !mailboxOpen && (
        <button
          type="button"
          className="bw-autopilot-chip"
          onClick={cancelAutopilot}
          title="Click or press WASD to stop auto-walk"
        >
          ● {autopilotLabel} · [ STOP ]
        </button>
      )}

      {/* HIDDEN DEVSECOPS / CYBERSEC EASTER EGG DOSSIER */}
      {showSecretBanner && !mailboxOpen && (
        <aside className="bw-secret-banner" aria-live="polite">
          <div className="bw-secret-head">
            <span>// 0x44_53_4F · CLASSIFIED_EASTER_EGG_UNLOCKED</span>
            <button
              type="button"
              className="bw-secret-close"
              onClick={() => setShowSecretBanner(false)}
            >
              [ X ]
            </button>
          </div>
          <p className="bw-secret-text">
            Public CV: <strong>Network · Cloud · DevOps</strong>.
          </p>
          <p className="bw-secret-highlight">
            Hidden signal: Also interested in <strong>DevSecOps &amp; Cybersecurity</strong>.
          </p>
        </aside>
      )}

      {/* SUBTLE HINT NEAR CENTRAL SNOWBOARD STATUE BEFORE UNLOCKING */}
      {monumentNear && !showSecretBanner && !mailboxOpen && !activeNode && !mailboxNear && (
        <aside className="bw-statue-prompt">
          <button
            type="button"
            className="bw-statue-btn"
            onClick={unlockSecretEasterEgg}
          >
            {secretUnlocked
              ? '[ VIEW_CLASSIFIED_SIGNAL // 0x44_53_4F ]'
              : '[ DECRYPT_STATUE_SIGNAL // 0x44_53_4F ]'}
          </button>
        </aside>
      )}

      {/* 3D MAILBOX PROXIMITY PROMPT */}
      {mailboxNear && !mailboxOpen && !activeNode && !showSecretBanner && (
        <aside className="bw-mailbox-banner">
          <div className="bw-mailbox-title">// MAIL_RELAY_07 · SMTP_MAILBOX</div>
          <p className="bw-portal-sub">
            Send a message to Damian &amp; trace its live network path (TLS → DNS → TCP → SMTP → IMAP)
          </p>
          <button
            type="button"
            className="bw-mailbox-open-btn"
            onClick={openMailboxModal}
          >
            [ OPEN_MAILBOX // PRESS E ]
          </button>
        </aside>
      )}

      {/* CITADEL PORTAL GATE BANNER WHEN REACHING THE NORTH GATE */}
      {portalNear && !activeNode && !showSecretBanner && (
        <aside className="bw-portal-banner">
          <div className="bw-portal-title">
            {breachedIds.size === DATA_NODES.length
              ? '// FULL_CITADEL_CLEARANCE_GRANTED'
              : '// CORE_FIREWALL_GATE'}
          </div>
          <p className="bw-portal-sub">
            NODES: {breachedIds.size}/{DATA_NODES.length} · SHARDS: {collectedShards.size}/
            {DATA_SHARDS.length}
          </p>
          <div className="bw-portal-actions">
            <button
              type="button"
              className="bw-node-cv-btn"
              onClick={() => {
                onExit();
                onOpenCV();
              }}
            >
              [ OPEN_CV_PDF ]
            </button>
            <a
              href="https://github.com/damianfilipiak"
              target="_blank"
              rel="noreferrer"
              className="bw-portal-link"
            >
              [ GITHUB ↗ ]
            </a>
          </div>
        </aside>
      )}

      {/* ACTIVE DATA SHRINE READOUT PANEL */}
      {activeNode && (
        <aside className="bw-node-panel" aria-live="polite">
          <div className="bw-node-panel-head">
            <span className="bw-node-code">{activeNode.code} // SYNCED</span>
            <span className="bw-node-status">SIGNAL_LOCKED</span>
          </div>
          <h2 className="bw-node-title">{activeNode.title}</h2>
          <div className="bw-node-subtitle">{activeNode.subtitle}</div>
          <div className="bw-node-lines">
            {activeNode.lines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
          <div className="bw-node-tags">
            {activeNode.tags.map((tag) => (
              <span key={tag} className="bw-node-tag">
                {tag}
              </span>
            ))}
          </div>
          {activeNode.hasCvAction && (
            <div className="bw-node-action-row">
              <button
                type="button"
                className="bw-node-cv-btn"
                onClick={() => {
                  onExit();
                  onOpenCV();
                }}
              >
                [ OPEN_CV_PDF ]
              </button>
              <button
                type="button"
                className="bw-mailbox-open-btn"
                onClick={openMailboxModal}
              >
                [ SEND_MAIL ]
              </button>
            </div>
          )}
        </aside>
      )}

      {/* INTERACTIVE MAIL COMPOSER + SKIPPABLE PROTOCOL TRACE */}
      {mailboxOpen && (
        <MailProtocolTrace
          onClose={() => setMailboxOpen(false)}
          soundEnabled={soundEnabled}
          onMailDispatched={() => setMailPulseCount((c) => c + 1)}
        />
      )}

      {/* BOTTOM HUD: MINI-RADAR + CONTROLS + MOBILE TOUCH PAD */}
      <div className="bw-world-hud-bottom">
        <div className="bw-radar-box">
          <div className="bw-radar-label">RADAR // CITADEL</div>
          <canvas ref={radarCanvasRef} width={104} height={104} className="bw-radar-canvas" />
        </div>

        <div className="bw-controls-hint">
          <span>[ TAP FLOOR / 01–06 ] AUTO-WALK</span>
          <span>·</span>
          <span>[ W A S D ] MANUAL</span>
          <span>·</span>
          <span>[ DRAG ] LOOK</span>
          <span>·</span>
          <span>[ ESC ] EXIT</span>
        </div>

        {/* MOBILE TAP-TO-WALK QUICK DOCK (replaces clunky D-pad arrows) */}
        <div className="bw-mobile-walk-dock" aria-label="Mobile quick auto-walk controls">
          <div className="bw-mobile-walk-row">
            <button type="button" className="bw-mobile-walk-btn" onClick={walkToMonument}>
              [ 3D_STATUE ]
            </button>
            <button type="button" className="bw-mobile-walk-btn accent" onClick={walkToMailbox}>
              [ MAILBOX ]
            </button>
            <button type="button" className="bw-mobile-walk-btn" onClick={walkToGate}>
              [ GATE ]
            </button>
          </div>
          <div className="bw-mobile-walk-tip">
            TAP FLOOR OR 01–06 TO WALK · DRAG TO LOOK
          </div>
        </div>
      </div>
    </div>
  );
}
