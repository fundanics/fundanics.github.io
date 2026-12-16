(function(){
  var btn=document.getElementById('menu-btn'),nav=document.getElementById('site-nav');
  if(btn&&nav){
    btn.addEventListener('click',function(){var o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false');});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.focus();}});
  }
  document.querySelectorAll('[data-copy]').forEach(function(b){
    b.addEventListener('click',function(){
      var t=document.getElementById(b.getAttribute('data-copy')).textContent,lab=b.textContent;
      function done(m){b.textContent=m;setTimeout(function(){b.textContent=lab;},1800);}
      if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){done('Copied');},function(){done('Copy failed');});}
      else{var r=document.createRange();r.selectNodeContents(document.getElementById(b.getAttribute('data-copy')));var s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');done('Copied');}catch(e){done('Select and copy');}}
    });
  });
  var f=document.getElementById('contact-form');
  if(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var g=function(n){return f.elements[n].value.trim();};
      var title='['+g('kind')+'] '+g('subject');
      var body='**Type:** '+g('kind')+'\n**Domain:** '+g('domain')+'\n**Name / affiliation:** '+(g('name')||'(not given)')+'\n\n'+g('message')+'\n';
      var url=f.getAttribute('data-issues')+'?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);
      var out=document.getElementById('contact-out');
      out.hidden=false;out.querySelector('a').href=url;out.querySelector('a').focus();
    });
  }
})();


