(function(){
  // Enforce presentation-only browsing: block text selection outside editable controls.
  document.addEventListener('selectstart',function(event){
    var el=event.target&&event.target.closest?event.target.closest('input,textarea,[contenteditable="true"],[data-allow-select]'):null;
    if(!el) event.preventDefault();
  },true);
  document.addEventListener('dragstart',function(event){
    if(!(event.target&&event.target.closest&&event.target.closest('a,img,[draggable="true"]'))) event.preventDefault();
  },true);
  // Site-wide animated starfield and satellite layer.
  (function initCosmicBackdrop(){
    if(document.getElementById('cosmic-backdrop')) return;
    var canvas=document.createElement('canvas');
    canvas.id='cosmic-backdrop';
    canvas.setAttribute('aria-hidden','true');
    canvas.setAttribute('role','presentation');
    document.body.prepend(canvas);
    var ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx) return;
    var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var w=0,h=0,dpr=1,stars=[],last=0,raf=0;
    var count=window.innerWidth<700?58:112;
    function rand(a,b){return a+Math.random()*(b-a);}
    function resize(){
      w=window.innerWidth;h=window.innerHeight;dpr=Math.min(window.devicePixelRatio||1,1.5);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      canvas.style.width=w+'px';canvas.style.height=h+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);
      count=w<700?58:112;
      stars=Array.from({length:count},function(){return{x:rand(0,w),y:rand(0,h),r:rand(.35,1.35),a:rand(.16,.72),phase:rand(0,Math.PI*2),speed:rand(.35,1.25)};});
      draw(0);
    }
    var craft=[
      {phase:.15,speed:.000095,rx:.39,ry:.23,cy:.28,size:1},
      {phase:2.1,speed:-.000072,rx:.34,ry:.31,cy:.68,size:.78},
      {phase:4.2,speed:.000061,rx:.46,ry:.18,cy:.49,size:.68},
      {phase:5.4,speed:-.000052,rx:.27,ry:.38,cy:.42,size:.62}
    ];
    function satellite(x,y,size,angle,alpha){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;
      ctx.strokeStyle='rgba(174,205,239,.72)';ctx.lineWidth=.75;
      ctx.fillStyle='rgba(118,157,205,.34)';
      ctx.fillRect(-size*5,-size*1.3,size*3.2,size*2.6);
      ctx.fillRect(size*1.8,-size*1.3,size*3.2,size*2.6);
      ctx.strokeRect(-size*5,-size*1.3,size*3.2,size*2.6);
      ctx.strokeRect(size*1.8,-size*1.3,size*3.2,size*2.6);
      ctx.fillStyle='rgba(230,238,249,.95)';ctx.fillRect(-size*1.8,-size*1.8,size*3.6,size*3.6);
      ctx.strokeStyle='rgba(210,226,246,.7)';ctx.beginPath();ctx.moveTo(0,-size*1.8);ctx.lineTo(size*.2,-size*4.2);ctx.stroke();
      ctx.restore();
    }
    function draw(time){
      ctx.clearRect(0,0,w,h);
      stars.forEach(function(s){
        var twinkle=reduced?1:(.72+.28*Math.sin(time*.001*s.speed+s.phase));
        ctx.globalAlpha=s.a*twinkle;ctx.fillStyle='#dce9fb';
        ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
        if(s.r>1.12){ctx.globalAlpha*=.22;ctx.fillRect(s.x-3,s.y-.35,6,.7);ctx.fillRect(s.x-.35,s.y-3,.7,6);}
      });
      ctx.globalAlpha=1;
      if(!reduced){
        craft.forEach(function(c,i){
          var a=c.phase+time*c.speed;
          var x=w*(.5+Math.cos(a)*c.rx),y=h*(c.cy+Math.sin(a)*c.ry);
          var tx=-Math.sin(a)*c.rx*w,ty=Math.cos(a)*c.ry*h;
          var angle=Math.atan2(ty,tx);
          // A short fading motion streak; no orbit paths or rings.
          ctx.strokeStyle='rgba(135,169,211,.2)';ctx.lineWidth=.7;ctx.beginPath();
          ctx.moveTo(x-Math.cos(angle)*13*c.size,y-Math.sin(angle)*13*c.size);
          ctx.lineTo(x-Math.cos(angle)*3*c.size,y-Math.sin(angle)*3*c.size);ctx.stroke();
          satellite(x,y,c.size,angle,.5+i*.09);
        });
      }
      ctx.globalAlpha=1;
    }
    function tick(t){
      raf=0;
      if(document.visibilityState==='hidden') return;
      if(!last||t-last>28){draw(t);last=t;}
      if(!reduced) raf=requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange',function(){
      if(document.visibilityState==='visible'&&!reduced&&!raf) raf=requestAnimationFrame(tick);
    });
    window.addEventListener('resize',resize,{passive:true});
    resize();
    if(!reduced) raf=requestAnimationFrame(tick);
  })();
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
      var earthGroup=new T.Group();scene.add(earthGroup);earthGroup.visible=false;
      var earthReady=false;
      var loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
      var earthMat=new T.MeshPhongMaterial({color:0x10233d,specular:new T.Color(0x263d59),shininess:18});
      var earth=new T.Mesh(new T.SphereGeometry(1.28,80,64),earthMat);earthGroup.add(earth);
      loader.load('https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg',function(tex){
        tex.colorSpace=T.SRGBColorSpace;earthMat.map=tex;earthMat.color.set(0xffffff);earthMat.needsUpdate=true;
        earthReady=true;earthGroup.visible=true;
        if(typeof sat!=='undefined'&&sat)sat.visible=true;
        if(typeof sat2!=='undefined'&&sat2)sat2.visible=true;
      },undefined,function(){
        // Keep the viewport clean rather than displaying the obsolete flat fallback globe.
        earthGroup.visible=false;
      });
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
      // Orbital rings intentionally removed; retain satellites only.
      // No orbital trajectory: satellites move freely around Earth.
      // Detailed low-poly satellite with a metallic bus and twin solar arrays.
      var sat=new T.Group();scene.add(sat);sat.visible=false;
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
      var sat2=sat.clone();scene.add(sat2);sat2.visible=false;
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
      function render(){requestAnimationFrame(render);var dt=Math.min(clock.getDelta(),.05);if(!paused&&!drag)target.y+=dt*.035;earthGroup.rotation.x+=(target.x-earthGroup.rotation.x)*.055;earthGroup.rotation.y+=(target.y-earthGroup.rotation.y)*.055;if(clouds)clouds.rotation.y+=paused?0:dt*.012;sat.position.set(Math.cos(clock.elapsedTime*.18)*2.05,Math.sin(clock.elapsedTime*.18)*.57,Math.sin(clock.elapsedTime*.18)*.2);sat.lookAt(0,0,0);sat2.position.set(Math.cos(clock.elapsedTime*.12+2.4)*2.26,Math.sin(clock.elapsedTime*.12+2.4)*.68,Math.sin(clock.elapsedTime*.12+2.4)*.18);sat2.lookAt(0,0,0);camera.position.z+=(zoom-camera.position.z)*.08;camera.lookAt(0,0,0);renderer.render(scene,camera);}
      render();
    }catch(err){if(hint)hint.textContent='3D EARTH UNAVAILABLE · STATIC VIEW ACTIVE';if(renderer)renderer.dispose();}
  }
})();
