/* FUNDANICS — White Singularity scene.
   A lightweight, procedural Three.js scene paired with the existing observatory renderer.
   This is a visual simulation, not a physical ray-tracing model. */
export function createWhiteSingularity(THREE, scene, options = {}) {
  const lowEnd = !!options.lowEnd;
  const group = new THREE.Group();
  group.name = "FUNDANICS White Singularity";
  group.visible = false;
  scene.add(group);

  const diskPlane = new THREE.Group();
  diskPlane.rotation.x = 1.14;
  diskPlane.rotation.z = -0.10;
  group.add(diskPlane);

  const diskMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMix: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: [
      "varying vec2 vDiskPos;",
      "void main(){",
      "  vDiskPos = position.xy;",
      "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uTime;",
      "uniform float uMix;",
      "varying vec2 vDiskPos;",
      "void main(){",
      "  float r = length(vDiskPos);",
      "  float a = atan(vDiskPos.y, vDiskPos.x);",
      "  float inner = smoothstep(3.18, 3.58, r);",
      "  float outer = 1.0 - smoothstep(8.15, 9.42, r);",
      "  float radial = inner * outer;",
      "  float spiralA = sin(a * 15.0 - uTime * 1.55 + r * 3.6 + sin(a * 4.0 - uTime * 0.7) * 0.8);",
      "  float spiralB = sin(a * 31.0 - uTime * 2.25 - r * 5.3);",
      "  float turbulence = 0.5 + 0.30 * spiralA + 0.20 * spiralB;",
      "  float bands = smoothstep(-0.45, 0.78, turbulence);",
      "  float innerHeat = exp(-abs(r - 3.85) * 0.88);",
      "  float outerDust = exp(-abs(r - 6.6) * 0.42);",
      "  vec3 cold = vec3(0.28, 0.34, 0.43);",
      "  vec3 silver = vec3(1.15, 1.22, 1.30);",
      "  vec3 champagne = vec3(1.55, 0.96, 0.53);",
      "  vec3 hot = vec3(2.45, 2.05, 1.48);",
      "  vec3 col = mix(cold, silver, bands);",
      "  col = mix(col, champagne, clamp(innerHeat * 0.82 + outerDust * 0.16, 0.0, 0.9));",
      "  col = mix(col, hot, clamp(innerHeat * bands * 0.65, 0.0, 0.88));",
      "  float flicker = 0.78 + 0.22 * sin(uTime * 2.0 + a * 7.0 + r * 2.0);",
      "  float alpha = radial * (0.16 + 0.66 * bands) * flicker * uMix;",
      "  if(alpha < 0.012) discard;",
      "  gl_FragColor = vec4(col * alpha * 1.18, alpha * 0.88);",
      "}"
    ].join("\n")
  });

  const disk = new THREE.Mesh(
    new THREE.RingGeometry(3.22, 9.42, lowEnd ? 144 : 224, 1),
    diskMaterial
  );
  disk.renderOrder = 3;
  diskPlane.add(disk);

  const rearDisk = new THREE.Mesh(
    new THREE.TorusGeometry(5.45, 0.58, 6, lowEnd ? 72 : 112),
    new THREE.MeshBasicMaterial({
      color: 0xd8dce3,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  rearDisk.rotation.x = 1.14;
  rearDisk.rotation.z = -0.10;
  rearDisk.scale.set(1.0, 0.52, 1.0);
  rearDisk.position.z = -0.34;
  rearDisk.renderOrder = 1;
  group.add(rearDisk);

  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(2.84, lowEnd ? 32 : 56, lowEnd ? 24 : 40),
    new THREE.MeshBasicMaterial({ color: 0x010205, toneMapped: false })
  );
  horizon.name = "Black Hole Event Horizon";
  horizon.renderOrder = 5;
  group.add(horizon);

  const photonRingMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe5c5,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const photonRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.96, 0.055, 8, lowEnd ? 96 : 160),
    photonRingMaterial
  );
  photonRing.rotation.x = 1.14;
  photonRing.rotation.z = -0.10;
  photonRing.renderOrder = 7;
  group.add(photonRing);

  const haloMaterial = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    vertexShader: [
      "varying vec3 vNormalDir;",
      "varying vec3 vViewDir;",
      "void main(){",
      "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
      "  vNormalDir = normalize(normalMatrix * normal);",
      "  vViewDir = normalize(-mv.xyz);",
      "  gl_Position = projectionMatrix * mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uMix;",
      "varying vec3 vNormalDir;",
      "varying vec3 vViewDir;",
      "void main(){",
      "  float rim = pow(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 2.0);",
      "  float glow = smoothstep(0.12, 0.94, rim);",
      "  vec3 col = mix(vec3(0.38, 0.48, 0.62), vec3(1.35, 0.92, 0.58), glow);",
      "  float alpha = glow * 0.32 * uMix;",
      "  if(alpha < 0.01) discard;",
      "  gl_FragColor = vec4(col * alpha, alpha);",
      "}"
    ].join("\n")
  });
  const horizonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(3.16, lowEnd ? 28 : 48, lowEnd ? 20 : 32),
    haloMaterial
  );
  horizonHalo.renderOrder = 6;
  group.add(horizonHalo);

  const lensArcMaterial = new THREE.MeshBasicMaterial({
    color: 0xf6dfc0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const lensArcUpper = new THREE.Mesh(
    new THREE.TorusGeometry(3.18, 0.032, 6, lowEnd ? 80 : 128, Math.PI * 1.28),
    lensArcMaterial
  );
  lensArcUpper.rotation.set(1.14, 0.0, Math.PI * 0.12);
  lensArcUpper.position.set(0, 0.38, -0.46);
  lensArcUpper.renderOrder = 4;
  group.add(lensArcUpper);

  const lensArcLower = new THREE.Mesh(
    new THREE.TorusGeometry(3.28, 0.022, 6, lowEnd ? 80 : 128, Math.PI * 1.06),
    lensArcMaterial.clone()
  );
  lensArcLower.rotation.set(1.14, Math.PI, Math.PI * 0.88);
  lensArcLower.position.set(0, -0.42, -0.38);
  lensArcLower.renderOrder = 4;
  group.add(lensArcLower);

  const orbitPlane = new THREE.Group();
  orbitPlane.rotation.x = 1.19;
  orbitPlane.rotation.z = -0.08;
  group.add(orbitPlane);

  const orbitMaterial = new THREE.LineBasicMaterial({
    color: 0x9aa6b9,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const planets = [];
  const planetSpecs = [
    { orbit: 11.8, size: 0.25, color: 0x8d9aaa, speed: 0.082, phase: 0.9 },
    { orbit: 14.0, size: 0.36, color: 0x9c8068, speed: 0.057, phase: 3.3 },
    { orbit: 16.7, size: 0.58, color: 0xb5becb, speed: 0.041, phase: 5.4 },
    { orbit: 19.3, size: 0.82, color: 0x9b8c77, speed: 0.031, phase: 1.8 },
    { orbit: 22.0, size: 0.19, color: 0x778ba8, speed: 0.025, phase: 4.5 }
  ];

  planetSpecs.forEach((spec, index) => {
    const points = [];
    const steps = 128;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      points.push(new THREE.Vector3(
        Math.cos(a) * spec.orbit,
        Math.sin(a) * spec.orbit * 0.78,
        0
      ));
    }
    const orbitGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const orbitLine = new THREE.LineLoop(orbitGeometry, orbitMaterial.clone());
    orbitPlane.add(orbitLine);

    const material = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.78,
      metalness: 0.04
    });
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.size, lowEnd ? 16 : 24, lowEnd ? 12 : 18),
      material
    );
    mesh.userData.rotationRate = 0.12 + index * 0.035;
    orbitPlane.add(mesh);

    if (index === 3) {
      const saturnRing = new THREE.Mesh(
        new THREE.TorusGeometry(spec.size * 1.36, spec.size * 0.12, 5, 48),
        new THREE.MeshBasicMaterial({
          color: 0xc9b99f,
          transparent: true,
          opacity: 0.72,
          depthWrite: false
        })
      );
      saturnRing.rotation.x = 0.34;
      mesh.add(saturnRing);
    }

    planets.push({ mesh, spec });
  });

  const asteroidCount = lowEnd ? 190 : 420;
  const asteroidGeometry = new THREE.BufferGeometry();
  const asteroidPositions = new Float32Array(asteroidCount * 3);
  const asteroidOrbit = new Float32Array(asteroidCount * 3);
  const asteroidSize = new Float32Array(asteroidCount);
  let seed = 29173;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < asteroidCount; i++) {
    const radius = 7.1 + Math.pow(random(), 0.8) * 3.2;
    asteroidOrbit.set([
      radius,
      random() * Math.PI * 2,
      0.025 + random() * 0.055
    ], i * 3);
    asteroidPositions.set([0, 0, 0], i * 3);
    asteroidSize[i] = 0.7 + random() * 1.8;
  }
  asteroidGeometry.setAttribute("position", new THREE.BufferAttribute(asteroidPositions, 3));
  asteroidGeometry.setAttribute("aOrbit", new THREE.BufferAttribute(asteroidOrbit, 3));
  asteroidGeometry.setAttribute("aSize", new THREE.BufferAttribute(asteroidSize, 1));
  const asteroidMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMix: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: [
      "attribute vec3 aOrbit;",
      "attribute float aSize;",
      "uniform float uTime;",
      "varying float vAlpha;",
      "void main(){",
      "  float a = aOrbit.y + uTime * aOrbit.z;",
      "  float r = aOrbit.x;",
      "  vec3 p = vec3(cos(a) * r, sin(a) * r * 0.76 + sin(a * 3.0 + uTime) * 0.035, 0.0);",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  gl_Position = projectionMatrix * mv;",
      "  gl_PointSize = clamp(aSize * (35.0 / max(-mv.z, 1.0)), 1.0, 4.0);",
      "  vAlpha = 0.42 + 0.42 * sin(a * 2.0 + uTime * 0.7);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uMix;",
      "varying float vAlpha;",
      "void main(){",
      "  float d = length(gl_PointCoord - 0.5) * 2.0;",
      "  if(d > 1.0) discard;",
      "  float edge = smoothstep(1.0, 0.28, d);",
      "  vec3 rock = vec3(0.20, 0.23, 0.28);",
      "  gl_FragColor = vec4(rock, edge * vAlpha * uMix * 0.82);",
      "}"
    ].join("\n")
  });
  const asteroids = new THREE.Points(asteroidGeometry, asteroidMaterial);
  asteroids.frustumCulled = false;
  orbitPlane.add(asteroids);

  const ambient = new THREE.AmbientLight(0xcbd7e8, 1.32);
  const key = new THREE.DirectionalLight(0xffffff, 2.05);
  key.position.set(-8, 10, 12);
  const rim = new THREE.DirectionalLight(0xffd9ad, 0.72);
  rim.position.set(8, -5, -8);
  scene.add(ambient, key, rim);
  ambient.visible = false;
  key.visible = false;
  rim.visible = false;

  const dayStarGeometry = new THREE.BufferGeometry();
  const dayStarCount = lowEnd ? 720 : 1450;
  const dayStarPositions = new Float32Array(dayStarCount * 3);
  for (let i = 0; i < dayStarCount; i++) {
    const z = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const radius = 1550 + random() * 1250;
    const planar = Math.sqrt(1 - z * z);
    dayStarPositions.set([
      radius * planar * Math.cos(angle),
      radius * z,
      radius * planar * Math.sin(angle)
    ], i * 3);
  }
  dayStarGeometry.setAttribute("position", new THREE.BufferAttribute(dayStarPositions, 3));
  const dayStarMaterial = new THREE.PointsMaterial({
    color: 0x7f8999,
    size: 1.45,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  const dayStars = new THREE.Points(dayStarGeometry, dayStarMaterial);
  dayStars.frustumCulled = false;
  dayStars.visible = false;
  scene.add(dayStars);

  function update(time, mix, worldScale = 1) {
    const amount = Math.max(0, Math.min(1, mix));
    group.visible = amount > 0.002;
    group.scale.setScalar(Math.max(0.001, worldScale * amount));
    diskMaterial.uniforms.uTime.value = time;
    diskMaterial.uniforms.uMix.value = amount;
    haloMaterial.uniforms.uMix.value = amount;
    photonRingMaterial.opacity = amount * 0.92;
    lensArcMaterial.opacity = amount * 0.48;
    lensArcLower.material.opacity = amount * 0.34;
    rearDisk.material.opacity = amount * 0.25;
    orbitMaterial.opacity = amount * 0.24;
    asteroidMaterial.uniforms.uTime.value = time;
    asteroidMaterial.uniforms.uMix.value = amount;
    planets.forEach(({ mesh, spec }) => {
      const a = spec.phase + time * spec.speed;
      mesh.position.set(
        Math.cos(a) * spec.orbit,
        Math.sin(a) * spec.orbit * 0.78,
        0
      );
      mesh.rotation.y = time * mesh.userData.rotationRate;
    });
    ambient.visible = amount > 0.01;
    key.visible = amount > 0.01;
    rim.visible = amount > 0.01;
    dayStars.visible = amount > 0.01;
    dayStarMaterial.opacity = amount * 0.24;
    if (amount <= 0.002) group.visible = false;
    horizon.visible = amount > 0.002;
  }

  return { group, hitMesh: horizon, update };
}
