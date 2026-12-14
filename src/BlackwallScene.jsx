import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';

/* ============================================================================
   1. CYBERPUNK 2077 — THE BLACKWALL MONOLITH (~50% Curved Arc Behind Rider)
   Towering crimson digital firewall barrier with dense micro-voxel columns,
   fractured black-red void tears & smooth horizontal feathering into pure black.
   ============================================================================ */
const BLACKWALL_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BLACKWALL_FRAG = `
  uniform float uTime;
  uniform float uSafeMode;
  varying vec2 vUv;

  float hash11(float p) {
    return fract(sin(p * 127.1) * 43758.5453123);
  }

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 uv = vUv;
    vec2 centered = uv - 0.5;

    // Towering monolithic wall (~50% arc behind subject) with feathered side & top edges
    float spireCol = floor(uv.x * 92.0);
    float spireNoise = hash11(spireCol) * 0.22 + noise(vec2(uv.x * 11.0, uTime * 0.14)) * 0.14;
    float wallTop = 0.74 + spireNoise;
    float wallMaskTop = smoothstep(wallTop, wallTop - 0.24, uv.y);
    float wallMaskBottom = smoothstep(0.02, 0.24, uv.y);
    float wallMaskX = smoothstep(0.5, 0.22, abs(centered.x));
    float wallMask = wallMaskTop * wallMaskBottom * wallMaskX;

    // Subtle erratic horizontal Blackwall glitch tear (disabled in Safe Mode)
    float glitchBand = floor(uv.y * 34.0);
    float glitchTick = floor(uTime * 7.0);
    float tearTrigger = step(0.93, hash11(glitchBand + glitchTick * 1.31)) * (1.0 - uSafeMode);
    float tearOffset = (hash11(glitchBand * 3.1 + glitchTick) - 0.5) * 0.045 * tearTrigger;
    vec2 gUv = vec2(uv.x + tearOffset, uv.y);

    // Dense micro-voxel NetWatch firewall matrix
    vec2 cellGrid = vec2(144.0, 68.0);
    vec2 cellId = floor(gUv * cellGrid);
    vec2 cellLocal = fract(gUv * cellGrid);

    float colSpeed = (0.65 + hash11(cellId.x) * 1.4) * mix(1.0, 0.08, uSafeMode);
    float colPhase = floor(gUv.y * cellGrid.y - uTime * colSpeed * 3.0);
    float voxelVal = hash21(vec2(cellId.x, colPhase));

    float borderX = smoothstep(0.08, 0.22, cellLocal.x) * smoothstep(0.92, 0.78, cellLocal.x);
    float borderY = smoothstep(0.1, 0.24, cellLocal.y) * smoothstep(0.9, 0.76, cellLocal.y);
    float voxelShape = borderX * borderY;

    // Dark void fractures clawing through the crimson barrier
    float n1 = noise(vec2(gUv.x * 6.0, gUv.y * 3.6 - uTime * mix(0.18, 0.03, uSafeMode)));
    float n2 = noise(vec2(gUv.x * 14.0 + 4.0, gUv.y * 9.5 + uTime * mix(0.26, 0.04, uSafeMode)));
    float turbulence = n1 * 0.65 + n2 * 0.35;
    float voidCrack = smoothstep(0.32, 0.62, turbulence);

    float coreGlow = exp(-abs(uv.y - 0.43) * 4.0) * exp(-abs(centered.x) * 2.5);
    float emberSparks = step(0.90, voxelVal) * voxelShape * (1.0 - uSafeMode);
    float midData = smoothstep(0.45, 0.88, voxelVal) * voxelShape * mix(1.0, 0.45, uSafeMode);

    vec3 deepCrimson = vec3(0.46, 0.0, 0.06);
    vec3 blackwallRed = vec3(0.96, 0.04, 0.14);
    vec3 hotEmber = vec3(1.0, 0.34, 0.16);
    vec3 whiteHot = vec3(1.0, 0.82, 0.82);

    vec3 col = deepCrimson * (0.35 + voidCrack * 0.85) * coreGlow * 1.35;
    col += blackwallRed * midData * voidCrack * 0.95;
    col += mix(blackwallRed, hotEmber, 0.6) * emberSparks * (0.8 + coreGlow * 1.4);
    col += mix(blackwallRed, whiteHot, 0.45) * tearTrigger * voxelShape * 0.75;

    float filament = smoothstep(0.95, 1.0, sin(gUv.x * 260.0 + hash11(cellId.x) * 6.28));
    col += blackwallRed * filament * (0.25 + 0.35 * sin(gUv.y * 18.0 - uTime * 3.0)) * voidCrack;

    float alpha = clamp((length(col) * 0.85 + coreGlow * 0.3) * wallMask, 0.0, 0.94);
    gl_FragColor = vec4(col * wallMask, alpha);
  }
`;

