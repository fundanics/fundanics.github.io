(function(){
  var $=function(i){return document.getElementById(i);};
  function num(id){return parseFloat($(id).value);}
  function fmt(x,d){if(!isFinite(x))return '—';d=d==null?3:d;var a=Math.abs(x);if(a!==0&&(a>=1e6||a<1e-3))return x.toExponential(d);return String(parseFloat(x.toFixed(d)));}
  function set(id,v){$(id).textContent=v;}
  // J0 via Bessel integral (1/pi) * int_0^pi cos(x sin t) dt, Simpson rule
  function J0(x){var n=600,h=Math.PI/n,s=Math.cos(0)+Math.cos(x*Math.sin(Math.PI)),i;for(i=1;i<n;i++)s+=(i%2?4:2)*Math.cos(x*Math.sin(i*h));return s*h/3/Math.PI;}
  function zero(n){var a=(n-0.25)*Math.PI-0.4,b=(n-0.25)*Math.PI+0.4,m,i;for(i=0;i<60;i++){m=(a+b)/2;if(J0(a)*J0(m)<=0)b=m;else a=m;}return (a+b)/2;}
  var ZEROS=[1,2,3,4,5,6].map(zero);
  window.FUNDANICS_LAB={J0:J0,zero:zero};
  // ---- Tool 1: Floquet / Bessel
  var cv=$('f-canvas');
  function drawF(x){
    var c=cv.getContext('2d'),W=cv.width,H=cv.height,L=46,R=14,T=14,B=34,xm=15,ymn=-0.5,ymx=1.05;
    function X(v){return L+(v/xm)*(W-L-R);} function Y(v){return T+(ymx-v)/(ymx-ymn)*(H-T-B);}
    c.clearRect(0,0,W,H);c.font='13px system-ui,sans-serif';c.strokeStyle='#e2e4e7';c.fillStyle='#555c66';c.lineWidth=1;
    var i,v;for(i=0;i<=15;i+=3){c.beginPath();c.moveTo(X(i),T);c.lineTo(X(i),H-B);c.stroke();c.fillText(i,X(i)-4,H-14);}
    [-0.4,0,0.4,0.8].forEach(function(y){c.beginPath();c.moveTo(L,Y(y));c.lineTo(W-R,Y(y));c.stroke();c.fillText(y.toFixed(1),8,Y(y)+4);});
    c.strokeStyle='#1b1f24';c.beginPath();c.moveTo(L,Y(0));c.lineTo(W-R,Y(0));c.stroke();
    c.strokeStyle='#1f3f8f';c.lineWidth=2;c.beginPath();for(v=0;v<=xm;v+=0.05){var px=X(v),py=Y(J0(v));if(v===0)c.moveTo(px,py);else c.lineTo(px,py);}c.stroke();
    c.fillStyle='#8c2b2b';ZEROS.forEach(function(z){if(z<=xm){c.beginPath();c.arc(X(z),Y(0),4,0,7);c.fill();}});
    c.strokeStyle='#8a5a00';c.setLineDash([5,4]);c.lineWidth=1.5;if(x<=xm){c.beginPath();c.moveTo(X(x),T);c.lineTo(X(x),H-B);c.stroke();}c.setLineDash([]);
    c.fillStyle='#444b54';c.fillText('x = K/ħω',W-90,H-14);c.fillText('J₀(x)',L+6,T+12);
  }
  function calcF(){
    var K=num('f-K'),hw=num('f-hw'),J=num('f-J'),x=K/hw,j=J0(x),z,best=0,k;
    for(k=0;k<ZEROS.length;k++){if(Math.abs(ZEROS[k]-x)<Math.abs(ZEROS[best]-x))best=k;}
    set('o-x',fmt(x,4));set('o-j0',fmt(j,5));set('o-jeff',fmt(J*j,5)+' (same units as J)');
    set('o-zero','x'+(best+1)+' = '+fmt(ZEROS[best],4)+'  (Δ = '+fmt(x-ZEROS[best],4)+')');
    set('o-spread',fmt(2*j*j,5));
    var warn=$('f-warn');warn.textContent=(hw<5*J)?'Outside the stated regime: ħω is not ≫ J, so the high-frequency formula is not reliable here.':'';
    drawF(x);
  }
  if(cv){['f-K','f-hw','f-J'].forEach(function(i){$(i).addEventListener('input',calcF);});
    var z=$('zeros');z.textContent=ZEROS.map(function(v,i){return 'x'+(i+1)+' = '+v.toFixed(4);}).join('   ');calcF();}
  // ---- Tool 2: vehicle momentum / power bounds
  function calcV(){
    var m=num('v-m'),g=num('v-g'),A=num('v-A'),rho=num('v-rho'),Cd=num('v-cd'),Af=num('v-Af'),vk=num('v-v');
    var T=m*g,v=vk/3.6,P=Math.pow(T,1.5)/Math.sqrt(2*rho*A),D=0.5*rho*Cd*Af*v*v,Pd=D*v,c=299792458;
    set('p-T',fmt(T,1)+' N');set('p-hover',fmt(P/1000,2)+' kW');set('p-vel',fmt(v,1)+' m/s');set('p-drag',fmt(D,0)+' N');set('p-dragP',fmt(Pd/1000,1)+' kW');
    set('p-rad',fmt(T*c,3)+' W');set('p-radT',fmt(1/c*1e9,3)+' nN per W');
  }
  if($('v-m')){['v-m','v-g','v-A','v-rho','v-cd','v-Af','v-v'].forEach(function(i){$(i).addEventListener('input',calcV);});calcV();}
  // ---- Tool 3: dipole force scale
  function calcD(){
    var F=num('d-F'),r=num('d-r'),mu0=4e-7*Math.PI,pr=F*2*Math.PI*Math.pow(r,4)/(3*mu0),eq=Math.sqrt(pr);
    var ref=(4/3)*Math.PI*1*1.0e6; // 1 m radius NdFeB sphere, M ~ 1e6 A/m
    set('d-prod',fmt(pr,3)+' A²m⁴');set('d-eq',fmt(eq,3)+' A·m²');set('d-ref',fmt(ref,3)+' A·m²');set('d-ratio',fmt(eq/ref,3)+' ×');
    var f1=3*mu0*ref*ref/(2*Math.PI*Math.pow(r,4));set('d-fref',fmt(f1,3)+' N');
  }
  if($('d-F')){['d-F','d-r'].forEach(function(i){$(i).addEventListener('input',calcD);});calcD();}
  // ---- Tool 4: numerical relation checker (SDSF)
  function calcR(){
    var D=num('r-D'),sD=num('r-sD'),c=num('r-c'),sc=num('r-sc'),Rm=num('r-Rm'),sR=num('r-sR');
    var Rp=c*D,sp=Rp*Math.sqrt(Math.pow(sD/D,2)+Math.pow(sc/c,2)),diff=Rm-Rp,sd=Math.sqrt(sp*sp+sR*sR),z=diff/sd;
    set('r-pred',fmt(Rp,5)+' ± '+fmt(sp,3));set('r-diff',fmt(diff,5)+' ± '+fmt(sd,3));set('r-z',fmt(z,3)+' σ');
    set('r-msg',Math.abs(z)<=2?'Consistent with the relation within 2σ for this single data point. This does not establish the relation.':'Differs from the relation by more than 2σ for this data point.');
  }
  if($('r-D')){['r-D','r-sD','r-c','r-sc','r-Rm','r-sR'].forEach(function(i){$(i).addEventListener('input',calcR);});calcR();}
})();
