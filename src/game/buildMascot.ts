import * as THREE from 'three';

export interface MascotRig {
  root: THREE.Group;
  body: THREE.Group;
  gyroRing: THREE.Mesh;
  outerRing: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  eyeMaterial: THREE.MeshStandardMaterial;
  thrusterFlame: THREE.Mesh;
  thrusterRing: THREE.Mesh;
  shieldBubble: THREE.Mesh;
  magnetRing: THREE.Mesh;
  leftAntennaTip: THREE.Mesh;
  rightAntennaTip: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds the composite 3D Legacy Club Orb Bot mascot:
 * obsidian visor sphere, brushed lime gyro ring, cyan halo ring,
 * glowing blinking eyes, dual side antenna pods, rear stepped emblem,
 * hover thruster cone + plasma ring, plus shield & magnet VFX shells.
 */
export function buildLegacyMascot(options?: { withShield?: boolean; withMagnet?: boolean }): MascotRig {
  const root = new THREE.Group();
  root.name = 'legacy_mascot';

  const body = new THREE.Group();
  root.add(body);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Materials
  const shellMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x10151e,
      metalness: 0.52,
      roughness: 0.24,
    })
  );

  const visorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x05080d,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );

  const limeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      emissive: 0x65a30d,
      emissiveIntensity: 0.55,
      metalness: 0.55,
      roughness: 0.22,
    })
  );

  const cyanMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      metalness: 0.45,
      roughness: 0.25,
    })
  );

  const amberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.6,
      roughness: 0.25,
    })
  );

  const eyeMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9f99d,
      emissive: 0xa3e635,
      emissiveIntensity: 2.1,
      roughness: 0.15,
      metalness: 0.05,
    })
  );

  const metalDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x263142,
      metalness: 0.78,
      roughness: 0.3,
    })
  );

  // 1. Core spherical body
  const headGeo = track(new THREE.SphereGeometry(0.76, 36, 28));
  const head = new THREE.Mesh(headGeo, shellMat);
  head.castShadow = true;
  head.receiveShadow = true;
  body.add(head);

  // 2. Front glossy visor face-plate
  const visorGeo = track(new THREE.SphereGeometry(0.68, 32, 24, 0, Math.PI * 2, 0.28, 1.8));
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.scale.set(0.92, 0.86, 0.52);
  visor.position.set(0, 0.02, 0.44);
  visor.rotation.x = -0.05;
  body.add(visor);

  // 3. Visor trim bezel
  const bezelGeo = track(new THREE.TorusGeometry(0.56, 0.042, 16, 48));
  const bezel = new THREE.Mesh(bezelGeo, limeMat);
  bezel.position.set(0, 0.02, 0.5);
  bezel.scale.set(1.06, 0.9, 0.8);
  body.add(bezel);

  // 4. Expressive glowing pill eyes (oriented along +Z)
  const eyeGeo = track(new THREE.CapsuleGeometry(0.088, 0.145, 10, 16));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMaterial);
  leftEye.position.set(-0.22, 0.06, 0.75);
  leftEye.rotation.y = -0.18;
  body.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMaterial);
  rightEye.position.set(0.22, 0.06, 0.75);
  rightEye.rotation.y = 0.18;
  body.add(rightEye);

  // 5. Cheek micro-accents (warm amber smile pips for charm)
  const cheekGeo = track(new THREE.SphereGeometry(0.045, 12, 12));
  const leftCheek = new THREE.Mesh(cheekGeo, cyanMat);
  leftCheek.position.set(-0.37, -0.14, 0.66);
  leftCheek.scale.set(1.3, 0.7, 0.6);
  body.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, cyanMat);
  rightCheek.position.set(0.37, -0.14, 0.66);
  rightCheek.scale.set(1.3, 0.7, 0.6);
  body.add(rightCheek);

  // 6. Side ear-pods & antennas
  const earGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 20));
  const leftEar = new THREE.Mesh(earGeo, metalDarkMat);
  leftEar.rotation.z = Math.PI / 2;
  leftEar.position.set(-0.78, 0.04, 0);
  body.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, metalDarkMat);
  rightEar.rotation.z = Math.PI / 2;
  rightEar.position.set(0.78, 0.04, 0);
  body.add(rightEar);

  const earCapGeo = track(new THREE.TorusGeometry(0.145, 0.028, 12, 24));
  const leftEarCap = new THREE.Mesh(earCapGeo, limeMat);
  leftEarCap.rotation.y = Math.PI / 2;
  leftEarCap.position.set(-0.87, 0.04, 0);
  body.add(leftEarCap);

  const rightEarCap = new THREE.Mesh(earCapGeo, limeMat);
  rightEarCap.rotation.y = Math.PI / 2;
  rightEarCap.position.set(0.87, 0.04, 0);
  body.add(rightEarCap);

  const stalkGeo = track(new THREE.CylinderGeometry(0.028, 0.036, 0.36, 12));
  const leftStalk = new THREE.Mesh(stalkGeo, metalDarkMat);
  leftStalk.position.set(-0.8, 0.34, -0.02);
  leftStalk.rotation.z = 0.24;
  body.add(leftStalk);

  const rightStalk = new THREE.Mesh(stalkGeo, metalDarkMat);
  rightStalk.position.set(0.8, 0.34, -0.02);
  rightStalk.rotation.z = -0.24;
  body.add(rightStalk);

  const tipGeo = track(new THREE.OctahedronGeometry(0.088, 0));
  const leftAntennaTip = new THREE.Mesh(tipGeo, cyanMat);
  leftAntennaTip.position.set(-0.85, 0.56, -0.02);
  body.add(leftAntennaTip);

  const rightAntennaTip = new THREE.Mesh(tipGeo, amberMat);
  rightAntennaTip.position.set(0.85, 0.56, -0.02);
  body.add(rightAntennaTip);

  // 7. Rear stepped Legacy badge (visible when running forward in 3rd person!)
  const packGeo = track(new THREE.BoxGeometry(0.62, 0.52, 0.22));
  const pack = new THREE.Mesh(packGeo, metalDarkMat);
  pack.position.set(0, 0.02, -0.7);
  pack.castShadow = true;
  body.add(pack);

  const step1Geo = track(new THREE.BoxGeometry(0.14, 0.12, 0.06));
  const step1 = new THREE.Mesh(step1Geo, limeMat);
  step1.position.set(-0.14, -0.1, -0.82);
  body.add(step1);

  const step2Geo = track(new THREE.BoxGeometry(0.14, 0.24, 0.06));
  const step2 = new THREE.Mesh(step2Geo, limeMat);
  step2.position.set(0, -0.04, -0.82);
  body.add(step2);

  const step3Geo = track(new THREE.BoxGeometry(0.14, 0.36, 0.06));
  const step3 = new THREE.Mesh(step3Geo, cyanMat);
  step3.position.set(0.14, 0.02, -0.82);
  body.add(step3);

  // 8. Orbiting Gyro Rings (gives unmistakable 3D silhouette & motion)
  const gyroGeo = track(new THREE.TorusGeometry(1.06, 0.036, 14, 64));
  const gyroRing = new THREE.Mesh(gyroGeo, limeMat);
  gyroRing.rotation.x = Math.PI * 0.42;
  gyroRing.rotation.y = 0.22;
  root.add(gyroRing);

  const outerRingGeo = track(new THREE.TorusGeometry(1.22, 0.022, 12, 64));
  const outerRing = new THREE.Mesh(outerRingGeo, cyanMat);
  outerRing.rotation.x = Math.PI * 0.58;
  outerRing.rotation.y = -0.35;
  root.add(outerRing);

  // 9. Bottom Hover Thruster & Flame
  const thrusterBaseGeo = track(new THREE.CylinderGeometry(0.32, 0.22, 0.22, 20));
  const thrusterBase = new THREE.Mesh(thrusterBaseGeo, metalDarkMat);
  thrusterBase.position.set(0, -0.78, 0);
  body.add(thrusterBase);

  const thrusterRingGeo = track(new THREE.TorusGeometry(0.24, 0.035, 12, 28));
  const thrusterRing = new THREE.Mesh(thrusterRingGeo, cyanMat);
  thrusterRing.rotation.x = Math.PI / 2;
  thrusterRing.position.set(0, -0.9, 0);
  body.add(thrusterRing);

  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flameGeo = track(new THREE.ConeGeometry(0.21, 0.58, 16));
  const thrusterFlame = new THREE.Mesh(flameGeo, flameMat);
  thrusterFlame.rotation.x = Math.PI;
  thrusterFlame.position.set(0, -1.18, 0);
  body.add(thrusterFlame);

  // 10. Shield Bubble VFX (for gameplay)
  const shieldMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const shieldGeo = track(new THREE.IcosahedronGeometry(1.38, 2));
  const shieldBubble = new THREE.Mesh(shieldGeo, shieldMat);
  shieldBubble.visible = Boolean(options?.withShield);
  root.add(shieldBubble);

  // 11. Magnet Ring VFX (for gameplay)
  const magnetMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const magnetGeo = track(new THREE.TorusGeometry(1.65, 0.045, 10, 48));
  const magnetRing = new THREE.Mesh(magnetGeo, magnetMat);
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.visible = Boolean(options?.withMagnet);
  root.add(magnetRing);

  return {
    root,
    body,
    gyroRing,
    outerRing,
    leftEye,
    rightEye,
    eyeMaterial,
    thrusterFlame,
    thrusterRing,
    shieldBubble,
    magnetRing,
    leftAntennaTip,
    rightAntennaTip,
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
