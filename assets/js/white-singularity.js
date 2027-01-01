/* FUNDANICS — White Singularity.
   Day-mode core adapted from the supplied FUNDANICS dark-core HTML.
   A procedural Schwarzschild-style ray integration creates the black event
   horizon, gravitational bending, photon ring, and turbulent accretion flow.
   It is a real-time visual approximation, not a numerical GR solver. */
export function createWhiteSingularity(THREE, scene, options = {}) {
  const lowEnd = !!options.lowEnd || !!options.isMobile;
  const group = new THREE.Group();
  group.name = "FUNDANICS White Singularity";
  group.visible = false;
  scene.add(group);

  const BH_BOUND_RADIUS = 7.2;
  const QUALITY_STEPS = { lite: 36, balanced: 52, ultra: 72 };
  let quality = lowEnd ? "lite" : "balanced";

  let seed = 918273;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Small tileable noise texture used by the animated accretion-flow shader.
  function createNoiseTexture() {
    const size = 256;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      data[i * 4] = Math.floor(random() * 256);
      data[i * 4 + 2] = Math.floor(random() * 256);
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const j = (((y - 17 + size) % size) * size + ((x - 37 + size) % size)) * 4;
        data[i + 1] = data[j];
        data[i + 3] = data[j + 2];
      }
    }
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return texture;
  }

  const noiseTexture = createNoiseTexture();
  const blackHoleGroup = new THREE.Group();
  blackHoleGroup.name = "Black Hole Geodesic Core";
  blackHoleGroup.rotation.z = THREE.MathUtils.degToRad(11);
  blackHoleGroup.rotation.x = THREE.MathUtils.degToRad(9);
  group.add(blackHoleGroup);

  const rayGeometry = new THREE.SphereGeometry(BH_BOUND_RADIUS, lowEnd ? 28 : 36, lowEnd ? 18 : 24);
  const rayMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uMix: { value: 0 },
      uSteps: { value: QUALITY_STEPS[quality] },
      uLocalCamPos: { value: new THREE.Vector3(0, 2, 18) },
      uNoiseTex: { value: noiseTexture }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    vertexShader: [
      "varying vec3 vLocalPos;",
      "void main(){",
      "  vLocalPos = position;",
      "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform sampler2D uNoiseTex; uniform float uTime; uniform float uPulse; uniform float uMix;",
      "uniform int uSteps; uniform vec3 uLocalCamPos; varying vec3 vLocalPos;",
      "float noise2D(vec2 p){",
      "  vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);",
      "  return texture2D(uNoiseTex,(i+f+0.5)/256.0).r;",
      "}",
      "float diskFbm(vec2 p){",
      "  return 0.55*noise2D(p)+0.30*noise2D(p*2.13+vec2(17.1,31.7))+0.15*noise2D(p*4.27+vec2(43.2,11.9));",
      "}",
      "const float BH_SCALE=0.88;",
      "const float R_BOUND_N=7.2/0.88;",
      "const float R_HORIZON=1.04;",
      "const float R_DISK_IN=2.60;",
      "const float R_DISK_OUT=7.45;",
      "void sampleDisk(vec3 p,vec3 vDir,out vec3 plasmaCol,out float alpha){",
      "  float r=length(p.xz);",
      "  float rNorm=clamp((r-R_DISK_IN)/(R_DISK_OUT-R_DISK_IN),0.0,1.0);",
      "  float angle=atan(p.z,p.x);",
      "  float omega=3.2*pow(max(r,1.5),-1.5);",
      "  float swirl=angle-uTime*omega-rNorm*6.0;",
      "  vec2 uv1=vec2(cos(swirl),sin(swirl))*(2.6+rNorm*4.4);",
      "  float n1=diskFbm(uv1+vec2(rNorm*3.8,uTime*0.04));",
      "  float n2=1.0-abs(noise2D(uv1*2.2-vec2(uTime*0.08,rNorm*7.0))*2.0-1.0);",
      "  float shear=0.52+0.48*sin(rNorm*36.0+n1*6.2-uTime*0.9);",
      "  float filaments=clamp(n1*0.55+n2*n2*0.45,0.0,1.0)*shear;",
      "  float radial=smoothstep(0.0,0.07,rNorm)*pow(1.0-rNorm,1.42);",
      "  vec3 velDir=normalize(vec3(-p.z,0.0,p.x));",
      "  float doppler=clamp(dot(velDir,-vDir),-1.0,1.0);",
      "  float beam=0.56+0.74*(0.5+0.5*doppler);",
      "  float gravRedshift=sqrt(max(0.0,1.0-1.0/max(r,1.01)));",
      "  vec3 cDust=vec3(0.105,0.112,0.132);",
      "  vec3 cBronze=vec3(0.285,0.225,0.158);",
      "  vec3 cAmber=vec3(0.68,0.505,0.315);",
      "  vec3 cGold=vec3(0.90,0.805,0.655);",
      "  vec3 cSilver=vec3(0.78,0.825,0.90);",
      "  vec3 cWhite=vec3(1.00,0.992,0.972);",
      "  float temp=clamp((1.0-rNorm*0.76)*0.62+filaments*0.54+(beam-0.88)*0.46+uPulse*0.22,0.0,1.0);",
      "  temp*=(0.45+0.55*gravRedshift);",
      "  vec3 col=mix(cDust,cBronze,smoothstep(0.08,0.26,temp));",
      "  col=mix(col,cAmber,smoothstep(0.24,0.48,temp));",
      "  col=mix(col,cGold,smoothstep(0.46,0.72,temp));",
      "  col=mix(col,cSilver,smoothstep(0.66,0.86,temp)*0.42);",
      "  col=mix(col,cWhite,smoothstep(0.80,0.97,temp));",
      "  float innerGlow=exp(-rNorm*7.0)*(0.55+0.65*max(doppler,0.0))*gravRedshift;",
      "  plasmaCol=col*(0.85+0.44*beam)+cWhite*innerGlow*0.52;",
      "  alpha=clamp(radial*(0.44+0.88*filaments)*(0.78+0.26*beam),0.0,0.96);",
      "}",
      "void main(){",
      "  vec3 ro=uLocalCamPos/BH_SCALE;",
      "  vec3 fragN=vLocalPos/BH_SCALE;",
      "  vec3 v=normalize(fragN-ro);",
      "  vec3 p=length(ro)<R_BOUND_N?ro:fragN;",
      "  vec3 accumCol=vec3(0.0); float transmittance=1.0; bool captured=false; float minR=999.0;",
      "  float stepScale=72.0/float(uSteps);",
      "  for(int i=0;i<72;i++){",
      "    if(i>=uSteps) break;",
      "    float r2=dot(p,p); float r=sqrt(r2); minR=min(minR,r);",
      "    if(r>R_BOUND_N+0.35&&dot(p,v)>0.0) break;",
      "    float dt=clamp(0.085*r,0.045,0.34)*stepScale;",
      "    dt=min(dt,max(0.055,abs(p.y)*0.65+0.06)*stepScale);",
      "    vec3 L=cross(p,v); float h2=dot(L,L);",
      "    vec3 acc=-1.5*h2*p/max(r2*r2*r,0.0001);",
      "    vec3 vNext=normalize(v+acc*dt); vec3 pNext=p+vNext*dt; float rNext=length(pNext);",
      "    if(p.y*pNext.y<=0.0){",
      "      float tCross=abs(p.y)/(abs(p.y)+abs(pNext.y)+1e-5);",
      "      vec3 sampleP=mix(p,pNext,tCross); float rDisk=length(sampleP.xz);",
      "      if(rDisk>=R_DISK_IN&&rDisk<=R_DISK_OUT){",
      "        vec3 plasmaCol; float segAlpha; sampleDisk(sampleP,vNext,plasmaCol,segAlpha);",
      "        accumCol+=transmittance*plasmaCol*segAlpha; transmittance*=(1.0-segAlpha);",
      "        if(transmittance<0.02){transmittance=0.0;break;}",
      "      }",
      "    }",
      "    if(rNext<=R_HORIZON){",
      "      accumCol+=transmittance*vec3(0.0); transmittance=0.0; captured=true; break;",
      "    }",
      "    p=pNext; v=vNext;",
      "  }",
      "  if(!captured&&transmittance>0.005){",
      "    float photonDist=abs(minR-1.54);",
      "    float photonRing=exp(-photonDist*photonDist*218.0)*1.34;",
      "    float photonHalo=exp(-pow((minR-1.62)/0.15,2.0))*0.30;",
      "    float rimHalo=exp(-pow((minR-2.12)/0.54,2.0))*0.18;",
      "    vec3 ringCol=vec3(0.94,0.965,1.0)*(1.18+uPulse*0.48);",
      "    vec3 goldHalo=vec3(0.78,0.57,0.34); vec3 slateRim=vec3(0.035,0.043,0.058);",
      "    float ringAlpha=clamp(photonRing+photonHalo,0.0,0.98);",
      "    accumCol+=transmittance*(ringCol*photonRing+goldHalo*photonHalo);",
      "    transmittance*=(1.0-ringAlpha*0.90);",
      "    accumCol+=transmittance*slateRim*rimHalo; transmittance*=(1.0-rimHalo);",
      "  }",
      "  float rawAlpha=clamp(1.0-transmittance,0.0,1.0);",
      "  if(rawAlpha<0.005||uMix<0.005) discard;",
      "  gl_FragColor=vec4(accumCol/max(rawAlpha,0.001),rawAlpha*uMix);",
      "}"
    ].join("\n")
  });

  const rayMesh = new THREE.Mesh(rayGeometry, rayMaterial);
  rayMesh.name = "Schwarzschild Lensing and Accretion Flow";
  rayMesh.renderOrder = 3;
  blackHoleGroup.add(rayMesh);

  // A hard, fully black centre keeps the event horizon visually absolute.
  const horizonMaterial = new THREE.MeshBasicMaterial({
    color: 0x000000,
    toneMapped: false,
    depthWrite: true
  });
  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, lowEnd ? 24 : 32, lowEnd ? 18 : 24),
    horizonMaterial
  );
  horizon.name = "Absolute-Black Event Horizon";
  horizon.renderOrder = 4;
  blackHoleGroup.add(horizon);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.name = "Black Hole Focus Target";
  blackHoleGroup.add(hitMesh);

  // Restrained background stars only: no planets, satellites, orbital paths,
  // planetary rings, or asteroid belt are created in Day mode.
  const starCount = lowEnd ? 520 : 1100;
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starTwinkle = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const dist = 1950 + random() * 1450;
    const u = random() * 2 - 1;
    const theta = random() * Math.PI * 2;
    const spread = Math.sqrt(1 - u * u);
    starPositions.set([
      dist * spread * Math.cos(theta),
      dist * u,
      dist * spread * Math.sin(theta)
    ], i * 3);
    starSizes[i] = 1.0 + Math.pow(random(), 2.6) * 2.2;
    if (random() < 0.25) {
      starTwinkle.set([1.4 + random() * 3.0, random() * Math.PI * 2, 0.35 + random() * 0.45], i * 3);
    }
  }
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
  starGeometry.setAttribute("aTwinkle", new THREE.BufferAttribute(starTwinkle, 3));
  const starMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMix: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: [
      "attribute float aSize; attribute vec3 aTwinkle; uniform float uTime; uniform float uMix; varying float vAlpha;",
      "void main(){",
      "  float tw=aTwinkle.x>0.0?mix(1.0-aTwinkle.z,1.0+aTwinkle.z*0.35,pow(0.5+0.5*sin(uTime*aTwinkle.x+aTwinkle.y),2.0)):1.0;",
      "  vAlpha=0.36*tw*uMix;",
      "  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);",
      "  gl_PointSize=clamp(aSize,1.0,3.6);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "varying float vAlpha;",
      "void main(){float d=length(gl_PointCoord-0.5)*2.0;if(d>1.0)discard;gl_FragColor=vec4(0.42,0.46,0.55,exp(-d*d*7.0)*vAlpha);}"
    ].join("\n")
  });
  const starPoints = new THREE.Points(starGeometry, starMaterial);
  starPoints.name = "Day Mode Distant Stars";
  starPoints.frustumCulled = false;
  scene.add(starPoints);

  const localCamera = new THREE.Vector3(0, 2, 18);

  function setQuality(level = "balanced") {
    quality = QUALITY_STEPS[level] ? level : "balanced";
    rayMaterial.uniforms.uSteps.value = QUALITY_STEPS[quality];
    const starScale = quality === "lite" ? 0.55 : (quality === "ultra" ? 1.0 : 0.85);
    starGeometry.setDrawRange(0, Math.max(180, Math.floor(starCount * starScale)));
  }

  function update(time, mix, worldScale = 1, hover = 0, pulse = 0, viewDistance = 0, camera = null) {
    const amount = Math.max(0, Math.min(1, mix));
    group.visible = amount > 0.002;
    group.scale.setScalar(Math.max(0.001, worldScale));
    group.updateMatrixWorld(true);
    blackHoleGroup.updateMatrixWorld(true);

    if (camera && camera.position) {
      localCamera.copy(camera.position);
      blackHoleGroup.worldToLocal(localCamera);
      const desiredSide = localCamera.length() < BH_BOUND_RADIUS ? THREE.BackSide : THREE.FrontSide;
      if (rayMaterial.side !== desiredSide) {
        rayMaterial.side = desiredSide;
        rayMaterial.needsUpdate = true;
      }
      rayMaterial.uniforms.uLocalCamPos.value.copy(localCamera);
    }

    rayMaterial.uniforms.uTime.value = time;
    rayMaterial.uniforms.uPulse.value = Math.max(0, pulse + hover * 0.10);
    rayMaterial.uniforms.uMix.value = amount;
    rayMaterial.uniforms.uSteps.value = QUALITY_STEPS[quality];
    horizon.visible = amount > 0.985;
    starMaterial.uniforms.uTime.value = time;
    starMaterial.uniforms.uMix.value = amount;
    starPoints.visible = amount > 0.01;
    return amount;
  }

  setQuality(quality);
  return { group, hitMesh, update, setQuality };
}
