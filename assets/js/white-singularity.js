/* FUNDANICS — White Singularity.
   Procedural, single-renderer Three.js scene for the Observatory Day mode.
   Relativistic lensing is represented by layered projected arcs and shaders;
   this is a real-time visual approximation, not a numerical GR simulation. */
export function createWhiteSingularity(THREE, scene, options = {}) {
  const lowEnd = !!options.lowEnd || !!options.isMobile;
  const group = new THREE.Group();
  group.name = "FUNDANICS White Singularity";
  group.visible = false;
  scene.add(group);

  const makeCanvasTexture = (kind, seed) => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = lowEnd ? 128 : 256;
    canvas.height = lowEnd ? 64 : 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const hash = (x, y) => {
      const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    for (let y = 0; y < canvas.height; y++) {
      const v = y / canvas.height;
      for (let x = 0; x < canvas.width; x++) {
        const u = x / canvas.width;
        const n1 = hash(x * 0.19, y * 0.23);
        const n2 = hash(x * 0.057, y * 0.061);
        const wave = Math.sin(v * Math.PI * 2 * (kind === "gas" ? 13 : 5) + Math.sin(u * 19 + seed) * 0.42);
        const i = (y * canvas.width + x) * 4;
        let rgb;
        if (kind === "gas") {
          const band = 0.5 + 0.28 * wave + 0.16 * (n1 - 0.5) + 0.08 * Math.sin(v * 125 + u * 4);
          rgb = band > 0.58 ? [194, 169, 137] : band > 0.42 ? [123, 130, 139] : [82, 99, 119];
          if (Math.abs(v - 0.52) < 0.025 && n2 > 0.58) rgb = [190, 145, 112];
        } else if (kind === "ocean") {
          const land = Math.sin(u * 22 + Math.sin(v * 17) * 2) * Math.cos(v * 18 + Math.sin(u * 12)) + (n1 - 0.5) * 0.8;
          rgb = land > 0.48 ? [151, 145, 117] : [66 + n2 * 24, 111 + n2 * 30, 143 + n2 * 35];
          if (Math.abs(land - 0.48) < 0.07) rgb = [180, 177, 157];
        } else if (kind === "ice") {
          const ridge = Math.sin(u * 42 + Math.sin(v * 11) * 2) * Math.cos(v * 26);
          const shade = 188 + 42 * ridge + 18 * (n1 - 0.5);
          rgb = [shade * 0.94, shade * 0.98, Math.min(255, shade * 1.07)];
        } else {
          const rock = 70 + n1 * 85 + n2 * 35 + 18 * Math.sin(u * 36 + v * 18);
          rgb = [rock * 0.92, rock * 0.82, rock * 0.70];
        }
        image.data[i] = Math.max(0, Math.min(255, rgb[0]));
        image.data[i + 1] = Math.max(0, Math.min(255, rgb[1]));
        image.data[i + 2] = Math.max(0, Math.min(255, rgb[2]));
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.generateMipmaps = !lowEnd;
    texture.minFilter = lowEnd ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  };

  let seed = 29173;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // A broad, tilted disk with high-contrast density lanes and asymmetric Doppler glow.
  const diskPlane = new THREE.Group();
  diskPlane.rotation.x = 1.265;
  diskPlane.rotation.z = -0.095;
  group.add(diskPlane);

  const diskMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMix: { value: 0 }, uHover: { value: 0 }, uPulse: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: [
      "varying vec2 vDiskPos;",
      "void main(){",
      "  vDiskPos = position.xy;",
      "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uTime; uniform float uMix; uniform float uHover; uniform float uPulse;",
      "varying vec2 vDiskPos;",
      "void main(){",
      "  float r = length(vDiskPos);",
      "  float a = atan(vDiskPos.y, vDiskPos.x);",
      "  float innerEdge = smoothstep(3.05, 3.48, r);",
      "  float outerEdge = 1.0 - smoothstep(8.15, 9.65, r);",
      "  float radial = innerEdge * outerEdge;",
      "  float turbulenceA = sin(a * 17.0 - uTime * 1.35 + r * 4.5 + sin(a * 3.0 - uTime * 0.55) * 0.75);",
      "  float turbulenceB = sin(a * 39.0 - uTime * 2.05 - r * 6.5) * 0.45;",
      "  float filaments = 0.5 + 0.34 * turbulenceA + 0.16 * turbulenceB;",
      "  float lanes = smoothstep(-0.36, 0.78, filaments);",
      "  float innerHeat = exp(-abs(r - 3.82) * 0.78);",
      "  float midHeat = exp(-abs(r - 5.20) * 0.30);",
      "  float outerDust = exp(-abs(r - 7.45) * 0.54);",
      "  float doppler = clamp(0.73 + 0.38 * cos(a + 0.65), 0.42, 1.12);",
      "  float shimmer = 0.91 + 0.09 * sin(uTime * 2.0 + a * 8.0 + r * 2.7);",
      "  vec3 shadow = vec3(0.20, 0.24, 0.30);",
      "  vec3 steel = vec3(0.48, 0.54, 0.62);",
      "  vec3 silver = vec3(0.78, 0.81, 0.84);",
      "  vec3 champagne = vec3(0.78, 0.58, 0.36);",
      "  vec3 hot = vec3(0.98, 0.91, 0.77);",
      "  vec3 col = mix(shadow, steel, lanes);",
      "  col = mix(col, silver, clamp(midHeat * 0.66 + lanes * 0.18, 0.0, 0.86));",
      "  col = mix(col, champagne, clamp(innerHeat * 0.74 + outerDust * 0.14, 0.0, 0.78));",
      "  col = mix(col, hot, clamp(innerHeat * lanes * doppler * 0.72, 0.0, 0.92));",
      "  col *= doppler * shimmer * (1.0 + uHover * 0.06 + uPulse * 0.12);",
      "  float alpha = radial * (0.40 + 0.44 * lanes) * shimmer * uMix;",
      "  alpha *= 1.0 + uPulse * 0.12;",
      "  if(alpha < 0.025) discard;",
      "  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));",
      "}"
    ].join("\n")
  });

  const disk = new THREE.Mesh(
    new THREE.RingGeometry(3.04, 9.65, lowEnd ? 144 : 240, 1),
    diskMaterial
  );
  disk.renderOrder = 2;
  diskPlane.add(disk);

  // A restrained, rear-side lensed arc gives the disk a visible far-side bend.
  const rearArcMaterial = new THREE.MeshBasicMaterial({
    color: 0xd6d9df,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const rearArc = new THREE.Mesh(
    new THREE.TorusGeometry(5.25, 0.42, 8, lowEnd ? 88 : 144, Math.PI * 1.84),
    rearArcMaterial
  );
  rearArc.rotation.set(1.28, 0.0, Math.PI * 0.98);
  rearArc.position.set(0, 0.10, -0.48);
  rearArc.renderOrder = 1;
  group.add(rearArc);

  const horizonMaterial = new THREE.MeshBasicMaterial({
    color: 0x010205,
    transparent: true,
    opacity: 0,
    depthWrite: true,
    toneMapped: false
  });
  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(2.82, lowEnd ? 36 : 64, lowEnd ? 26 : 48),
    horizonMaterial
  );
  horizon.name = "Black Hole Event Horizon";
  horizon.renderOrder = 4;
  group.add(horizon);

  const photonMaterial = new THREE.MeshBasicMaterial({
    color: 0xf8e4c8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.NormalBlending,
    toneMapped: false
  });
  const photonRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.94, 0.052, 8, lowEnd ? 96 : 176),
    photonMaterial
  );
  photonRing.rotation.copy(diskPlane.rotation);
  photonRing.renderOrder = 5;
  group.add(photonRing);

  const haloMaterial = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 }, uPulse: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.NormalBlending,
    vertexShader: [
      "varying vec3 vNormalDir; varying vec3 vViewDir;",
      "void main(){",
      "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
      "  vNormalDir = normalize(normalMatrix * normal);",
      "  vViewDir = normalize(-mv.xyz);",
      "  gl_Position = projectionMatrix * mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uMix; uniform float uPulse;",
      "varying vec3 vNormalDir; varying vec3 vViewDir;",
      "void main(){",
      "  float rim = pow(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 2.15);",
      "  float band = smoothstep(0.10, 0.96, rim);",
      "  vec3 col = mix(vec3(0.55, 0.62, 0.72), vec3(0.89, 0.70, 0.47), band);",
      "  float alpha = band * (0.24 + uPulse * 0.12) * uMix;",
      "  if(alpha < 0.012) discard;",
      "  gl_FragColor = vec4(col, alpha);",
      "}"
    ].join("\n")
  });
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(3.14, lowEnd ? 32 : 56, lowEnd ? 24 : 40),
    haloMaterial
  );
  halo.renderOrder = 3;
  group.add(halo);

  const lensArcs = [];
  [
    { radius: 3.18, tube: 0.032, start: 0.10, length: Math.PI * 1.20, y: 0.44, z: -0.34, rot: 0.12 },
    { radius: 3.30, tube: 0.022, start: Math.PI * 0.90, length: Math.PI * 1.03, y: -0.45, z: -0.30, rot: 0.88 }
  ].forEach((spec) => {
    const material = new THREE.MeshBasicMaterial({
      color: 0xb9a58a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, spec.tube, 6, lowEnd ? 80 : 128, spec.length),
      material
    );
    arc.rotation.set(1.20, 0.0, spec.rot);
    arc.position.set(0, spec.y, spec.z);
    arc.renderOrder = 3;
    group.add(arc);
    lensArcs.push(arc);
  });

  // Subtle light-bending contour rings around the photon orbit.
  const contourMaterials = [];
  [3.34, 3.58].forEach((radius, index) => {
    const material = new THREE.MeshBasicMaterial({
      color: index === 0 ? 0xd3c4ad : 0x9ca8b7,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
    const contour = new THREE.Mesh(
      new THREE.TorusGeometry(radius, index === 0 ? 0.012 : 0.008, 4, lowEnd ? 72 : 120),
      material
    );
    contour.rotation.copy(diskPlane.rotation);
    contour.renderOrder = 2;
    group.add(contour);
    contourMaterials.push(material);
  });

  // Orbit lanes and procedurally textured planets.
  const orbitPlane = new THREE.Group();
  orbitPlane.rotation.x = 1.19;
  orbitPlane.rotation.z = -0.08;
  group.add(orbitPlane);

  const orbitLines = [];
  const planets = [];
  const planetSpecs = [
    { orbit: 11.6, size: 0.25, color: 0x9ca9b7, speed: 0.080, phase: 0.9, surface: "ice" },
    { orbit: 13.7, size: 0.34, color: 0xb59a7c, speed: 0.057, phase: 3.3, surface: "rock" },
    { orbit: 16.1, size: 0.52, color: 0x9ab6c8, speed: 0.041, phase: 5.4, surface: "ocean" },
    { orbit: 18.8, size: 0.79, color: 0xc5ad8e, speed: 0.031, phase: 1.8, surface: "gas" },
    { orbit: 21.4, size: 0.20, color: 0x8598b0, speed: 0.025, phase: 4.5, surface: "ice" }
  ];

  planetSpecs.forEach((spec, index) => {
    const orbitPoints = [];
    const steps = lowEnd ? 80 : 128;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      orbitPoints.push(new THREE.Vector3(
        Math.cos(a) * spec.orbit,
        Math.sin(a) * spec.orbit * 0.78,
        0
      ));
    }
    const orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitMaterial = new THREE.LineBasicMaterial({
      color: index % 2 ? 0x9c9eaa : 0xb0b9c5,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const orbit = new THREE.LineLoop(orbitGeometry, orbitMaterial);
    orbitPlane.add(orbit);
    orbitLines.push(orbitMaterial);

    const map = makeCanvasTexture(spec.surface, index + 11);
    const material = new THREE.MeshStandardMaterial({
      color: spec.color,
      map: map || null,
      roughness: spec.surface === "gas" ? 0.63 : 0.84,
      metalness: 0.015,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.size, lowEnd ? 18 : 32, lowEnd ? 14 : 24),
      material
    );
    mesh.userData.rotationRate = 0.12 + index * 0.035;
    orbitPlane.add(mesh);

    if (index === 3) {
      const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0xb9a78d,
        roughness: 0.86,
        metalness: 0.08,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(spec.size * 1.20, spec.size * 1.85, lowEnd ? 48 : 80),
        ringMaterial
      );
      ring.rotation.x = 0.32;
      ring.position.z = 0.02;
      mesh.add(ring);
      mesh.userData.ringMaterial = ringMaterial;
    }
    planets.push({ mesh, spec });
  });

  // Fine, GPU-driven asteroid belt. The count is intentionally modest for low-memory devices.
  const asteroidCount = lowEnd ? 170 : 360;
  const asteroidGeometry = new THREE.BufferGeometry();
  const asteroidOrbit = new Float32Array(asteroidCount * 3);
  const asteroidSizes = new Float32Array(asteroidCount);
  for (let i = 0; i < asteroidCount; i++) {
    const radius = 7.2 + Math.pow(random(), 0.82) * 3.0;
    asteroidOrbit.set([radius, random() * Math.PI * 2, 0.025 + random() * 0.052], i * 3);
    asteroidSizes[i] = 0.7 + random() * 1.6;
  }
  asteroidGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(asteroidCount * 3), 3));
  asteroidGeometry.setAttribute("aOrbit", new THREE.BufferAttribute(asteroidOrbit, 3));
  asteroidGeometry.setAttribute("aSize", new THREE.BufferAttribute(asteroidSizes, 1));
  const asteroidMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMix: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: [
      "attribute vec3 aOrbit; attribute float aSize; uniform float uTime; varying float vAlpha;",
      "void main(){",
      "  float a = aOrbit.y + uTime * aOrbit.z;",
      "  float r = aOrbit.x;",
      "  vec3 p = vec3(cos(a) * r, sin(a) * r * 0.76 + sin(a * 3.0 + uTime) * 0.035, 0.0);",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  gl_Position = projectionMatrix * mv;",
      "  gl_PointSize = clamp(aSize * (32.0 / max(-mv.z, 1.0)), 1.0, 3.6);",
      "  vAlpha = 0.42 + 0.42 * sin(a * 2.0 + uTime * 0.7);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uMix; varying float vAlpha;",
      "void main(){",
      "  float d = length(gl_PointCoord - 0.5) * 2.0;",
      "  if(d > 1.0) discard;",
      "  float edge = 1.0 - smoothstep(0.28, 1.0, d);",
      "  vec3 rock = vec3(0.21, 0.23, 0.27);",
      "  gl_FragColor = vec4(rock, edge * vAlpha * uMix * 0.78);",
      "}"
    ].join("\n")
  });
  const asteroids = new THREE.Points(asteroidGeometry, asteroidMaterial);
  asteroids.frustumCulled = false;
  orbitPlane.add(asteroids);

  // Softly lit outer rim and a directional key for the planets.
  const ambient = new THREE.AmbientLight(0xcbd7e8, 1.18);
  const key = new THREE.DirectionalLight(0xffffff, 2.15);
  key.position.set(-8, 9, 12);
  const rim = new THREE.DirectionalLight(0xffd9ad, 0.72);
  rim.position.set(8, -5, -8);
  scene.add(ambient, key, rim);
  ambient.visible = key.visible = rim.visible = false;

  // Faint background stars and two spiral galaxies add depth without a large texture download.
  const starCount = lowEnd ? 520 : 980;
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const z = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const radius = 1420 + random() * 900;
    const planar = Math.sqrt(1 - z * z);
    starPositions.set([radius * planar * Math.cos(a), radius * z, radius * planar * Math.sin(a)], i * 3);
    const tone = random();
    const color = tone < 0.72 ? [0.46, 0.51, 0.59] : [0.70, 0.58, 0.43];
    const brightness = 0.42 + random() * 0.54;
    starColors.set(color.map(v => v * brightness), i * 3);
  }
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starMaterial = new THREE.PointsMaterial({
    size: 1.35,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  const dayStars = new THREE.Points(starGeometry, starMaterial);
  dayStars.frustumCulled = false;
  scene.add(dayStars);

  const backdropGalaxies = [];
  function makeBackdropGalaxy(x, y, z, radius, arms, tilt) {
    const count = lowEnd ? 150 : 290;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const arm = i % arms;
      const r = Math.pow(random(), 0.78) * radius;
      const angle = arm / arms * Math.PI * 2 + r * 0.36 + (random() - 0.5) * 0.72;
      const puff = (random() + random() - 1) * (0.28 + r * 0.065);
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r * 0.56 + puff;
      const pz = (random() - 0.5) * (0.28 + r * 0.04);
      positions.set([px, py, pz], i * 3);
      const warm = random();
      const c = warm > 0.77 ? [0.70, 0.57, 0.41] : [0.48, 0.55, 0.67];
      const lum = 0.45 + random() * 0.55;
      colors.set(c.map(v => v * lum), i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: lowEnd ? 1.35 : 1.65,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
    const points = new THREE.Points(geometry, material);
    points.position.set(x, y, z);
    points.rotation.set(tilt[0], tilt[1], tilt[2]);
    points.frustumCulled = false;
    points.userData.maxCount = count;
    scene.add(points);
    backdropGalaxies.push(points);
  }
  makeBackdropGalaxy(23, 13, -82, 9.5, 3, [0.25, -0.36, 0.18]);
  makeBackdropGalaxy(-25, -15, -92, 8.0, 4, [-0.18, 0.42, -0.24]);

  function setQuality(level = "balanced") {
    const scale = level === "lite" ? 0.44 : (level === "ultra" ? 1.0 : 0.74);
    asteroidGeometry.setDrawRange(0, Math.max(48, Math.floor(asteroidCount * scale)));
    dayStarGeometry.setDrawRange(0, Math.floor(dayStarCount * scale));
    backdropGalaxies.forEach(points => {
      points.geometry.setDrawRange(0, Math.floor(points.userData.maxCount * scale));
    });
  }

  function update(time, mix, worldScale = 1, hover = 0, pulse = 0, viewDistance = 0) {
    const amount = Math.max(0, Math.min(1, mix));
    group.visible = amount > 0.002;
    group.scale.setScalar(Math.max(0.001, worldScale));
    diskMaterial.uniforms.uTime.value = time;
    diskMaterial.uniforms.uMix.value = amount;
    diskMaterial.uniforms.uHover.value = hover;
    diskMaterial.uniforms.uPulse.value = pulse;
    horizonMaterial.opacity = amount;
    haloMaterial.uniforms.uMix.value = amount;
    haloMaterial.uniforms.uPulse.value = pulse;
    photonMaterial.opacity = amount * (0.82 + hover * 0.10 + pulse * 0.22);
    rearArcMaterial.opacity = amount * 0.28;
    lensArcs.forEach((arc, i) => {
      arc.material.opacity = amount * (i === 0 ? 0.42 : 0.28);
    });
    contourMaterials.forEach((material, i) => {
      material.opacity = amount * (i === 0 ? 0.22 : 0.12);
    });
    orbitLines.forEach((material, index) => {
      material.opacity = amount * (index === 2 ? 0.34 : 0.22);
    });
    asteroidMaterial.uniforms.uTime.value = time;
    asteroidMaterial.uniforms.uMix.value = amount;
    planets.forEach(({ mesh, spec }) => {
      const a = spec.phase + time * spec.speed;
      mesh.position.set(Math.cos(a) * spec.orbit, Math.sin(a) * spec.orbit * 0.78, 0);
      mesh.rotation.y = time * mesh.userData.rotationRate;
      mesh.material.opacity = amount;
      if (mesh.userData.ringMaterial) mesh.userData.ringMaterial.opacity = amount * 0.72;
    });
    ambient.visible = key.visible = rim.visible = amount > 0.01;
    starMaterial.opacity = amount * 0.24;
    dayStars.visible = amount > 0.01;
    const showBackGalaxies = amount > 0.01 && viewDistance < 110;
    backdropGalaxies.forEach(points => {
      points.visible = showBackGalaxies;
      points.material.opacity = amount * (showBackGalaxies ? 0.48 : 0);
    });
    if (amount <= 0.002) {
      group.visible = false;
      horizon.visible = false;
    } else {
      horizon.visible = true;
    }
  }

  return { group, hitMesh: horizon, update, setQuality };
}
