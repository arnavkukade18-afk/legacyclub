import * as React from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildLegacyMascot } from '../game/buildMascot';
import { createFrameScheduler, detectSoftwareWebGL } from '../game/glUtils';

interface MascotHero3DProps {
  className?: string;
}

export function MascotHero3D({ className }: MascotHero3DProps) {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = React.useState(false);

  React.useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Test probe for software renderer before creating main renderer
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    const isSoftwareGl = probeGl ? detectSoftwareWebGL(probeGl) : false;

    const width = Math.max(container.clientWidth || 380, 220);
    const height = Math.max(container.clientHeight || 380, 220);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    const scene = new THREE.Scene();

    // Studio IBL environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.15, 4.9);

    // Three-point + cool hemisphere studio lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.3);
    keyLight.position.set(3.5, 4.2, 4.5);
    scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x38bdf8, 1.5);
    cyanRim.position.set(-4.0, 2.0, -2.5);
    scene.add(cyanRim);

    const limeFill = new THREE.PointLight(0xa3e635, 2.6, 12);
    limeFill.position.set(2.2, -1.6, 2.5);
    scene.add(limeFill);

    // Mascot assembly
    const mascot = buildLegacyMascot();
    mascot.root.scale.setScalar(1.06);
    scene.add(mascot.root);

    // Orbiting geometric builder shards (cubes, octahedra, glowing nodes)
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const shardColors = [0xa3e635, 0x38bdf8, 0xf59e0b, 0xfb7185];
    const shardGeos = [
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.BoxGeometry(0.17, 0.17, 0.17),
      new THREE.TetrahedronGeometry(0.15, 0),
    ];
    const shardMats = shardColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.45,
          metalness: 0.5,
          roughness: 0.25,
        })
    );

    const shards: Array<{
      mesh: THREE.Mesh;
      radius: number;
      speed: number;
      phase: number;
      yAmp: number;
      yBase: number;
    }> = [];

    for (let i = 0; i < 8; i++) {
      const geo = shardGeos[i % shardGeos.length];
      const mat = shardMats[i % shardMats.length];
      const mesh = new THREE.Mesh(geo, mat);
      const radius = 1.68 + (i % 3) * 0.28;
      const phase = (i / 8) * Math.PI * 2;
      const yBase = ((i % 4) - 1.5) * 0.45;
      orbitGroup.add(mesh);
      shards.push({
        mesh,
        radius,
        speed: 0.35 + (i % 3) * 0.12,
        phase,
        yAmp: 0.22 + (i % 2) * 0.14,
        yBase,
      });
    }

    // Soft floating glow ring platform below mascot
    const baseRingGeo = new THREE.TorusGeometry(1.15, 0.018, 10, 64);
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.28,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.65;
    scene.add(baseRing);

    const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      pointer.tx = THREE.MathUtils.clamp(nx, -1.4, 1.4);
      pointer.ty = THREE.MathUtils.clamp(ny, -1.2, 1.2);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth || 380, 220);
      const h = Math.max(container.clientHeight || 380, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let lastTime = performance.now();
    let elapsed = 0;

    const scheduler = createFrameScheduler(renderer.getContext(), isSoftwareGl);
    scheduler.start((now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!reduceMotion) {
        elapsed += dt;
      }

      // Smooth cursor look-at
      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.tx, 4.5, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.ty, 4.5, dt);

      mascot.root.position.y = Math.sin(elapsed * 2.1) * 0.14;
      mascot.root.rotation.y = pointer.x * 0.42 + Math.sin(elapsed * 0.65) * 0.16;
      mascot.root.rotation.x = pointer.y * 0.24;

      // Gyro rings spin smoothly in counter-directions
      mascot.gyroRing.rotation.z = elapsed * 0.85;
      mascot.outerRing.rotation.z = -elapsed * 0.62;
      mascot.outerRing.rotation.x = Math.PI * 0.58 + Math.sin(elapsed * 0.8) * 0.18;

      // Antenna tip spin
      mascot.leftAntennaTip.rotation.y = elapsed * 2.4;
      mascot.rightAntennaTip.rotation.y = -elapsed * 2.4;

      // Thruster flicker
      const flamePulse = 0.86 + Math.sin(elapsed * 18) * 0.16;
      mascot.thrusterFlame.scale.set(1, flamePulse, 1);

      // Cute periodic eye blink
      const blinkCycle = elapsed % 4.4;
      const eyeScaleY = blinkCycle > 4.18 && blinkCycle < 4.34 ? 0.14 : 1.0;
      mascot.leftEye.scale.y = THREE.MathUtils.damp(mascot.leftEye.scale.y, eyeScaleY, 26, dt);
      mascot.rightEye.scale.y = THREE.MathUtils.damp(mascot.rightEye.scale.y, eyeScaleY, 26, dt);

      // Orbit shards
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const angle = elapsed * s.speed + s.phase;
        s.mesh.position.set(
          Math.cos(angle) * s.radius,
          s.yBase + Math.sin(elapsed * 1.6 + s.phase) * s.yAmp,
          Math.sin(angle) * s.radius * 0.72
        );
        s.mesh.rotation.x = elapsed * (0.9 + (i % 3) * 0.2);
        s.mesh.rotation.y = elapsed * (1.1 + (i % 2) * 0.35);
      }

      baseRing.scale.setScalar(0.95 + Math.sin(elapsed * 2.1) * 0.06);

      renderer.render(scene, camera);
    });

    return () => {
      scheduler.stop();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      mascot.dispose();
      for (const g of shardGeos) g.dispose();
      for (const m of shardMats) m.dispose();
      baseRingGeo.dispose();
      baseRingMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className={className}>
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-28 h-28 rounded-full bg-[#0E1218] border-2 border-[#A3E635] flex items-center justify-center gap-3 shadow-2xl">
            <span className="bot-eye-blink w-3.5 h-5 rounded-full bg-[#A3E635]" />
            <span className="bot-eye-blink w-3.5 h-5 rounded-full bg-[#A3E635]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={className}
      aria-label="Interactive 3D Legacy Bot Mascot"
      role="img"
    />
  );
}
