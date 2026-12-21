// Cel animation for expanding gas and buoyant smoke.
// Work in the same centred 512-unit drawing space as the other effects.
function drawFluids(c,p,f,{clamp,random,noise,frames,sustain,element:el,paint}){
  const {sin,cos,PI,abs}=Math,tau=2*PI;
  const kind=p.shape,force=p.force/100,warp=p.warp/100,er=p.erosion/100;
  const stream=n=>random(p.seed*17881+p.type*641+n*10331);
  const seed=stream(0)()*tau,phase=f/frames,t=phase*tau;
  const wrap=x=>x-Math.floor(x);
  const ramp=(a,b,x=f)=>clamp((x-a)/(b-a));
  const smooth=(a,b,x=f)=>{const k=ramp(a,b,x);return k*k*(3-2*k)};
  const ease=x=>1-(1-clamp(x))**3;
  const grain=(x,y)=>clamp(noise(p.texture?'36R':'34R',x+seed*35,y)*(p.texture?1.28:1.64));
  const field=(x,y)=>warp*(noise('17_NG',x+seed*23+cos(t)*8,y+sin(t)*8)-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(s=>parseInt(s,16)/255);
  const top=Math.max(r,g,b),d=top-Math.min(r,g,b);
  const hue=!d?0:60*(top===r?(g-b)/d:top===g?2+(b-r)/d:4+(r-g)/d);
  const tint=(offset,l,s=1)=>'hsl('+(hue+offset)+' '+(Math.min(100,d*171)*s)+'% '+l+'%)';
  const white=paint?.ivory??'#fff',main=paint?.body??p.color,cool=hue>90&&hue<235?1:-1;
  const ink=paint?.ink??tint(cool*42,10,.46);
  function fill(color){c.closePath();c.fillStyle=color;c.fill()}
  function polygon(pts,color){
    c.beginPath();for(const v of pts)c.lineTo(...v);fill(color);
  }
  function disk(x,y,r,color){
    if(r<.05)return;
    c.beginPath();c.arc(x,y,r,0,tau);fill(color);
  }
  function glow(x,y,r,color,k){
    if(!p.glow||r<1||k<=0)return;
    const halo=c.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
    c.save();c.globalAlpha*=clamp(k*p.glow/100);c.globalCompositeOperation='lighter';
    disk(x,y,r,halo);c.restore();
  }
  function sweep(x,y,rx,ry,a,span,width,color){
    if(width<.1||rx<=0)return;
    const pts=[];
    for(let i=0;i<=48;i++){
      const v=a+span*i/48;
      pts.push([x+rx*cos(v),y+ry*sin(v)]);
    }
    for(let i=47;i>0;i--){
      const u=i/48,v=a+span*u,w=width*sin(u*PI);
      pts.push([x+(rx-w)*cos(v),y+(ry-w)*sin(v)]);
    }
    polygon(pts,color);
  }
  function explosion(){
    const hot=paint?.face??tint(-cool*18,57),gold=paint?.gold??tint(-cool*30,70),red=paint?.dark??tint(cool*10,44);
    const soot=paint?.soot??tint(cool*47,18,.21),coal=paint?.coal??tint(cool*34,28,.27);
    const age=f/(frames-1),rng=stream(51),ground=kind===0?124:0;
    const grid=celField(c),{bead,flame}=grid;
    const holes=[],fronts=[];
    // Store the heat separately. The glowing seams cool while the shell
    // is still rolling outward and new explosions can relight old smoke.
    function burst(x,y,scale,u,id){
      if(u<0||u>=1)return;
      const rand=stream(33+id),rot=seed+id*2.45;
      const swell=ease(u*2.73),cooling=1-smooth(.17,.64,u);
      const radius=(18+124*swell)*scale;
      const punch=sin(PI*clamp(u*2.53))**.75;
      const lift=scale*u*u*(kind===0?55:138);
      glow(x,y,radius*1.7,main,1.6*cooling);
      if(punch>.01){
        for(let i=0;i<12;i++){
          const a=rot+i*tau/12+.23*sin(i*17);
          const len=(i%3?156:235)*(.9+.1*sin(seed+i))*(.31+.69*punch);
          const w=(i%3?17:40)*punch;
          c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);
          for(const [k,col] of [[1,red],[.88,hot],[.58,white]]){
            c.beginPath();c.moveTo(0,-w*k*2);
            c.quadraticCurveTo(len*.48,-w*k*.57,len*k,-w*.1);
            c.lineTo(len*.64*k,w*.18);c.lineTo(len*.73*k,w*.39);
            c.quadraticCurveTo(len*.32,w*.35,0,w*k*2);
            fill(col);
          }
          c.restore();
        }
      }
      bead(x,y-lift,radius*.79*(1-smooth(.41,.84,u)));
      flame(x,y-lift,radius*.91,1,rot,cooling*1.32);
      // Different launch speeds and cooling times break up radial symmetry.
      for(let i=0;i<14;i++){
        const a=rot+i*2.4+.32*rand()+u*(.8+rand())+.65*field(i*38,51);
        const rough=grain(i*48,57+u*34);
        const v=ramp(.01+rand()*.12,1,u);
        const life=1-smooth(.35+rand()*.17,1-er*.27*rough,v);
        const r=radius*(.23+rand()*.33)*ease(v*5)*life;
        const d=radius*(.25+.74*rand()+.34*v);
        const X=x+cos(a)*d,Y=y+sin(a)*d-lift*(.45+1.33*rand());
        bead(X,Y,r,1.19,a+1.3);
        const spin=a+u*4;
        for(let j=0;j<4;j++){
          const b=spin+j*PI/2;
          const gap=r*.84+v*v*er*scale*45;
          bead(X+cos(b)*gap,Y+sin(b)*gap,r*(.43+.14*sin(i+j)),1.12,b);
        }
        const temp=1-smooth(.11+.17*rand(),.48+.15*rand(),u);
        flame(X-r*.41*cos(a),Y-r*.41*sin(a),r*1.06,1.44,a+1.29,temp*.87);
        const hole=er*rough*smooth(.5,.85,u);
        holes.push([X+r*.64*cos(spin),Y+r*.64*sin(spin),r*hole*1.24,1.58,spin+1.87]);
      }
      fronts.push([x,y-lift,radius,rot,u,cooling]);
    }
    // Ejecta follow parabolas and cool on the way out.
    for(let i=0;i<78;i++){
      const a=kind===0?-PI*rng():rng()*tau;
      const u=ramp(rng()*3,12+rng()*7);
      const v=(.76+.4*rng())*(kind===0?236:193);
      const x=cos(a)*v*ease(u*1.56),y=ground+sin(a)*v*ease(u*1.56)+u*u*(93+75*rng());
      const k=sin(u*PI)**.52*clamp(1-er*grain(i*14,78)*u);
      const h=(1+rng()**2*5)*k,L=(7+rng()**3*85)*(1-u)*k;
      c.save();c.translate(x,y);c.rotate(a+u*u*2);
      polygon([[-L,0],[0,-h],[h*2,0],[-h,h]],u<.45?main:red);
      disk(0,0,h*.7,u<.57?white:gold);
      if(i%4===0)glow(0,0,h*5,hot,1);
      c.restore();
    }
    if(kind===0){
      const height=215*ease(age*1.52),base=1-smooth(.42,.94,age);
      const width=195*ease(age*3.6);
      for(let i=0;i<9;i++){
        const u=i/8,y=ground-u*height;
        const x=sin(i*14+seed)*17*warp+14*sin(u*6+t)*age;
        const r=(33+15*u+13*cos(7*u+t))*base*ease((age+.01)*5);
        bead(x,y,r,1.33,1.3);
        bead(x+sin(i*13)*r,y,r*.66);
        flame(x,y,r*1.12,1.5,1.6,1-smooth(.14,.55,age));
      }
      for(const side of [-1,1]){
        for(let j=0;j<6;j++){
          const x=side*width*(j+.45)/6,y=ground-j*3-age*age*64;
          const r=base*(30+11*cos(j*3+side+age*6))*ease(age*6);
          bead(x,y,r,1.5,.22*side);
          bead(x+side*r*.45,y-r*.77,r*.56);
          flame(x,y,r*1.13,1.62,0,1-smooth(.04,.39,age));
        }
      }
      burst(0,ground-height,.43+.37*ease(age*3.2),age,1);
    }else if(kind===1){
      burst(0,11,1,age,0);
    }else{
      for(const [i,[x,y,s,delay]] of [[-83,9,.63,0],[54,-74,.67,2],[62,72,.57,4],[-58,104,.33,6]].entries()){
        burst(x,y,s,(f-delay)/(frames-1-delay),i+1);
      }
    }
    for(const hole of holes)bead(...hole,true);
    cloudLight(grid,[ink,soot,coal,paint?.ash??tint(cool*22,40,.22),red,main,hot,gold,white],true);
    // Paint the fast, tapered flames that shear off the blast front.
    for(const [x,y,r,a,u,k] of fronts){
      for(let i=0;i<(paint?3:6);i++){
        const q=a+i*2.4+u*4.7;
        const d=r*(.86+.35*cos(i*4+seed)+.47*u);
        const w=r*k*k*(.21+.13*sin(3*i+seed));
        const span=1.1+.64*cos(i*14);
        if(w<.5)continue;
        c.save();c.translate(x,y);c.rotate(q);c.translate(d*.69,0);c.scale(k*k,k);c.translate(-d*.69,0);
        c.beginPath();c.moveTo(d*.53,-.42*d);
        c.bezierCurveTo(d,-.29*d,d+w,.19*d,d*.57,d*.73);
        c.quadraticCurveTo(d*.86,d*.42,d*.73,d*.09);
        c.quadraticCurveTo(d*.71,d*.27,d*.58,d*.36);
        c.quadraticCurveTo(d*.78,d*.06,d*.53,-.42*d);
        fill(main);c.restore();
        sweep(x,y,d,d,q,span,w,main);
        sweep(x,y,d,d,q,span*.94,w*.58,gold);
        sweep(x,y,d,d,q+.06,span*.65,w*.18,white);
      }
      if(paint)fireFront(x,y,r,a,u);
      glow(x,y,r*1.3,hot,k*.8);
      if(el){c.save();c.translate(x,y);el.rim(r*.89,13,r*k*.82);c.restore()}
      if(u<.15){
        c.save();c.translate(x,y);c.rotate(a);
        const s=r*1.65;
        polygon([[-s,0],[-8,-7],[3,-s*.72],[7,-6],[s,0],[8,6],[-4,s*.72],[-7,8]],white);
        c.restore();
      }
    }
    if(kind===0){
      for(let i=0;i<2;i++){
        const u=ramp(i*2,10+i*4),w=229*ease(u),h=sin(PI*u)*16;
        const y=ground+9-i*103;
        sweep(0,y,w,31,0,PI,h,main);
        sweep(0,y,w,31,.18,2.62,h*.59,gold);
        sweep(0,y,w,31,.29,2.19,h*.31,white);
      }
    }
    // Foreground embers stay alight as the denser ash lifts away.
    for(let i=0;i<29;i++){
      const u=ramp(3+i%5,16+i%4);
      const a=seed+2.4*i;
      const x=cos(a)*(90+123*u),y=ground*.58-149*ease(u)+98*sin(a)+u*u*195;
      const size=(2+3*sin(i*23)**2)*sin(PI*u)**.64;
      if(size<.08)continue;
      c.save();c.translate(x,y);c.rotate(a*.5+u*4);
      polygon([[-size,0],[0,-size*2],[size,0],[0,size*1.7]],main);
      disk(0,0,size*.72,gold);c.restore();
      glow(x,y,size*5,hot,.8);
    }
  }
  // Use the slope of the merged surface for the shadow shapes. Lighting
  // is continuous across lobes and also follows holes as they open up.
  function cloudLight(grid,colors,heated=false){
    const {n,N,step,field:density,light:shade}=grid;
    const {sqrt,min,max}=Math;
    for(let y=1;y<n;y++){
      for(let x=1,k=y*N+1;x<n;x++,k++){
        const h=density[k];
        if(h<.42)continue;
        const m=min(4,x,y,n-x,n-y);
        const dx=density[k+m]-density[k-m],dy=density[k+m*N]-density[k-m*N];
        const g=sqrt(dx*dx+dy*dy+.005);
        const sun=(.43*dx+.86*dy)/g;
        const curl=.054*sin(x*step*.064+t+seed)+.036*cos(y*step*.076+2*t);
        const rim=max(0,1-abs(h-.58)*4.2);
        const light=.40+sun*.3+.09*(h-.72)+.35*rim+curl;
        shade[k]=heated?min((h-.42)*25,light+shade[k]*2.06):min((h-.42)*10,light);
      }
    }
    const heatCuts=paint?[.21,.5,.77,1.03,1.53,1.98,2.37,3.04]:[.24,.5,.78,1.15,1.61,1.96,2.29,2.68];
    grid.layers(colors,heated?heatCuts:[.24,.45,.61,.8]);
  }
  function smoke(){
    const tones=paint?[paint.shadow,paint.dark,main,paint.face,paint.light]:
      [tint(26,26,.53),tint(21,39,.59),tint(13,55,.77),main,tint(-9,96,.61)];
    const grid=kind===2?null:celField(c),bead=grid?.bead;
    const holes=[],tips=[],caps=[];
    const dust=kind===0;
    const lift=sustain?1:smooth(-.5,5);
    const last=sustain?1:1-smooth(11,19);
    // Each packet is born at zero radius and dissolves before the age
    // slots exchange places. Loop geometry only depends on material age.
    function age(i,n){
      return sustain?(i+phase)/n:clamp((f+.85-7*(n-i-1)/(n-1))/12.6);
    }
    const alive=u=>smooth(0,.18,u)*(1-smooth(.56,1,u));
    function bank(x,y,u,r,side,tilt,id){
      const rollPhase=seed+u*6+id,q=rollPhase+t;
      const rough=grain(102*u+id*59,45+19*sin(u*5));
      const size=r*alive(u)*(1-er*.72*rough*smooth(.49,.9,u));
      if(size<.25)return;
      bead(x,y,size,1.08,tilt);
      caps.push([x,y,size,tilt,q,u,side]);
      for(let j=0;j<6;j++){
        const a=j*tau/6+tilt+side*u*2.3+.24*sin(q+j);
        const roll=.5+.13*sin(q+4*j);
        const gap=.9*size+er*r*.87*smooth(.55,.97,u);
        const dx=cos(a)*gap,dy=sin(a)*gap;
        bead(x+dx,y+dy,roll*size,1.15,a+.8);
        const d=1.48+er*(.67*rough+.24*sin(3*q+j))*(1-u);
        if(j%2)bead(x+dx*d,y+dy*d,size*(.16+.1*sin(j+q)),1.26,a);
      }
      // The same rising pocket first indents the edge, then drifts
      // into the denser region, peeling a strand off the crown.
      const a=rollPhase*.41+side*.55;
      const gap=size*(1.61-.73*u);
      holes.push([x+gap*cos(a),y+gap*sin(a),size*er*1.11*smooth(.6,.93,u)*rough,1.67,a+1.28]);
      tips.push([id,x+size*.92*side,y-size*.72,tilt-1.48,size*1.56]);
    }
    function wisps(){
      const start=sustain?0:smooth(7,19),end=sustain?1:ease((f+.6)/11);
      const at=u=>[(38+46*warp)*sin(8*u-t+seed)*sin(u*PI)**.7+
        31*u*cos(14*u-t+seed)+field(66*u,42)*27,184-380*u];
      function ribbon(point,width,side){
        const line=[],points=Array.from({length:73},(_,i)=>point(i/72));
        for(let i=0;i<=72;i++){
          const v=i/72,[x,y]=points[i];
          const [X,Y]=points[Math.min(i+1,72)],[A,B]=points[Math.max(0,i-1)];
          const w=side*width(v)*sin(v*PI)**.74;
          const a=Math.atan2(Y-B,X-A);
          line.push([x,y,-sin(a)*w,cos(a)*w]);
        }
        function band(lo,hi,color){
          c.beginPath();
          for(const [x,y,a,b] of line)c.lineTo(x+a*lo,y+b*lo);
          for(let i=72;i>=0;i--){
            const [x,y,a,b]=line[i];c.lineTo(x+a*hi,y+b*hi);
          }
          fill(color);
        }
        band(-1,1,tones[1]);band(-.82,.56,tones[2]);band(-.78,-.19,tones[3]);
        band(-.76,-.64,tones[4]);
      }
      const width=u=>(24+14*sin(u*14+seed-2*t))*(1-er*.79*grain(112*u,51))*last;
      ribbon(v=>at(start+(end-start)*v),width,1);
      if(paint)fray(v=>at(start+(end-start)*v),lift*last);
      for(let i=0;i<6;i++){
        const side=i%2?1:-1;
        const v=sustain?wrap(phase+i*.382):ramp(i*1.4-1,13+i);
        const k=sin(v*PI)**.8*lift*last;
        const origin=start+(end-start)*v;
        const curl=q=>{
          const [x,y]=at(origin+(1-origin)*q*.71);
          const a=PI*q*(1.45+.39*cos(t+i));
          const d=(31+22*sin(t+i*11))*k;
          return [x+side*(d*sin(a)+22*q),y-93*q*k+34*q*q*sin(a)];
        };
        ribbon(curl,z=>(i%3?10:18)*k*(1.24-z),side);
        if(el)el.emit(12+i,...curl(.55),-1.5,61*k);
      }
    }
    if(dust){
      for(const s of [-1,1]){
        for(let i=0;i<5;i++){
          const u=age(i,5),x=197*(1-(1-u)**1.48);
          const y=65-133*u*u+23*sin(8*u+t+s+seed)*warp;
          bank(s*x,y,u,22+48*u,s,s*(u-.56),2+s);
          bead(s*(x*.89),68-8*cos(t+u*8),32*alive(u),1.65,-.08*s);
        }
        for(let i=0;i<5;i++){
          const u=age(i,5);
          const x=166*u,y=62-12*sin(u*9+t)-26*u;
          holes.push([s*x,y,6*alive(u)*er*smooth(.33,.91,u),3.6,-.23*s]);
        }
      }
    }else if(kind===1){
      for(let i=0;i<5;i++){
        const u=age(i,5),y=172-367*u;
        const x=u*(23+49*warp)*sin(seed+u*6-t)+26*sin(10*u+seed-t)*sin(PI*u)+field(85*u,39)*22;
        const side=sin(u*6+seed+t);
        bank(x,y,u,24+98*u,side,.5*side,4);
        const angle=10*u+t;
        bead(x+54*u*cos(angle),y+41*sin(angle)*u,53*alive(u)*u,1.44,angle);
      }
    }else wisps();
    for(const h of holes)bead(...h,true);
    if(grid)cloudLight(grid,tones);
    for(const [x,y,size,tilt,q,u,side] of caps.reverse()){
      c.save();c.translate(x,y);c.rotate(tilt*.81+.22*sin(q));c.scale(size,size);
      const k=.21*sin(q),h=.18*cos(q+.3*seed);
      c.beginPath();c.moveTo(-.92,.34);
      c.bezierCurveTo(-1.19,-.1,-.74,-.63,-.42,-.43);
      c.bezierCurveTo(-.37,-1.01,.46+k,-.99,.48,-.59);
      c.bezierCurveTo(.94,-.7,1.07,.17,.6,.28);
      c.quadraticCurveTo(.89,-.08,.49,-.09);
      c.bezierCurveTo(.6,.44,.11,.63,-.17,.37);
      c.quadraticCurveTo(.06,.49,.16,.19);
      c.quadraticCurveTo(-.25,-.32,-.55,.04);
      c.quadraticCurveTo(-.89,.05,-.92,.34);fill(tones[2]);
      c.beginPath();c.moveTo(-.87,.06);
      c.quadraticCurveTo(-.83,-.55,-.34,-.34);
      c.bezierCurveTo(-.31,-.91,.28+k,-.95,.48,-.54);
      c.quadraticCurveTo(.89,-.59,.81,-.11);
      c.quadraticCurveTo(.65,-.43,.27,-.22+h);
      c.quadraticCurveTo(.18,-.05+h,-.08,-.1);
      c.quadraticCurveTo(-.31,-.21,-.4,-.08);
      c.quadraticCurveTo(-.71,-.19,-.87,.06);fill(tones[3]);
      sweep(.03,-.44,.42,.34,3.38,1.94,.087,tones[4]);
      c.restore();
      if(paint)rollOver(x,y,size,q,u,side);
    }
    if(el)for(const args of tips)el.emit(...args);
    if(dust){
      const span=sustain?211:218*ease((f+1)/8);
      for(let j=0;j<3;j++){
        const q=.22*sin(t)+j*.91+.14;
        sweep(0,70,span,31,q,.78,8*lift*last,tones[2]);
        sweep(0,70,span,31,q+.18,.56,3*lift*last,tones[4]);
      }
    }
    for(let j=0;j<32;j++){
      const u=sustain?wrap(phase+j*.618):ramp(j%6,13+j%7);
      const a=seed+j*2.39+.87*u;
      const x=dust?(j%2?1:-1)*(41+170*u):sin(a)*(47+102*u);
      const y=dust?65-153*u*u+42*cos(a):184-386*u+28*cos(a);
      const r=sin(PI*u)**.8*(1.5+8*sin(j*36)**4)*(.6+er);
      sweep(x,y,r*1.32,r,a,3.96,r*.86,j%3?tones[2]:main);
    }
  }
  // A broad shadow under a rolling crown. The top and the fold exchange
  // volume as the packet travels, instead of rotating a finished sprite.
  function billow(x,y,rx,ry,angle,q,colors){
    if(abs(rx)<.6||ry<.6)return;
    const [shade,body,lit,rim]=colors;
    const a=.17*sin(q),b=.13*cos(q*2),h=.22*cos(q);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);
    c.beginPath();c.moveTo(-.83,.5);
    c.bezierCurveTo(-1.23,.27,-1.04,-.34,-.76,-.37);
    c.bezierCurveTo(-.79,-.8,-.36+a,-1.1,-.11+a,-.91);
    c.bezierCurveTo(.23+a,-1.24,.78,-.86,.7,-.53+b);
    c.bezierCurveTo(1.15,-.52+b,1.16,.29,.87,.37);
    c.bezierCurveTo(.92,.83,.35,1.02,.12,.81);
    c.bezierCurveTo(-.16,1.14,-.83,.95,-.83,.5);
    fill(shade);c.clip();
    c.beginPath();c.moveTo(-1.2,-1.3);c.lineTo(1.2,-1.3);c.lineTo(1.2,.1);
    c.bezierCurveTo(.79,.6,.43,.46,.36,.27);
    c.bezierCurveTo(.54,.8,-.39,.85,-.45,.27+h);
    c.quadraticCurveTo(-.29,.6+h,-.08,.32+h);
    c.bezierCurveTo(-.46,-.03+h,-.75,.39,-.58,.63);
    c.quadraticCurveTo(-1.21,.63,-1.2,.14);fill(body);
    c.beginPath();c.moveTo(-.99,.12);
    c.bezierCurveTo(-1.09,-.32,-.71,-.5,-.53,-.34);
    c.quadraticCurveTo(-.72,-.5,-.82,-.36);
    c.lineTo(-.68,-1.22);c.lineTo(1.05,-1.22);c.lineTo(1.05,.14);
    c.bezierCurveTo(.76,-.22+b,.53,-.05+b,.58,.16+b);
    c.bezierCurveTo(.3,-.14+b,.83,-.4+b,.59,-.61+b);
    c.bezierCurveTo(.69,-.22+b,.24+a,.13+h,-.05+a,-.19+h);
    c.quadraticCurveTo(.19+a,-.07+h,.25+a,-.36+h);
    c.bezierCurveTo(.1+a,-.16+h,-.36,-.47,-.42,.08);
    c.quadraticCurveTo(-.74,-.16,-.99,.12);fill(lit);
    c.beginPath();c.moveTo(-.83,-.28);
    c.bezierCurveTo(-.53,-.85,-.25+a,-.56,-.05+a,-.83);
    c.quadraticCurveTo(.2+a,-1,.58,-.72);
    c.lineTo(.52,-1.3);c.lineTo(-.92,-1.28);fill(rim);
    c.restore();
  }

  // Sample a tapered ribbon on a moving centre line. Keep the brighter
  // edge on the same side through turns and changes of width.
  function curlLine(at,width,colors){
    const left=[],right=[],middle=[];
    for(let j=0;j<=48;j++){
      const v=j/48,[x,y]=at(v),[X,Y]=at(v+.001);
      const a=Math.atan2(Y-y,X-x),w=width(v)*sin(PI*v)**.7;
      const dx=w*sin(a),dy=-w*cos(a);
      left.push([x+dx,y+dy]);right.push([x-dx,y-dy]);middle.push([x+.21*dx,y+.21*dy]);
    }
    polygon(left.concat(right.reverse()),colors[0]);
    polygon(left.concat(middle.reverse()),colors[1]);
  }
  // A crest tumbles over the darker underside of its own packet. A small
  // lobe peels off and continues rising as the parent loses density.
  function rollOver(x,y,r,q,u,side){
    const roll=sin(q),lift=smooth(.29,.92,u),turn=side*.77+.23*cos(q);
    const spread=r*(.64+.23*roll);
    const ox=x+turn*spread,oy=y-r*(.47+.18*cos(q));
    const size=r*(.36+.13*cos(q+.82));
    c.save();c.globalAlpha*=.84;
    billow(ox,oy,size*1.17,size,.24*turn,q+1.2,[paint.dark,main,paint.face,paint.light]);
    curlLine(v=>{
      const a=-1.08+v*4.63+.46*roll,d=size*(1.18-.92*v);
      return [ox+turn*d*cos(a),oy+d*sin(a)];
    },v=>size*.24*(1-v*.58),[main,paint.face]);
    c.globalAlpha*=lift*er;
    const w=size*(.86+.44*roll);
    billow(ox+turn*r*lift,oy-r*lift,w,w*.78,-.45*turn,q,[paint.dark,main,paint.face,paint.light]);
    c.restore();
  }

  // Individual filaments leave the rising stream, hook back into it and
  // disappear before the age wraps. All offsets follow the same bend.
  function fray(at,strength){
    const rand=stream(83);
    for(let i=0;i<6;i++){
      const u=sustain?wrap(phase+rand()):ramp(i*.63,13+i*.65);
      const side=i%2?1:-1,q=seed+u*5+i*2.41;
      const k=strength*sin(PI*u);
      const spread=(15+rand()*36)*k;
      const [x,y]=at(.14+.74*u);
      const curl=v=>{
        const a=v*(3.2+.89*sin(q))+.41*cos(q),r=spread*(1-.87*v);
        return [x+side*(spread-r*cos(a)),y-r*sin(a)-spread*v*2.26];
      };
      const width=(4+rand()*9)*k*(.32+.68*er);
      c.save();c.globalAlpha*=k*.78;
      curlLine(curl,v=>width*(1-v*.75),[main,paint.light]);
      c.restore();
    }
  }

  // The grit moves ahead of the curling dust and falls back to the floor.
  function grit(){
    const rand=stream(84);
    for(let i=0;i<38;i++){
      const u=sustain?wrap(phase+rand()):ramp(rand()*6,11+rand()*8);
      const side=i%2?1:-1,h=28+rand()*101;
      const x=side*(9+(123+rand()*93)*(1-(1-u)**2)),y=67-4*u*(1-u)*h;
      const w=(1.4+rand()*5)*sin(PI*u)*er;
      if(w<.1)continue;
      c.save();c.translate(x,y);c.rotate(side*(u*3.8-1.25));
      polygon([[-2*w,0],[w*.52,-w],[w,.15*w],[0,w]],paint.dark);
      polygon([[-2*w,0],[w*.52,-w],[w,.15*w]],paint.light);
      c.restore();
    }
  }

  // Apply opacity once to the finished plume. Overlapping paint layers
  // then thin out together without exposing their construction edges.
  function disperse(){
    const dust=kind===0;
    const density=dust?c.createLinearGradient(0,94,0,-115):c.createLinearGradient(0,185,0,-216);
    density.addColorStop(0,'#fff8');density.addColorStop(.24,'#ffff');
    density.addColorStop(.53,'#fffd');density.addColorStop(.81,'#fff7');density.addColorStop(1,'#fff0');
    c.save();c.globalCompositeOperation='destination-in';
    c.globalAlpha=(kind===2?.83:.97)*(sustain?1:1-.82*smooth(10,19));
    c.fillStyle=density;c.fillRect(-512,-512,1024,1024);
    c.restore();
  }

  function paintedSmoke(){
    const tones=paint?[paint.shadow,paint.dark,main,paint.light]:
      [tint(25,29,.56),tint(16,48,.74),main,tint(-9,95,.66)];
    const dust=kind===0,thin=kind===2;
    const tail=sustain?0:smooth(6,19),head=sustain?1:ease((f+.68)/10);
    const size=sustain?1:smooth(-1,4)*(1-smooth(12,19));
    const trail=u=>[(sin(8*u+seed-t)*(thin?52:27)+u*warp*40*cos(13*u-t))*sin(PI*u)+
      field(98*u,27)*34,181-373*u];
    if(!dust){
      const at=v=>trail(tail+(head-tail)*(thin?v:.05+.69*v));
      if(thin){
        for(const s of [-1,1]){
          const strand=v=>{
            const [x,y]=at(v);
            const d=sin(PI*v)*(32+28*cos(12*v-2*t+s));
            return [x+d*s,y+sin(v*PI)*23*cos(v*6-t+s)];
          };
          curlLine(strand,v=>size*(5+3*cos(19*v-2*t+s)),[tones[1],tones[2]]);
        }
      }
      const width=v=>size*(thin?17:34)*(1+.4*sin(12*v+seed-t))*(1-er*.56*grain(92*v,28));
      curlLine(at,width,paint&&thin?[main,paint.face]:[tones[1],tones[2]]);
      if(paint&&thin)fray(at,size);
    }
    // In a loop, age slots change places at the seam. All appearance
    // parameters must depend on material age, never the slot index.
    for(const side of dust?[-1,1]:[1]){
      const n=thin?3:5;
      for(let i=n-1;i>=0;i--){
        const u=sustain?(i+phase)/n:clamp((f+1-6*(1-i/(n-1)))/13);
        const q=seed+7*u+t+side,roll=sin(PI*u);
        const life=smooth(0,.21,u)*(1-smooth(.57,1,u));
        const rough=grain(133*u+side*48,65+14*cos(q));
        const k=life*(1-er*rough*.68*smooth(.37,.92,u));
        if(k<.001)continue;
        const [x,y]=dust?[side*194*(1-(1-u)**1.6),65-u*u*106+warp*19*sin(q)] : trail(u);
        const dir=dust?side:sin(8*u+seed-t);
        const radius=(dust?25+54*u:thin?36+39*u:28+106*u)*k;
        const flip=dust?side:1;
        const angle=dir*(dust?.49-u*.9:.36)+.22*sin(q);
        if(!thin){
          if(dust)billow(x*.83,68-10*u,side*radius*1.53,radius*.66,.04*side,q+1,tones);
          billow(x,y,flip*radius*(dust?1.25:1.07),radius,angle,q,tones);
          const a=q+1.3*sin(q),r=radius*(.48+.16*cos(q));
          billow(x+cos(a)*radius*.84,y+sin(a)*radius*.87,-flip*r,r,.33*dir,q+2,tones);
          if(paint)rollOver(x,y,radius,q,u,dir);
        }
        // The free edge draws a hook and thins out as it peels away.
        const hook=v=>{
          const a=(thin?5.1:3.9)*v+.57*cos(q);
          const d=radius*(1-.73*v);
          const spread=radius-d*cos(a);
          if(thin)return [x+spread*cos(q)-d*sin(a)*sin(q),y+spread*sin(q)+d*sin(a)*cos(q)-v*radius*.96];
          return [x+dir*spread,y-d*sin(a)-v*radius*.58];
        };
        if(thin)curlLine(hook,v=>radius*(paint?.16:.33)*(1-v*.84),[tones[2],tones[3]]);
        else if(u>.32)curlLine(hook,v=>radius*.13*smooth(.32,.8,u)*(1-v*.71),[tones[2],tones[3]]);
        if(el)el.emit(30+side,x+radius*dir*.61,y-radius*.6,angle-1.5,radius*1.32);
        if(!thin){
          const r=radius*.34*er*roll;
          billow(x+1.35*radius*cos(q),y-radius*1.38,r,r*.84,q,q,tones);
        }
      }
    }
    if(dust){
      const span=sustain?209:213*ease((f+.5)/8);
      for(const s of [-1,1]){
        const edge=v=>[s*span*v,66+32*sin(PI*v)-32*v*v];
        curlLine(edge,v=>size*(5+4*cos(v*5-t)),[tones[0],tones[2]]);
      }
    }
  }
  // A bright core opens into counter-rotating pockets. The side nearest
  // the centre stays lit while the outside rolls into soot and separates.
  function fireFront(x,y,r,q,u){
    const {dark,shadow,face,gold,light,soot,coal,ash}=paint;
    const hot=1-smooth(.19,.54,u);
    const roll=smooth(.08,.78,u);
    const cool=smooth(.18,.56,u)*(1-smooth(.46,.94,u));
    c.save();c.translate(x,y);
    if(hot>0){
      const R=r*hot;
      billow(0,0,R*1.05,R*.88,q+.45,t+q,[shadow,dark,main,face]);
      billow(-R*.08,-R*.12,R*.78,R*.68,-.16,q-t,[dark,main,gold,light]);
    }
    for(let i=0;i<6;i++){
      const side=i%2?1:-1,b=q+i*tau/6;
      const a=b+side*(.14*sin(b*4)+.41*roll);
      const d=r*(.53+.16*sin(7*b)+.32*roll);
      const size=r*(.45+.14*sin(b*5+q))*(1-.32*er*grain(i*16,u*63));
      const k=1-smooth(.18+.09*cos(b),.54+.085*sin(b),u);
      const turn=a+PI/2+side*roll*1.35;
      const X=d*cos(a),Y=d*sin(a)-roll*size*.54;
      if(k>.01){
        const w=size*k;
        billow(X,Y,w*1.23,w,turn,b+u*7,[shadow,dark,main,gold]);
        const tongue=v=>{
          const phi=a+side*(.74+(2.66+1.16*cos(4*b))*v+roll);
          const radius=w*(1.21-.82*v+.12*sin(v*8+b));
          return [X+cos(phi)*radius,Y+sin(phi)*radius];
        };
        curlLine(tongue,v=>w*(.31-.24*v),[face,gold]);
        curlLine(tongue,v=>w*(.11-.1*v),[gold,light]);
      }
      const smoke=size*cool*(.91+.24*sin(b*7));
      if(smoke>.6){
        const spin=turn+side*roll;
        const sx=X+cos(spin)*smoke*.8,sy=Y+sin(spin)*smoke*.8;
        billow(sx,sy,smoke*1.16,smoke,spin,b+u*6,[ink,soot,coal,ash]);
        const ember=1-smooth(.35,.78,u);
        sweep(sx,sy,smoke,smoke*.93,a+PI*.64,1.92,smoke*.26*ember,dark);
        sweep(sx,sy,smoke,smoke*.93,a+PI*.73,1.23,smoke*.11*ember,main);
        if(ember>0){
          const seam=v=>{
            const theta=a+side*(v*2.48+.51),d=smoke*(.94-.61*v+.11*sin(v*8+q));
            return [sx+d*cos(theta),sy+d*sin(theta)];
          };
          curlLine(seam,v=>smoke*.13*ember*(1-.65*v),[dark,face]);
        }
      }
    }
    const core=r*(1-smooth(.08,.41,u));
    if(core>1){
      billow(0,0,core*.74,core*.67,q-u*3,t,[main,face,gold,light]);
      billow(0,-core*.04,core*.54,core*.47,-q+u*3,t+q,[gold,light,white,white]);
      glow(0,0,core*1.5,gold,1.1);
    }
    // The fast outer fragments stop igniting as the fireball cools.
    // Keep the long streaks on the first few frames, then leave hot cinders.
    for(let i=0;i<17;i++){
      const a=q+i*2.4,age=ramp(.06+.08*cos(i*5)**2,.72+.18*sin(i*3),u);
      const k=sin(PI*age)**.78;
      const length=r*(.13+.37*sin(i*17)**2)*(1-age)*k;
      const w=r*.027*k;
      if(w<.34)continue;
      const d=r*(1.03+(.64+.36*cos(i*7))*ease(age));
      c.save();c.translate(d*cos(a),d*sin(a)+r*.78*age*age);c.rotate(a+age*age*cos(a));
      polygon([[-length,0],[-w,-w],[w*1.5,0],[0,w]],main);
      polygon([[-length*.68,0],[0,-w*.47],[w,0],[0,w*.58]],gold);
      c.restore();
    }
    c.restore();
  }
  function paintedExplosion(){
    const red=paint?.dark??tint(cool*16,45),gold=paint?.gold??tint(-cool*24,63),pale=paint?.light??tint(-cool*32,87);
    const fire=[paint?.shadow??tint(cool*24,36),red,main,gold];
    const ash=paint?[ink,paint.soot,paint.coal,paint.ash]:[ink,tint(cool*49,19,.23),tint(cool*38,33,.29),tint(cool*30,51,.33)];
    const base=kind===0?132:0;
    function burst(x,y,scale,delay,id){
      const u=(f-delay)/(frames-1-delay);
      if(u<0||u>=1)return;
      const q=seed+id*3.6,rand=stream(90+id);
      const expand=ease(u*2.93),heat=1-smooth(.21,.59,u);
      const kick=sin(PI*ramp(0,.39,u))**.74,drift=u*u*(kind===0?64:129);
      const r=15+119*expand;
      c.save();c.translate(x,y);c.scale(scale,scale);
      glow(0,0,r*1.92,main,heat*1.34);
      // The initial rays move faster than the gas. Their roots are
      // swallowed as the main volume catches up with the tips.
      for(let i=0;i<10;i++){
        const a=q+i*tau/10+.22*rand();
        const len=(i%3?203:266)*(.82+.21*rand())*(.31+.69*kick);
        const w=kick*(i%3?28:66);
        c.save();c.rotate(a);
        for(const [k,col] of [[1,red],[.94,gold],[.79,white]]){
          c.save();c.scale(k,k);c.beginPath();c.moveTo(0,-w);
          c.quadraticCurveTo(len*.4,-w*.21,len,-w*.23);
          c.lineTo(len*.63,w*.075);c.lineTo(len*.74,w*.19);
          c.quadraticCurveTo(len*.37,w*.12,0,w);fill(col);c.restore();
        }
        c.restore();
      }
      // Rolling outer pockets cool at slightly different times. Thin
      // arcs of fire continue travelling under the soot.
      for(let i=0;i<7;i++){
        const a=q+i*tau/7+.24*rand()+.73*u+field(i*21,u*77)*.7;
        const size=grain(43*i,96*u);
        const speed=.54+.37*rand();
        const life=(1-smooth(.43+.14*rand(),.99,u))*(1-er*.66*size*smooth(.4,.9,u));
        const h=(.35+.33*rand())*r*life;
        const d=r*(speed+.28*u);
        const X=d*cos(a),Y=d*sin(a)-drift*(.69+.5*rand());
        const spin=a+q+u*5;
        const temp=1-smooth(.14+.16*rand(),.48+.1*rand(),u);
        billow(X,Y,h*1.23,h,a+PI/2,spin,ash);
        billow(X-h*.11*cos(a),Y-h*.11*sin(a),h*1.18*temp,h*temp,a+PI/2,spin,fire);
        const radius=h*(.21+.29*er)*smooth(.24,.65,u);
        billow(X+cos(spin)*(h+er*u*38),Y+sin(spin)*(h+er*u*38),radius,radius,spin,spin,ash);
      }
      const centre=r*(1-smooth(.41,.81,u));
      billow(0,-drift,centre,centre*.89,q*.17,t,ash);
      const R=r*heat;
      if(paint)fireFront(0,-drift,r,q,u);
      else if(R>1){
        c.save();c.translate(0,-drift);c.rotate(q+.92*u);
        billow(0,0,R*1.04,R,.17,q+t,[red,main,gold,pale]);
        c.rotate(-u*.65);
        const core=1-smooth(.08,.46,u)*.54;
        // A curled white centre tears open into a pair of hooked tongues.
        c.save();c.scale(R*core,R*core);
        c.beginPath();c.moveTo(-.98,.03);
        c.bezierCurveTo(-.92,-.96,.43,-1.05,.51,-.48);
        c.quadraticCurveTo(.19,-.73,-.18,-.32);
        c.bezierCurveTo(.63,-.76,1.19,.33,.46,.73);
        c.quadraticCurveTo(.63,.47,.52,.28);
        c.bezierCurveTo(.36,.91,-.68,.92,-.76,.25);
        c.quadraticCurveTo(-.52,.48,-.34,.26);
        c.quadraticCurveTo(-.78,.39,-.64,-.19);
        c.quadraticCurveTo(-.81,-.17,-.98,.03);fill(white);
        c.restore();
        const arcs=kind===1?2:1;
        for(let i=0;i<arcs;i++){
          const start=(i?3.02:.14)+q*.18;
          const sweep=(i?2.26:3.57)+u*(i+1.3);
          const spiral=v=>{
            const a=start+v*sweep;
            const d=r*(.15+.26*i+(.97-.12*i)*v+.13*sin(5*v+i+q));
            return [d*cos(a),d*sin(a)];
          };
          const w=R*(.33-.094*i)*(1+.21*cos(q+i*5+t));
          curlLine(spiral,v=>w*(1-.31*v),[red,gold]);
          curlLine(spiral,v=>w*(.58-.43*v),[gold,white]);
        }
        // Bright fissures ride the moving outer skin, leaving the
        // middle to darken while the last hot pockets curl inwards.
        for(let i=0;i<3;i++){
          const a=i*2.1+.63*sin(q+7*i)+u*1.68;
          const d=r*(1.04+.17*cos(q+i*5));
          sweep(0,0,d,d,a,1.42,R*.11,gold);
          sweep(0,0,d,d,a+.16,.93,R*.049,white);
        }
        c.restore();
        glow(0,-drift,R*1.56,gold,.28);
      }
      if(el)el.rim(r*.93,9,r*(1-smooth(.39,.81,u))*.74,q);
      if(u<.27){
        const h=(1-smooth(.06,.27,u))*(.42+.58*expand);
        c.save();c.rotate(q*.6);c.scale(h,h);
        polygon([[-230,0],[-28,-27],[4,-177],[22,-22],[223,0],[30,21],[-6,189],[-23,35]],white);
        c.restore();
      }
      c.restore();
    }
    if(kind===0){
      const rise=ease(f/10),h=217*rise;
      const k=ease(f/4)*(1-smooth(8,16)),width=162*ease(f/6);
      for(const s of [-1,1]){
        for(let i=0;i<4;i++){
          const v=i/3,x=s*v*width,y=base-13*v-46*smooth(6,17)*v;
          const r=k*(34+15*cos(4*v+seed+t+s));
          billow(x,y,r*1.58*s,r,.32*s,t+v,ash);
        }
      }
      const stem=v=>[16*warp*sin(8*v+seed+t),base-h*v];
      for(let i=0;i<6;i++){
        const v=i/6,[x,y]=stem(v);
        const size=k*(35+10*sin(i*4+seed+t)+30*v);
        billow(x+sin(i*3+seed)*17,y,size*1.18,size,.19*sin(i+t),t+i,ash);
      }
      curlLine(stem,v=>k*(1-smooth(5,12))*(39+24*cos(v*6)),[red,main]);
      curlLine(stem,v=>k*(1-smooth(3,10))*(22+15*cos(v*6)),[gold,pale]);
      burst(0,base-h,.45+.32*rise,0,1);
      for(let j=0;j<2;j++){
        const u=ramp(1+j*2,11+j*2),w=218*ease(u),y=base+8-108*j;
        const thick=16*sin(PI*u);
        sweep(0,y,w,31,0,PI,thick,main);
        sweep(0,y,w,31,.21,2.71,thick*.54,pale);
      }
    }else if(kind===1)burst(0,13,1,0,0);
    else{
      burst(-85,0,.63,0,1);
      burst(52,-73,.64,2,2);
      burst(65,75,.58,4,3);
      burst(-55,94,.41,6,4);
    }
    const rand=stream(31);
    for(let i=0;i<46;i++){
      const a=kind===0?-PI*rand():tau*rand();
      const u=ramp(1+5*rand(),14+5*rand());
      const d=(133+108*rand())*ease(1.84*u);
      const x=cos(a)*d,y=base+sin(a)*d+u*u*139-47*u;
      const k=sin(PI*u)**.67*(1-er*grain(i*23,63)*.64);
      const w=(2+6*rand()**2)*k,L=(7+67*rand()**3)*(1-u)*k;
      if(w<.42)continue;
      c.save();c.translate(x,y);c.rotate(a+u*u*2);
      polygon([[-L,0],[0,-w],[w*1.8,0],[0,w]],main);
      disk(0,0,w*.67,gold);glow(0,0,w*5,main,.7);
      c.restore();
    }
  }
  c.rotate(p.angle*PI/180);
  const scale=.77+.26*force;
  c.scale(scale,scale);
  if(p.ink&&p.type===7)paintedSmoke();
  else if(p.ink)paintedExplosion();
  else if(p.type===6)explosion();
  else smoke();
  if(paint&&p.type===7){
    if(kind===0)grit();
    disperse();
  }
}
