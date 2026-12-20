// Cel animation for expanding gas and buoyant smoke.
// Work in the same centred 512-unit drawing space as the other effects.
function drawFluids(c,p,f,{clamp,random,noise,frames,sustain,element:el}){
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
  const white='#fff',main=p.color,cool=hue>90&&hue<235?1:-1;
  const ink=tint(cool*42,10,.46);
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
    const paint=c.createRadialGradient(x,y,0,x,y,r);
    paint.addColorStop(0,color);paint.addColorStop(1,'transparent');
    c.save();c.globalAlpha*=clamp(k*p.glow/100);c.globalCompositeOperation='lighter';
    disk(x,y,r,paint);c.restore();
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
    const hot=tint(-cool*18,57),gold=tint(-cool*30,70),red=tint(cool*10,44);
    const soot=tint(cool*47,18,.21),coal=tint(cool*34,28,.27);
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
    cloudLight(grid,[ink,soot,coal,tint(cool*22,40,.22),red,main,hot,gold,white],true);
    // Paint the fast, tapered flames that shear off the blast front.
    for(const [x,y,r,a,u,k] of fronts){
      for(let i=0;i<6;i++){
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
    grid.layers(colors,heated?[.24,.5,.78,1.15,1.61,1.96,2.29,2.68]:[.24,.45,.61,.8]);
  }
  function smoke(){
    const tones=[tint(26,26,.53),tint(21,39,.59),tint(13,55,.77),main,tint(-9,96,.61)];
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
      caps.push([x,y,size,tilt,q]);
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
    for(const [x,y,size,tilt,q] of caps.reverse()){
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
  c.rotate(p.angle*PI/180);
  const scale=.77+.26*force;
  c.scale(scale,scale);
  if(p.type===6)explosion();
  else smoke();
}
