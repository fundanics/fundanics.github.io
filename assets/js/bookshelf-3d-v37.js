(function(){
  'use strict';
  var stage=document.getElementById('bookshelf3d-stage');
  var canvas=document.getElementById('bookshelf-3d-canvas');
  var loading=document.getElementById('bookshelf3d-loading');
  var fallback=document.getElementById('bookshelf3d-fallback');
  var openFadh=document.getElementById('book-select');
  var indexLink=document.getElementById('research-index-select');
  var countLabel=document.getElementById('bookshelf-volume-count');
  if(!stage||!canvas)return;

  function showFallback(){
    if(loading)loading.hidden=true;
    if(fallback)fallback.hidden=false;
    var button=document.getElementById('bookshelf-fallback-open');
    if(button&&openFadh)button.addEventListener('click',function(){openFadh.click();});
  }
  function loadThree(){
    if(window.THREE)return Promise.resolve(window.THREE);
    if(window.__fundanicsThreePromise){
      return window.__fundanicsThreePromise.then(function(){return window.THREE;});
    }
    window.__fundanicsThreePromise=new Promise(function(resolve,reject){
      var existing=document.querySelector('script[data-fundanics-three]');
      if(existing){
        if(window.THREE){resolve(window.THREE);return;}
        existing.addEventListener('load',function(){resolve(window.THREE);},{once:true});
        existing.addEventListener('error',reject,{once:true});
        return;
      }
      var tag=document.createElement('script');
      tag.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';
      tag.async=true;
      tag.dataset.fundanicsThree='1';
      tag.addEventListener('load',function(){resolve(window.THREE);},{once:true});
      tag.addEventListener('error',reject,{once:true});
      document.head.appendChild(tag);
    });
    return window.__fundanicsThreePromise;
  }

  function init(T){
    if(!T||!T.WebGLRenderer){showFallback();return;}
    var scene=new T.Scene();
    var camera=new T.PerspectiveCamera(36,1,.1,90);
    camera.position.set(0,.2,16);
    camera.lookAt(0,0,0);

    var renderer;
    try{
      renderer=new T.WebGLRenderer({
        canvas:canvas,alpha:true,antialias:true,
        powerPreference:'high-performance',premultipliedAlpha:false
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
      renderer.setClearColor(0x000000,0);
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.22;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
    }catch(error){showFallback();return;}

    scene.add(new T.HemisphereLight(0xe4edf8,0x33251c,1.45));
    scene.add(new T.AmbientLight(0xffffff,.58));
    var key=new T.DirectionalLight(0xffe4c3,3.1);
    key.position.set(-5,8,9);
    key.castShadow=true;
    key.shadow.mapSize.set(2048,2048);
    key.shadow.camera.left=-7;key.shadow.camera.right=7;
    key.shadow.camera.top=6;key.shadow.camera.bottom=-6;
    key.shadow.bias=-.00025;
    scene.add(key);
    var fill=new T.DirectionalLight(0xa7c5e8,1.1);
    fill.position.set(6,2,5);scene.add(fill);
    var rim=new T.PointLight(0xd39a65,35,11,2);
    rim.position.set(0,4,-1.5);scene.add(rim);

    var wall=new T.Mesh(
      new T.PlaneGeometry(12.4,9.3),
      new T.MeshStandardMaterial({color:0x0b1118,roughness:1,metalness:0})
    );
    wall.position.z=-1.2;
    wall.receiveShadow=true;
    scene.add(wall);

    function seeded(seed){
      var n=seed>>>0;
      return function(){
        n=(n*1664525+1013904223)>>>0;
        return n/4294967296;
      };
    }
    function woodTexture(seed,baseA,baseB){
      var c=document.createElement('canvas');c.width=1024;c.height=512;
      var x=c.getContext('2d'),rnd=seeded(seed);
      var g=x.createLinearGradient(0,0,0,512);
      g.addColorStop(0,baseA);g.addColorStop(.48,'#9a6848');g.addColorStop(1,baseB);
      x.fillStyle=g;x.fillRect(0,0,1024,512);
      for(var i=0;i<780;i++){
        var y=rnd()*512,amp=1+rnd()*5,phase=rnd()*6.28;
        x.beginPath();
        x.moveTo(0,y);
        x.bezierCurveTo(250,y+Math.sin(phase)*amp,650,y+Math.cos(phase)*amp,1024,y+Math.sin(phase+.5)*amp);
        x.strokeStyle=(i%4===0?'rgba(46,25,15,':'rgba(242,190,143,')+(0.025+rnd()*.09)+')';
        x.lineWidth=.4+rnd()*2.2;x.stroke();
      }
      for(var k=0;k<10;k++){
        var kx=rnd()*1024,ky=rnd()*512,rx=8+rnd()*27,ry=2+rnd()*7;
        x.beginPath();x.ellipse(kx,ky,rx,ry,rnd()*.08,0,Math.PI*2);
        x.strokeStyle='rgba(58,32,19,.17)';x.lineWidth=1.5;x.stroke();
        x.beginPath();x.ellipse(kx,ky,rx*.55,ry*.5,rnd()*.08,0,Math.PI*2);
        x.strokeStyle='rgba(225,173,127,.2)';x.lineWidth=1;x.stroke();
      }
      var tex=new T.CanvasTexture(c);
      tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=T.RepeatWrapping;tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
      return tex;
    }
    var grain=woodTexture(29,'#bb8059','#593725');
    var supportGrain=grain.clone();supportGrain.needsUpdate=true;supportGrain.repeat.set(.65,1.8);
    var topMaterial=new T.MeshPhysicalMaterial({
      map:grain,roughness:.52,metalness:.015,bumpMap:grain,bumpScale:.032,
      clearcoat:.12,clearcoatRoughness:.62
    });
    var edgeMaterial=new T.MeshStandardMaterial({
      map:supportGrain,roughness:.58,metalness:.01,bumpMap:supportGrain,bumpScale:.025
    });
    var supportMaterial=new T.MeshPhysicalMaterial({
      map:supportGrain,roughness:.5,metalness:.01,bumpMap:supportGrain,bumpScale:.028,
      clearcoat:.1,clearcoatRoughness:.65
    });
    var joineryMaterial=new T.MeshStandardMaterial({color:0x70472f,roughness:.68});
    var woodHighlight=new T.MeshStandardMaterial({color:0xb98259,roughness:.56});

    var shelfLevels=[2.92,1.45,-.02,-1.49,-2.96];
    var shelfWidth=10.8,shelfDepth=.82,shelfArch=.43;
    function shelfCurve(x){return shelfArch*(1-Math.pow(x/(shelfWidth/2),2));}
    function curvedBoardGeometry(){
      var shape=new T.Shape();
      var half=shelfWidth/2,thick=.28;
      shape.moveTo(-half,0);
      shape.quadraticCurveTo(0,shelfArch,half,0);
      shape.lineTo(half,-thick);
      shape.quadraticCurveTo(0,shelfArch-thick,-half,-thick);
      shape.closePath();
      var g=new T.ExtrudeGeometry(shape,{
        depth:shelfDepth,steps:1,curveSegments:48,
        bevelEnabled:true,bevelSegments:4,bevelSize:.045,bevelThickness:.035
      });
      g.translate(0,0,-shelfDepth/2);
      g.computeVertexNormals();
      return g;
    }
    var boardGeometry=curvedBoardGeometry();
    shelfLevels.forEach(function(level,index){
      var board=new T.Mesh(boardGeometry,[topMaterial,edgeMaterial]);
      board.position.set(0,level,0);
      board.castShadow=true;board.receiveShadow=true;
      board.userData.shelfIndex=index;
      scene.add(board);
      // A slim underside shadow lip gives each board real thickness.
      var lip=new T.Mesh(
        new T.BoxGeometry(shelfWidth-.28,.065,.73),
        new T.MeshStandardMaterial({color:0x553324,roughness:.75})
      );
      lip.position.set(0,level-.245,-.015);
      lip.castShadow=true;scene.add(lip);
    });

    function roundedBeamGeometry(width,depth,length){
      var shape=new T.Shape(),r=Math.min(.045,width*.24,depth*.24);
      var x=width/2,y=depth/2;
      shape.moveTo(-x+r,-y);
      shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
      shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);
      shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);
      shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
      var geom=new T.ExtrudeGeometry(shape,{
        depth:length,steps:1,bevelEnabled:true,bevelSegments:3,
        bevelSize:.018,bevelThickness:.018,curveSegments:5
      });
      geom.translate(0,0,-length/2);
      geom.computeVertexNormals();
      return geom;
    }
    var supportXs=[-4.86,-2.43,0,2.43,4.86];
    var beamHits=[];
    supportXs.forEach(function(baseX,supportIndex){
      var pts=[];
      var count=24,topY=3.85,bottomY=-3.52;
      for(var i=0;i<=count;i++){
        var t=i/count,y=topY+(bottomY-topY)*t;
        var x=baseX+(supportIndex===0||supportIndex===4?-.12: .055)*Math.sin(t*Math.PI);
        var z=.015+.035*Math.sin(t*Math.PI);
        pts.push(new T.Vector3(x,y,z));
      }
      for(var j=0;j<count;j++){
        var a=pts[j],b=pts[j+1],direction=new T.Vector3().subVectors(b,a);
        var length=direction.length();
        var geom=roundedBeamGeometry(.19,.23,length+.045);
        var mesh=new T.Mesh(geom,supportMaterial);
        mesh.position.copy(a).add(b).multiplyScalar(.5);
        mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),direction.normalize());
        mesh.castShadow=true;mesh.receiveShadow=true;
        scene.add(mesh);beamHits.push(mesh);
      }
      // Dark end-grain caps make the timber uprights feel cut and finished.
      var cap=new T.Mesh(new T.CylinderGeometry(.11,.11,.045,12),edgeMaterial);
      cap.rotation.x=Math.PI/2;
      cap.position.set(baseX,topY+.02,.03);cap.castShadow=true;scene.add(cap);
    });

    // Countersunk wooden pegs at real board/support junctions.
    shelfLevels.forEach(function(level){
      supportXs.forEach(function(x){
        var pin=new T.Mesh(new T.CylinderGeometry(.026,.026,.018,16),joineryMaterial);
        pin.rotation.x=Math.PI/2;
        pin.position.set(x,level+shelfCurve(x)-.11,.435);
        pin.castShadow=true;scene.add(pin);
        var glint=new T.Mesh(new T.SphereGeometry(.006,8,6),woodHighlight);
        glint.position.set(x-.008,level+shelfCurve(x)-.102,.449);
        scene.add(glint);
      });
    });

    function pageEdgeTexture(){
      var c=document.createElement('canvas');c.width=256;c.height=512;
      var x=c.getContext('2d');x.fillStyle='#e8e1d2';x.fillRect(0,0,256,512);
      for(var i=0;i<510;i+=3){
        x.fillStyle=i%9===0?'rgba(93,80,62,.22)':'rgba(255,255,255,.42)';
        x.fillRect(0,i,256,1);
      }
      var tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
    }
    var pagesTex=pageEdgeTexture();
    var pageMaterial=new T.MeshStandardMaterial({map:pagesTex,color:0xf2ecdf,roughness:.95});
    var coverPalette=[0x193754,0x4d3027,0x243a31,0x33384f,0x6a4930,0x263d58];
    function coverTexture(record,index){
      var c=document.createElement('canvas');c.width=256;c.height=768;
      var x=c.getContext('2d');
      var colors=['#193a5d','#53372b','#294238','#3a4055','#725034','#274664'];
      var g=x.createLinearGradient(0,0,256,0);
      g.addColorStop(0,'#071727');g.addColorStop(.22,colors[index%colors.length]);
      g.addColorStop(.75,'#122a40');g.addColorStop(1,'#071521');
      x.fillStyle=g;x.fillRect(0,0,256,768);
      x.strokeStyle='rgba(223,198,158,.72)';x.lineWidth=3;x.strokeRect(14,12,228,744);
      x.strokeStyle='rgba(223,198,158,.25)';x.lineWidth=1;x.strokeRect(22,20,212,728);
      x.fillStyle='#e1cfad';x.textAlign='center';
      x.font='bold 13px Georgia';x.fillText('FUNDANICS',128,46);
      x.font='10px monospace';x.fillStyle='rgba(225,211,184,.82)';
      x.fillText('RESEARCH',128,65);
      x.strokeStyle='rgba(220,193,155,.38)';x.lineWidth=1;
      x.beginPath();x.moveTo(55,88);x.lineTo(201,88);x.stroke();
      var title=String(record.slug||record.record_code||'RESEARCH').replace(/[-_]/g,' ').toUpperCase();
      x.save();
      x.translate(128,390);
      x.rotate(-Math.PI/2);
      x.fillStyle='#f3ead7';
      x.font='bold 34px Georgia';
      x.textBaseline='middle';
      x.fillText(title.slice(0,24),0,0,610);
      x.restore();
      x.strokeStyle='rgba(220,193,155,.38)';x.beginPath();x.moveTo(55,690);x.lineTo(201,690);x.stroke();
      x.font='10px monospace';x.fillStyle='#d1c2a6';
      x.fillText(String(record.record_code||'FUNDANICS'),128,715);
      x.font='9px monospace';x.fillText('VOL. '+String(index+1).padStart(3,'0')+' · '+String(record.version_label||'2026').toUpperCase(),128,733);
      var tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
      return tex;
    }
    var pageMeshes=[],bookGroups=[];
    var hitMeshes=[];
    function makeBook(record,index,row,xPos){
      var group=new T.Group();
      var width=.34,height=1.02,depth=.2;
      // The page block is a solid volume; its top and side grain lines read as paper edges.
      var block=new T.Mesh(
        new T.BoxGeometry(width-.026,height-.032,depth-.024),
        pageMaterial
      );
      block.position.set(.012,0,0);
      block.castShadow=true;block.receiveShadow=true;group.add(block);

      // Two rigid cover boards wrap around the block. The spine is the visible face.
      var coverColor=coverPalette[index%coverPalette.length];
      var boardMaterial=new T.MeshStandardMaterial({color:coverColor,roughness:.58,metalness:.025});
      var frontBoard=new T.Mesh(new T.BoxGeometry(width,height,.022),boardMaterial);
      frontBoard.position.z=depth/2-.006;frontBoard.castShadow=true;group.add(frontBoard);
      var backBoard=new T.Mesh(new T.BoxGeometry(width,height,.022),boardMaterial);
      backBoard.position.z=-depth/2+.006;backBoard.castShadow=true;group.add(backBoard);

      // A separate rounded spine shell and embossed, vertically oriented title label.
      var spineMaterial=new T.MeshPhysicalMaterial({
        color:coverColor,roughness:.4,metalness:.035,clearcoat:.22,clearcoatRoughness:.55
      });
      var spine=new T.Mesh(new T.BoxGeometry(.045,height+.015,depth+.018),spineMaterial);
      spine.position.x=-width/2-.004;
      spine.castShadow=true;group.add(spine);
      var spineFace=new T.Mesh(
        new T.PlaneGeometry(depth-.025,height-.055),
        new T.MeshStandardMaterial({
          map:coverTexture(record,index),roughness:.48,metalness:.025,
          side:T.DoubleSide
        })
      );
      spineFace.position.x=-width/2-.028;
      spineFace.rotation.y=-Math.PI/2;
      group.add(spineFace);

      // Raised headbands and footbands are small separate pieces, not painted lines.
      [-.405,.405].forEach(function(y){
        var band=new T.Mesh(
          new T.BoxGeometry(.052,.018,depth+.027),
          new T.MeshStandardMaterial({color:0x9a7850,roughness:.42,metalness:.38})
        );
        band.position.set(-width/2-.006,y,0);group.add(band);
      });
      group.position.set(
        xPos,
        shelfLevels[row]+shelfCurve(xPos)+height/2+.015,
        .62+(index%3)*.018
      );
      // Turn the spine outward to the camera, like a real book standing on a shelf.
      group.rotation.y=Math.PI/2+(index%3-.9)*.035;
      group.rotation.z=(index%2?-.022:.016);
      group.userData.record=record;
      group.userData.targetScale=1;
      scene.add(group);
      group.traverse(function(obj){
        if(obj.isMesh){
          obj.castShadow=true;obj.receiveShadow=true;
          obj.userData.bookGroup=group;
          hitMeshes.push(obj);
        }
      });
      bookGroups.push(group);
      return group;
    }
    var recordList=[];
    var layout=[
      {row:0,x:-3.78},{row:0,x:-3.34},
      {row:1,x:3.42},{row:1,x:3.86},
      {row:2,x:-3.68},{row:2,x:-3.24},
      {row:3,x:2.75},{row:3,x:3.19},
      {row:4,x:-1.35},{row:4,x:-.91}
    ];
    function addBooks(records){
      // Rebuild only the book groups; the wooden structure remains a single static scene.
      bookGroups.forEach(function(g){scene.remove(g);});
      bookGroups=[];hitMeshes=[];
      recordList=records||[];
      recordList.forEach(function(record,index){
        if(index>=layout.length)return;
        var slot=layout[index];
        makeBook(record,index,slot.row,slot.x);
      });
      var indexRecord={slug:'research-index',record_code:'INDEX',title:'Research Index',version_label:'CATALOGUE',page_path:'research/'};
      if(recordList.length<layout.length){
        var slot=layout[Math.min(recordList.length,layout.length-1)];
        makeBook(indexRecord,recordList.length,slot.row,slot.x);
      }
      if(countLabel)countLabel.textContent=String(recordList.length).padStart(2,'0')+' PUBLISHED VOLUMES';
    }
    var raycaster=new T.Raycaster();
    var pointer=new T.Vector2();
    var hovered=null;
    function intersectBook(event){
      var rect=canvas.getBoundingClientRect();
      pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
      pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(pointer,camera);
      var hits=raycaster.intersectObjects(hitMeshes,false);
      return hits.length?(hits[0].object.userData.bookGroup||null):null;
    }
    canvas.addEventListener('pointermove',function(event){
      var group=intersectBook(event);
      if(group!==hovered){
        if(hovered)hovered.userData.targetScale=1;
        hovered=group;
        if(hovered)hovered.userData.targetScale=1.075;
        canvas.style.cursor=hovered?'pointer':'grab';
      }
    });
    canvas.addEventListener('pointerleave',function(){
      if(hovered)hovered.userData.targetScale=1;
      hovered=null;canvas.style.cursor='grab';
    });
    canvas.addEventListener('click',function(event){
      var group=intersectBook(event);
      if(!group)return;
      var record=group.userData.record||{};
      if(record.slug==='fadh'||record.record_code==='FND-2026-002'){
        if(openFadh)openFadh.click();
      }else if(record.page_path){
        var path=String(record.page_path);
        if(path.indexOf('://')===-1&&path.charAt(0)!=='/'&&path.split('/').indexOf('..')===-1){
          window.location.href='./'+path.replace(/^\.\//,'');
        }else if(indexLink){indexLink.click();}
      }else if(indexLink){indexLink.click();}
    });

    var clock=new T.Clock();
    var resizeObserver=null;
    function resize(){
      var width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      var aspect=width/height;
      var requiredHeight=Math.max(8.55,11.35/aspect);
      var fov=camera.fov*Math.PI/180;
      camera.position.z=(requiredHeight/(2*Math.tan(fov/2)))+.55;
      camera.position.y=width<600?.05:.18;
      camera.lookAt(0,0,0);
      camera.updateProjectionMatrix();
    }
    if(typeof ResizeObserver!=='undefined'){
      resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
    }else{window.addEventListener('resize',resize);}
    resize();

    var raf=0;
    function animate(){
      raf=window.requestAnimationFrame(animate);
      var t=clock.getElapsedTime();
      bookGroups.forEach(function(g,i){
        var s=g.userData.targetScale||1;
        var base=1+.002*Math.sin(t*.7+i*.6);
        var target=s===1?base:s;
        g.scale.lerp(new T.Vector3(target,target,target),.11);
      });
      renderer.render(scene,camera);
    }
    if(loading)loading.hidden=true;
    if(fallback)fallback.hidden=true;
    canvas.style.cursor='grab';
    addBooks([{slug:'fadh',record_code:'FND-2026-002',title:'FADH',version_label:'1.0',page_path:'hypothesis/fadh/'}]);
    animate();

    if(window.FUNDANICS_DB&&typeof window.FUNDANICS_DB.loadCatalogue==='function'){
      window.FUNDANICS_DB.loadCatalogue().then(function(records){
        var published=(records||[]).filter(function(item){return item&&item.slug&&item.title;});
        if(published.length)addBooks(published);
      }).catch(function(){});
    }
    document.addEventListener('visibilitychange',function(){
      if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}
      else if(!document.hidden&&!raf)animate();
    });
  }

  loadThree().then(init).catch(showFallback);
})();