/* ============================================================================
   2. TRUE CYBERPUNK 2077 HOLOGRAM / BLACKWALL CONSTRUCT SHADER
   Behaves like a genuine projected cyberspace hologram:
   - Stationary projection (NO bobblehead mouse-following tilt)
   - Fine volumetric scan-threads, luminous crimson-ember Fresnel silhouette
   - Periodic organic holographic signal flickers & vertical scan-beam
   - Hovering or clicking the hologram triggers an in-place signal interference
     ripple & chromatic static destabilization pulse
   ============================================================================ */
const HOLO_CONSTRUCT_VERT = `
  uniform float uTime;
  uniform float uDisturb;
  uniform float uSafeMode;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;

  float hash11(float p) {
    return fract(sin(p * 127.1) * 43758.5453123);
  }

  void main() {
    vec3 pos = position;

    // Periodic holographic signal desync (completely off in Safe Mode)
    float periodicPulse = smoothstep(0.94, 1.0, sin(uTime * 1.9) * sin(uTime * 5.3));
    float disturb = clamp(periodicPulse * 0.65 + uDisturb, 0.0, 1.4) * (1.0 - uSafeMode);

    float tick = floor(uTime * 18.0);
    float band = floor(pos.y * 30.0);
    float sliceHit = step(0.92 - disturb * 0.24, hash11(band + tick * 0.73)) * (1.0 - uSafeMode);
    pos.x += (hash11(band * 2.3 + tick) - 0.5) * (0.016 + disturb * 0.038) * sliceHit;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const HOLO_CONSTRUCT_FRAG = `
  uniform float uTime;
  uniform float uDisturb;
  uniform float uPulseTime;
  uniform float uSafeMode;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;

  float hash11(float p) {
    return fract(sin(p * 127.1) * 43758.5453123);
  }

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewDir);
    float ndotv = abs(dot(n, v));

    // Translucent hologram core with sharp glowing Fresnel contour
    float fresnelSharp = pow(1.0 - ndotv, 2.55);
    float fresnelSoft = pow(1.0 - ndotv, 1.25);

    // Delicate high-frequency holographic projection scanlines (calm & steady in Safe Mode)
    float fineScan = mix(sin(vWorldPos.y * 155.0 - uTime * 5.2) * 0.5 + 0.5, 0.75, uSafeMode);
    float holoBand = mix(sin(vWorldPos.y * 28.0 + uTime * 1.4) * 0.5 + 0.5, 0.8, uSafeMode);
    float verticalGrain = sin((vWorldPos.x + vWorldPos.z) * 95.0) * 0.5 + 0.5;

    // Subtle living digital point-cloud shimmer (disabled in Safe Mode)
    vec2 voxel = floor(vec2((vWorldPos.x + vWorldPos.z) * 34.0, vWorldPos.y * 44.0));
    float sparkle = step(0.84 - uDisturb * 0.14, hash21(voxel + floor(uTime * 12.0) * 0.17)) * (1.0 - uSafeMode);

    // Continuous rising hologram projector beam (disabled in Safe Mode)
    float beamY = mod(uTime * 0.85, 3.4) - 1.7;
    float scanBeam = exp(-abs(vWorldPos.y - beamY) * 6.0) * (1.0 - uSafeMode);

    // Click/touch holographic scan shockwave (disabled in Safe Mode)
    float shockY = -1.6 + uPulseTime * 3.6;
    float shockWave = exp(-abs(vWorldPos.y - shockY) * 7.5) * step(uPulseTime, 1.15) * (1.0 - smoothstep(0.75, 1.15, uPulseTime)) * (1.0 - uSafeMode);

    // Organic projection flicker (completely flat 1.0 in Safe Mode)
    float signalFlicker = mix(0.91 + 0.09 * sin(uTime * 31.0) * sin(uTime * 11.0), 1.0, uSafeMode);
    float formShade = max(dot(n, normalize(vec3(0.5, 0.75, 0.6))), 0.0);

    vec3 darkBody = vec3(0.05, 0.004, 0.012);
    vec3 deepRed = vec3(0.76, 0.02, 0.12);
    vec3 brightCrimson = vec3(1.0, 0.1, 0.22);
    vec3 emberGold = vec3(1.0, 0.42, 0.22);
    vec3 whiteHot = vec3(1.0, 0.88, 0.9);

    vec3 color = darkBody;
    color += deepRed * (0.16 + formShade * 0.32) * (0.58 + fineScan * 0.42) * (0.85 + holoBand * 0.15);
    color += brightCrimson * fresnelSoft * 0.78;
    color += mix(brightCrimson, emberGold, 0.42) * fresnelSharp * (1.85 + uDisturb * 0.8);
    color += mix(brightCrimson, whiteHot, 0.45) * sparkle * (0.45 + fresnelSoft * 0.75) * (0.7 + verticalGrain * 0.3);
    color += mix(brightCrimson, emberGold, 0.55) * scanBeam * 0.9;
    color += mix(emberGold, whiteHot, 0.65) * shockWave * 1.45;
    color *= signalFlicker;

    // Genuine see-through hologram alpha with bright edge definition
    float alpha = clamp((0.36 + fresnelSoft * 0.54 + scanBeam * 0.2 + shockWave * 0.3) * signalFlicker, 0.3, 0.96);
    gl_FragColor = vec4(color, alpha);
  }