/* Interactive 3D Earth for the FUNDANICS homepage. */
(function(){
  var stage=document.getElementById('orbital-stage'),canvas=document.getElementById('orbital-canvas');
  if(!stage||!canvas)return;
  var hint=document.getElementById('orbital-hint'),script=document.createElement('script');
  script.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';
  script.async=true;script.onload=start;
  script.onerror=function(){if(hint)hint.textContent='3D EARTH UNAVAILABLE · STATIC VIEW ACTIVE';};
  document.head.appendChild(script);
  function start(){
    if(!window.THREE)return;
    var T=window.THREE,renderer,scene,camera,earthGroup,clouds,paused=false,drag=false,zoom=5.15;
    var target={x:-.12,y:.42},px=0,py=0;
    try{
      renderer=new T.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.setSize(stage.clientWidth,stage.clientHeight,false);canvas.style.background='transparent';
      renderer.setClearColor(0x000000,0);renderer.setClearAlpha(0);
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
      scene=new T.Scene();
      camera=new T.PerspectiveCamera(34,stage.clientWidth/stage.clientHeight,.1,100);
      camera.position.set(0,0,zoom);
      scene.add(new T.AmbientLight(0x7185a6,.8));
      var sun=new T.DirectionalLight(0xfff1d8,3.0);sun.position.set(-4,2.8,5);scene.add(sun);
      var blueFill=new T.PointLight(0x3c75bd,1.2,18);blueFill.position.set(4,-2,-3);scene.add(blueFill);
      var earthGroup=new T.Group();scene.add(earthGroup);
      var loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
      function fallbackEarthTexture(){
        var c=document.createElement('canvas');c.width=1024;c.height=512;
        var x=c.getContext('2d');
        var ocean=x.createLinearGradient(0,0,1024,512);ocean.addColorStop(0,'#061a38');ocean.addColorStop(.48,'#14518a');ocean.addColorStop(1,'#06152f');
        x.fillStyle=ocean;x.fillRect(0,0,1024,512);
        function land(points,fill){x.beginPath();points.forEach(function(p,i){if(i===0)x.moveTo(p[0],p[1]);else x.lineTo(p[0],p[1]);});x.closePath();x.fillStyle=fill;x.fill();}
        var green='#66865c',sand='#9b956b';
        land([[90,95],[130,65],[175,72],[205,98],[192,130],[166,143],[150,180],[122,174],[112,145],[88,130]],green);
        land([[190,185],[220,195],[235,235],[220,280],[205,330],[183,365],[168,322],[174,270],[158,230]],sand);
        land([[420,100],[455,78],[495,85],[520,112],[550,115],[565,145],[535,164],[510,151],[486,174],[455,155],[435,130]],green);
        land([[470,180],[510,170],[540,205],[548,255],[525,305],[500,340],[478,300],[455,250]],sand);
        land([[535,90],[590,70],[650,80],[690,100],[730,95],[775,120],[820,145],[800,180],[760,176],[735,205],[700,190],[675,220],[640,190],[610,165],[580,155],[550,130]],green);
        land([[700,235],[745,220],[780,250],[795,300],[770,350],[735,380],[705,345],[690,290]],green);
        land([[845,325],[880,305],[920,318],[935,345],[905,365],[870,360]],sand);
        for(var i=0;i<1200;i++){var px=Math.random()*1024,py=Math.random()*512,r=Math.random()*1.4+.2;x.fillStyle='rgba(255,255,255,'+(Math.random()*.08)+')';x.fillRect(px,py,r,r);}
        return new T.CanvasTexture(c);
      }
      var fallback=fallbackEarthTexture();
      fallback.colorSpace=T.SRGBColorSpace;
      var earthMat=new T.MeshPhongMaterial({map:fallback,specular:new T.Color(0x263d59),shininess:18});
      var earth=new T.Mesh(new T.SphereGeometry(1.28,80,64),earthMat);earthGroup.add(earth);
      loader.load('https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg',function(tex){
        tex.colorSpace=T.SRGBColorSpace;earthMat.map=tex;earthMat.needsUpdate=true;fallback.dispose();
      },undefined,function(){});
      // Additive city-light map: visible on the night hemisphere like orbital Earth imagery.
      var nightMat=new T.MeshBasicMaterial({color:0xffc978,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false});
      var nightEarth=new T.Mesh(new T.SphereGeometry(1.284,80,64),nightMat);earthGroup.add(nightEarth);
      loader.load('https://threejs.org/examples/textures/planets/earth_lights_2048.png',function(tex){
        tex.colorSpace=T.SRGBColorSpace;nightMat.map=tex;nightMat.needsUpdate=true;
      },undefined,function(){});
      var cloudMat=new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.19,depthWrite:false});
      clouds=new T.Mesh(new T.SphereGeometry(1.296,72,56),cloudMat);earthGroup.add(clouds);
      loader.load('https://threejs.org/examples/textures/planets/earth_clouds_1024.png',function(tex){
        tex.colorSpace=T.SRGBColorSpace;cloudMat.map=tex;cloudMat.transparent=true;cloudMat.opacity=.24;cloudMat.needsUpdate=true;
      },undefined,function(){});
      var atmo=new T.Mesh(new T.SphereGeometry(1.34,72,56),new T.MeshBasicMaterial({color:0x4b9dff,transparent:true,opacity:.105,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false}));
      earthGroup.add(atmo);
      var starsGeo=new T.BufferGeometry(),stars=[];
      for(var s=0;s<650;s++){var v=new T.Vector3((Math.random()-.5)*15,(Math.random()-.5)*9,(Math.random()-.5)*8);if(v.length()<3)v.multiplyScalar(1.5);stars.push(v.x,v.y,v.z);}
      starsGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));
      scene.add(new T.Points(starsGeo,new T.PointsMaterial({color:0xdce8ff,size:.012,transparent:true,opacity:.65,sizeAttenuation:true})));
      // Layered orbital rings: fine metallic trajectories with restrained luminous accents.
      var rings=new T.Group();scene.add(rings);
      function addRing(radius,tube,color,opacity,tiltX,tiltY,tiltZ){
        var material=new T.MeshBasicMaterial({color:color,transparent:true,opacity:opacity,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false});
        var mesh=new T.Mesh(new T.TorusGeometry(radius,tube,8,240),material);
        mesh.rotation.set(tiltX,tiltY,tiltZ);rings.add(mesh);return mesh;
      }
      addRing(1.78,.009,0xc6d9f5,.78,1.04,.22,-.28);
      addRing(1.91,.006,0x6c9edb,.62,.72,-.3,.48);
      addRing(2.12,.005,0xd8dce5,.48,1.28,.18,-.12);
      addRing(1.66,.004,0x8fa9cc,.46,.42,.8,.72);
      addRing(2.28,.0025,0x6c9edb,.28,.95,-.65,.22);
      // Tiny orbital markers sit on separate trajectories.
      var markerMat=new T.MeshBasicMaterial({color:0xe8f1ff});
      var markerA=new T.Mesh(new T.SphereGeometry(.026,12,10),markerMat);rings.add(markerA);
      var markerB=new T.Mesh(new T.SphereGeometry(.017,10,8),new T.MeshBasicMaterial({color:0x8fb8ee}));rings.add(markerB);
      // A single fine orbital trajectory, deliberately not a solid ring around Earth.
      var orbitPts=[];for(var k=0;k<=240;k++){var a=k/240*Math.PI*2;orbitPts.push(new T.Vector3(Math.cos(a)*2.05,Math.sin(a)*.57,Math.sin(a)*.2));}
      var orbitGeo=new T.BufferGeometry().setFromPoints(orbitPts);
      var orbitLine=new T.Line(orbitGeo,new T.LineBasicMaterial({color:0x8ba8d1,transparent:true,opacity:.22}));
      orbitLine.rotation.z=-.28;scene.add(orbitLine);
      // Detailed low-poly satellite with a metallic bus and twin solar arrays.
      var sat=new T.Group();scene.add(sat);
      var satBody=new T.Mesh(new T.BoxGeometry(.12,.085,.1),new T.MeshStandardMaterial({color:0xd9e0eb,metalness:.82,roughness:.28}));
      sat.add(satBody);
      var antenna=new T.Mesh(new T.CylinderGeometry(.006,.006,.12,8),new T.MeshBasicMaterial({color:0xe8edf7}));
      antenna.position.y=.09;sat.add(antenna);
      var panelMat=new T.MeshStandardMaterial({color:0x244c7e,metalness:.55,roughness:.34,emissive:0x0b1d32});
      [-1,1].forEach(function(side){
        var panel=new T.Mesh(new T.BoxGeometry(.22,.012,.105),panelMat);
        panel.position.x=side*.17;sat.add(panel);
        var gridLine=new T.Mesh(new T.BoxGeometry(.225,.003,.006),new T.MeshBasicMaterial({color:0x8eb9e8}));
        gridLine.position.set(side*.17,.009,0);sat.add(gridLine);
      });
      var satLight=new T.PointLight(0x8bbcff,.65,.55);sat.add(satLight);
      var sat2=sat.clone();scene.add(sat2);
      stage.classList.add('is-ready');
      if(hint)hint.textContent='DRAG TO ROTATE · SCROLL TO ZOOM';
      function resize(){var w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
      if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
      stage.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;drag=true;stage.classList.add('is-dragging');px=e.clientX;py=e.clientY;stage.setPointerCapture(e.pointerId);});
      stage.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;target.y+=dx*.006;target.x=Math.max(-1.15,Math.min(1.15,target.x+dy*.004));});
      function release(){drag=false;stage.classList.remove('is-dragging');}
      stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',release);
      stage.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(3.7,Math.min(7.4,zoom+e.deltaY*.003));},{passive:false});
      stage.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){target.y-=.12;e.preventDefault();}if(e.key==='ArrowRight'){target.y+=.12;e.preventDefault();}if(e.key==='ArrowUp'){target.x=Math.max(-1.15,target.x-.1);e.preventDefault();}if(e.key==='ArrowDown'){target.x=Math.min(1.15,target.x+.1);e.preventDefault();}});
      document.getElementById('orbit-reset').addEventListener('click',function(){target.x=-.12;target.y=.42;zoom=5.15;});
      document.getElementById('orbit-pause').addEventListener('click',function(){paused=!paused;this.textContent=paused?'▶':'Ⅱ';this.setAttribute('aria-label',paused?'Resume Earth rotation':'Pause Earth rotation');});
      var clock=new T.Clock();
      function render(){requestAnimationFrame(render);var dt=Math.min(clock.getDelta(),.05);if(!paused&&!drag)target.y+=dt*.035;earthGroup.rotation.x+=(target.x-earthGroup.rotation.x)*.055;earthGroup.rotation.y+=(target.y-earthGroup.rotation.y)*.055;if(clouds)clouds.rotation.y+=paused?0:dt*.012;rings.rotation.copy(earthGroup.rotation);markerA.position.set(Math.cos(clock.elapsedTime*.16)*1.78,Math.sin(clock.elapsedTime*.16)*.56,Math.sin(clock.elapsedTime*.16)*1.69);markerB.position.set(Math.cos(-clock.elapsedTime*.11)*1.91,Math.sin(-clock.elapsedTime*.11)*1.3,Math.sin(-clock.elapsedTime*.11)*.7);sat.position.set(Math.cos(clock.elapsedTime*.18)*2.05,Math.sin(clock.elapsedTime*.18)*.57,Math.sin(clock.elapsedTime*.18)*.2);sat.lookAt(0,0,0);sat2.position.set(Math.cos(clock.elapsedTime*.12+2.4)*2.26,Math.sin(clock.elapsedTime*.12+2.4)*.68,Math.sin(clock.elapsedTime*.12+2.4)*.18);sat2.lookAt(0,0,0);camera.position.z+=(zoom-camera.position.z)*.08;camera.lookAt(0,0,0);renderer.render(scene,camera);}
      render();
    }catch(err){if(hint)hint.textContent='3D EARTH UNAVAILABLE · STATIC VIEW ACTIVE';if(renderer)renderer.dispose();}
  }
})();