`;

function BlackwallBackdrop({ safeMode }) {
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
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05) * (safeMode ? 0.2 : 1.0);
      matRef.current.uniforms.uSafeMode.value = safeMode ? 1.0 : 0.0;
    }
  });

  // Curved ~50% arc (165 deg) centered behind the rider — looks monumental from the front & mobile without a closed 360 tunnel
  return (
    <mesh position={[0, 0.3, 0.4]}>
      <cylinderGeometry
        args={[6.0, 6.0, 8.0, 32, 1, true, Math.PI * 0.54, Math.PI * 0.92]}
      />
      <shaderMaterial
        ref={matRef}
        vertexShader={BLACKWALL_VERT}
        fragmentShader={BLACKWALL_FRAG}
        uniforms={uniforms}
        transparent
        side={THREE.BackSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// Cyberspace floor grid + subtle holographic projector emitter ring under the snowboard
function CyberspaceFloor({ viewportMode, safeMode }) {
  const ringRef = useRef(null);
  const yPos = viewportMode === 'mobile' ? -1.42 : -1.36;

  useFrame((state) => {
    if (ringRef.current) {
      const s = safeMode ? 1 : 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.025;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[0, yPos, 0]}>
      <gridHelper args={[22, 34, '#ff1738', '#33040c']} position={[0, 0, -1.2]} />
      {/* Outer hologram emitter ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[1.16, 1.19, 48]} />
        <meshBasicMaterial
          color="#ff1738"
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Inner projector core */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[1.15, 48]} />
        <meshBasicMaterial
          color="#ff1738"
          transparent
          opacity={0.075}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function CyberspaceEmbers({ isMobile }) {
  const pointsRef = useRef(null);
  const count = isMobile ? 28 : 54;

  const { positions, colors, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const angle = ((i * 137.508) % 360) * (Math.PI / 180);
      const radius = 1.65 + (((i * 53) % 100) / 100) * 3.4;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = (((i * 37) % 100) / 100) * 4.8 - 2.2;
      pos[i * 3 + 2] = Math.sin(angle) * radius - 0.6;

      const isIce = i % 7 === 0;
      col[i * 3] = isIce ? 0.25 : 1.0;
      col[i * 3 + 1] = isIce ? 0.88 : 0.08 + (i % 4) * 0.05;
      col[i * 3 + 2] = isIce ? 1.0 : 0.16;

      spd[i] = 0.14 + (((i * 29) % 100) / 100) * 0.24;
    }

    return { positions: pos, colors: col, speeds: spd };
  }, [count]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const attr = pointsRef.current.geometry.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < count; i++) {
      let y = arr[i * 3 + 1] + speeds[i] * dt;
      if (y > 2.6) y = -2.2;
      arr[i * 3 + 1] = y;
    }
    attr.needsUpdate = true;
    pointsRef.current.rotation.y += dt * 0.04;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        vertexColors
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// Stationary projected hologram construct — flickers & sends a scan shockwave when hovered or clicked (no mouse-following tilt)
function SnowboarderModel({ viewportMode, safeMode }) {
  const { scene } = useGLTF('/snowboard.glb');
  const constructMatRef = useRef(null);
  const hoverTargetRef = useRef(0);
  const disturbSmoothRef = useRef(0);
  const pulseTimeRef = useRef(2.0); // > 1.15 = idle

  const normalization = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    return { center, maxDim };
  }, [scene]);

  const targetHeight =
    viewportMode === 'mobile' ? 2.55 : viewportMode === 'tablet' ? 2.5 : 2.68;
  const scale = targetHeight / normalization.maxDim;
  const yOffset = viewportMode === 'mobile' ? 0.02 : 0.06;

  useEffect(() => {
    const constructMat = new THREE.ShaderMaterial({
      vertexShader: HOLO_CONSTRUCT_VERT,
      fragmentShader: HOLO_CONSTRUCT_FRAG,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uDisturb: { value: 0 },
        uPulseTime: { value: 2.0 },
        uSafeMode: { value: 0 },
      },
    });
    constructMatRef.current = constructMat;

    scene.traverse((child) => {
      if (child.isMesh) {
        child.material = constructMat;
      }
    });

    return () => {
      constructMat.dispose();
      constructMatRef.current = null;
    };
  }, [scene]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    disturbSmoothRef.current = THREE.MathUtils.lerp(
      disturbSmoothRef.current,
      safeMode ? 0 : hoverTargetRef.current,
      0.12
    );

    if (pulseTimeRef.current < 2.0) {
      pulseTimeRef.current += dt * 1.45;
    }

    if (constructMatRef.current) {
      constructMatRef.current.uniforms.uTime.value += dt * (safeMode ? 0.15 : 1.0);
      constructMatRef.current.uniforms.uDisturb.value = safeMode
        ? 0
        : disturbSmoothRef.current + (pulseTimeRef.current < 0.8 ? 0.75 : 0);
      constructMatRef.current.uniforms.uPulseTime.value = safeMode ? 2.0 : pulseTimeRef.current;
      constructMatRef.current.uniforms.uSafeMode.value = safeMode ? 1.0 : 0.0;
    }
  });

  const triggerHoloPulse = () => {
    if (!safeMode) pulseTimeRef.current = 0;
  };

  return (
    <Float
      speed={safeMode ? 0 : 1.35}
      rotationIntensity={safeMode ? 0 : 0.14}
      floatIntensity={safeMode ? 0 : 0.24}
    >
      <group
        scale={scale}
        position={[0, yOffset, 0]}
        rotation={[0, Math.PI * 0.36, 0]}
        onPointerOver={() => {
          hoverTargetRef.current = 0.85;
          triggerHoloPulse();
        }}
        onPointerOut={() => {
          hoverTargetRef.current = 0;
        }}
        onClick={triggerHoloPulse}
      >
        <primitive
          object={scene}
          position={[
            -normalization.center.x,
            -normalization.center.y,
            -normalization.center.z,
          ]}
        />
      </group>
    </Float>
  );
}

useGLTF.preload('/snowboard.glb');

export default function BlackwallScene({
  viewportMode,
  paused,
  safeMode = false,
}) {
  const isMobile = viewportMode === 'mobile';

  return (
    <Canvas
      frameloop={paused ? 'demand' : 'always'}
      dpr={isMobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0.14, isMobile ? 5.15 : 5.1], fov: 38 }}
      gl={{
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      }}
    >
      <fog attach="fog" args={['#000000', 5.2, 12.8]} />

      <ambientLight intensity={0.45} />
      <directionalLight
        position={[3.5, 4.8, 4.5]}
        intensity={1.8}
        color="#e8f3ff"
      />
      <directionalLight
        position={[-2.2, 2.2, -4.5]}
        intensity={4.4}
        color="#ff1430"
      />
      <pointLight
        position={[2.8, -0.4, -2.6]}
        intensity={3.2}
        distance={10}
        color="#ff2a18"
      />

      <BlackwallBackdrop safeMode={safeMode} />
      <CyberspaceFloor viewportMode={viewportMode} safeMode={safeMode} />
      {!safeMode && <CyberspaceEmbers isMobile={isMobile} />}

      <React.Suspense fallback={null}>
        <SnowboarderModel viewportMode={viewportMode} safeMode={safeMode} />
      </React.Suspense>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableRotate={!isMobile}
        autoRotate={!paused && !safeMode}
        autoRotateSpeed={0.62}
        minPolarAngle={Math.PI * 0.35}
        maxPolarAngle={Math.PI * 0.6}
      />
    </Canvas>
  );
}
