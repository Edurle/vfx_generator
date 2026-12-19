// Cel animation for expanding gas and buoyant smoke.
// Work in the same centred 512-unit drawing space as the other effects.
function drawFluids(c,p,f,{clamp,random,noise,polar,frames,sustain,element:el}){
  const {sin,cos,PI,abs,pow}=Math,tau=2*PI;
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
  const ink=tint(cool*30,13,.63),dark=tint(cool*28,28,.85),edge=tint(cool*17,44);
  const light=tint(-cool*14,70),pale=tint(-cool*19,91);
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
  // A rolling bank is made of overlapping curls. The cap, self-shadow
  // and reflected light stay on the same lobe as it swells and shears.
  function puff(x,y,r,aspect,angle,q,colors){
    if(r<.8)return;
    const [line,base,mid,lit,rim]=colors;
    const k=.15*sin(q)*(.55+warp),h=.12*cos(q+1);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r*aspect);
    function body(){
      c.beginPath();c.moveTo(-.81,.38);
      c.bezierCurveTo(-1.21,.16,-1.12,-.45,-.71,-.53);
      c.bezierCurveTo(-.68,-.9,-.29,-1.09,.02+k,-.92);
      c.bezierCurveTo(.31,-1.03,.69,-.85,.72,-.52+h);
      c.bezierCurveTo(1.16,-.39,1.14,.17,.82,.34);
      c.bezierCurveTo(.91,.69,.38,.95,.14,.76);
      c.bezierCurveTo(-.18,1.07,-.81,.87,-.81,.38);
    }
    body();fill(line);c.scale(.959,.951);
    body();fill(base);
    c.beginPath();c.moveTo(-.92,.16);
    c.bezierCurveTo(-1.14,-.17,-.9,-.55,-.55,-.48);
    c.quadraticCurveTo(-.63,-.53,-.68,-.49);
    c.bezierCurveTo(-.6,-.98,-.08,-1.06,.13+k,-.81);
    c.bezierCurveTo(.52,-1.01,.75,-.59,.67,-.37+h);
    c.bezierCurveTo(1.04,-.45,1.13,.18,.74,.35);
    c.bezierCurveTo(.74,.12,.45,.01,.32,.16);
    c.bezierCurveTo(.36,.43,-.02,.6,-.22,.42);
    c.quadraticCurveTo(.05,.41,.02,.22);
    c.bezierCurveTo(-.09,-.13,-.59,-.1,-.68,.31);
    c.quadraticCurveTo(-.75,.08,-.63,-.05);
    c.quadraticCurveTo(-.82,-.06,-.92,.16);
    fill(mid);
    c.beginPath();c.moveTo(-.85,-.19);
    c.quadraticCurveTo(-.79,-.52,-.47,-.42);
    c.bezierCurveTo(-.64,-.91,.01+k,-1.04,.23+k,-.62);
    c.bezierCurveTo(.5,-.79,.68,-.56,.57,-.35);
    c.quadraticCurveTo(.44,-.58,.19,-.4);
    c.bezierCurveTo(.11,-.12,-.25,-.19,-.31,-.08);
    c.quadraticCurveTo(-.35,-.38,-.6,-.21);
    c.quadraticCurveTo(-.68,-.36,-.85,-.19);
    fill(lit);
    c.beginPath();c.moveTo(-.46,-.55);
    c.quadraticCurveTo(-.24,-1,.12+k,-.66);
    c.quadraticCurveTo(-.17,-.78,-.46,-.55);fill(rim);
    sweep(.38,.31,.34,.31,.1,1.77,.046,mid);
    c.restore();
  }
  function explosion(){
    const hot=tint(-cool*18,57),gold=tint(-cool*30,70),red=tint(cool*10,44);
    const soot=tint(cool*34,17,.34),coal=tint(cool*21,27,.4);
    function heat(v){
      if(v<.25)return [dark,red,main,gold,white];
      if(v<.42)return [ink,dark,red,hot,pale];
      if(v<.56)return [ink,soot,dark,main,gold];
      if(v<.71)return [ink,soot,coal,red,main];
      return [ink,soot,coal,tint(cool*6,38,.28),red];
    }
    // Each detonation has its own clock. Stagger ignition, then let the
    // dense, cooling shell keep expanding after the hot centre collapses.
    function burst(x,y,scale,age,id){
      if(age<0||age>=1)return;
      c.save();c.translate(x,y);c.scale(scale,scale);
      const rng=stream(33+id),rot=seed+id*2.45;
      const swell=ease(age*2.6),recede=1-smooth(.22,.65,age);
      const radius=19+118*swell,flash=1-smooth(.12,.42,age);
      const punch=age<.32?sin(PI*clamp(age*3.23))**.6:0;
      glow(0,0,radius*1.85,main,1.6*recede);
      if(punch){
        for(let i=0;i<12;i++){
          const a=rot+i*tau/12+.16*sin(i*17);
          const len=(i%3?145:236)*(i%2 ? .91:1)*(.33+.67*punch);
          const w=(i%3?17:40)*punch;
          c.save();c.rotate(a);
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
      if(age>.06){
        for(let i=0;i<12;i++){
          const a=rot+tau*(i+.24*rng())/12;
          const delay=.05+rng()*.115;
          const u=ramp(delay,1,age);
          const erosion=grain(87*cos(a),87*sin(a));
          const life=1-smooth(.36,.99-.29*er*erosion,u);
          const size=(34+44*rng())*ease(u*3.9)*life;
          const distance=radius*(.57+.27*rng())+u*32;
          const angle=a+.24*sin(u*PI)+field(42*i,55)*.29;
          const [dx,dy]=polar(angle,distance);
          const rise=u*u*(115+rng()*114);
          puff(dx,dy-rise,size,.81+rng()*.31,angle+PI*.56+u*.56,age*8+i,heat(u+.19));
        }
      }
      const core=radius*recede;
      if(core>.4){
        disk(0,0,core*1.03,red);
        // The hot seams curl between the lobes rather than receding
        // concentrically with the outer cloud.
        for(let i=0;i<6;i++){
          const a=rot+tau*i/6+.69*age;
          const [dx,dy]=polar(a,.54*core);
          puff(dx,dy,core*(.57+.13*sin(a*3+seed)),.94,a+PI*.72,age*9+i,heat(age-.08));
          sweep(0,0,.92*core,.92*core,a-.68,1.62,core*.074,gold);
        }
        disk(0,0,core*.61,main);
        for(let i=0;i<3;i++){
          const a=rot+i*tau/3+age*5;
          const [sx,sy]=polar(a,.21*core);
          sweep(sx,sy,.54*core,.57*core,a-.96,3.35,.28*core,age<.17?white:age<.4?gold:red);
        }
        const nucleus=core*(.17+.46*flash);
        c.beginPath();
        for(let j=0;j<72;j++){
          const a=j*tau/72,roll=a-rot-age*9;
          const r=nucleus*(1+.22*sin(3*roll)+.12*cos(5*roll)+.09*sin(8*roll));
          c.lineTo(...polar(a,r));
        }
        fill(age<.29?white:hot);
        glow(0,0,core*1.43,gold,(.26+flash*.47)*recede);
      }
      if(el)el.rim(radius*.79,13,95*swell*recede);
      if(age<.16){
        c.save();c.rotate(rot);
        const s=60+age*620;
        polygon([[-s,0],[-8,-7],[3,-s*.72],[7,-6],[s,0],[8,6],[-4,s*.72],[-7,8]],white);
        c.restore();
      }
      c.restore();
    }
    const age=f/(frames-1),rng=stream(51);
    const ground=kind===0?124:0;
    if(kind===0){
      const height=222*ease(age*1.52);
      const alpha=1-smooth(.49,.95,age);
      for(let i=0;i<8;i++){
        const u=i/8;
        puff(sin(i*14+seed)*17,ground-u*height,(37+21*u)*alpha,.94,i*.56,f*.5+i,heat(age+.13-u*.23));
      }
      const width=196*ease(age*3.6);
      for(const side of [-1,1]){
        for(let j=0;j<4;j++){
          const x=width*(j+.3)/4;
          puff(x*side,ground-j*3,alpha*(38+10*cos(j*3)),.56,.22*side,age*8+j,heat(age+.13));
        }
      }
      burst(0,ground-height,.21+.61*ease(age*3.2),age,1);
      sweep(0,ground+12,width,32,0,PI,14*alpha,hot);
      sweep(0,ground+12,width,32,.36,2.66,7*alpha,pale);
    }else if(kind===1){
      burst(0,11,1,age,0);
    }else{
      for(const [i,[x,y,s,delay]] of [[-83,9,.63,0],[54,-74,.67,2],[62,72,.57,4],[-58,104,.33,6]].entries()){
        burst(x,y,s,(f-delay)/(19-delay),i+1);
      }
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
  }
  // A strip uses the two moving edges of a stream, with colour boundaries
  // running down its length. Gaps are true transparency.
  function strip(path,lo,hi,color){
    const a=[],b=[];
    for(const [x,y,dx,dy] of path){
      a.push([x+dx*lo,y+dy*lo]);b.push([x+dx*hi,y+dy*hi]);
    }
    polygon(a.concat(b.reverse()),color);
  }
  function smoke(){
    const tones=[tint(26,21,.58),tint(19,34,.65),tint(7,53,.78),main,tint(-10,90,.68)];
    const breeze=sin(t+seed);
    // New puffs enter at u=0 and die before u=1. In a loop the age
    // slots swap at the seam, so all properties depend on age, not slot.
    function life(i,n){
      return sustain?(i+phase)/n:clamp((f+.8-7*(n-i-1)/(n-1))/12);
    }
    function fade(u){
      return smooth(0,.16,u)*(1-smooth(.59,1,u));
    }
    function roll(x,y,u,r,tilt,id){
      const n=grain(133*u+id*68,45+23*sin(u*6));
      const k=fade(u)*clamp(1-er*n*smooth(.39,.95,u));
      const width=r*k*(.98+.18*cos(t+id*57+u*11));
      if(width<.4)return;
      const q=seed+u*8+id+t;
      c.save();c.globalAlpha*=1-smooth(.57,.99,u)*.83;
      puff(x,y,width,.89+.13*sin(q),tilt+.53*sin(q),q,tones);
      for(let j=0;j<3;j++){
        const a=tilt+j*1.89+.49*cos(q+j);
        const gap=(.77+.51*u*er)*width;
        const [dx,dy]=polar(a,gap);
        puff(x+dx,y+dy,width*(.17+.14*sin(q+j*37)**2),.91,tilt+.23*sin(q),q+j,tones);
      }
      if(el)el.emit(31+id,x,y-width*.53,-1.17+tilt,width*1.42);
      c.restore();
    }
    if(kind===0){
      // Ground-hugging wakes roll outwards. The middle stays low while
      // the outer curls pick up and detach from the ground.
      const open=sustain?1:smooth(-1,4)*(1-smooth(9,18));
      const span=204*(sustain?1:ease(f/10));
      sweep(0,79,span,23,0,PI,13*open,tones[2]);
      sweep(0,80,span*.91,12,.24,2.4,5*open,tones[3]);
      for(const side of [-1,1]){
        for(let i=4;i>=0;i--){
          const u=life(i,5),x=side*(10+205*u),y=56-112*u*u;
          const loft=warp*33*sin(u*9+seed+side+t);
          roll(x,y+loft,u,39+40*u,side*(u-.37),side);
          roll(x*.79,63+9*cos(u*7+t),u,54,.16*side,side+4);
        }
      }
      return;
    }
    const plume=kind===1;
    const from=sustain?0:smooth(6,19);
    const to=sustain?1:plume?clamp((f+.8)/12):ease((f+.5)/12);
    const sway=(u,lane)=>u*(23+54*warp)*sin(seed+u*6-t)+
      (plume?17:46)*sin(11*u+seed-t)*sin(PI*u)+lane*(7+45*u);
    const bottom=180;
    const path=[];
    for(let j=0;j<=120;j++){
      const v=j/120,u=from+(to-from)*v;
      const width=(plume?15+u*27:12+u*30)*sin(PI*v)**.75*(sustain?1:1-from);
      const wave=.78+.29*sin(16*u-2*t+seed)+field(53*u,74)*.54;
      const k=width*wave*(1-er*.68*grain(3,91*u)*u);
      path.push([sway(u,0),bottom-(plume?343:394)*u,k,-k*.45*cos(11*u-t)]);
    }
    strip(path,-1,1,tones[1]);strip(path,-.62,1,tones[2]);
    strip(path,-.59,.13,tones[3]);strip(path,-.59,-.48,tones[4]);
    if(plume){
      for(let i=4;i>=0;i--){
        const u=life(i,5);
        const y=bottom-378*u;
        const r=33+86*u;
        for(const side of [-1,1]){
          const x=sway(u,side)+side*(11+16*sin(t+7*u+side));
          roll(x,y+9*cos(t+u*6),u,r*.73,side*.46,3+side);
        }
        roll(sway(u,0),y-16*u,u,r,.27*breeze,0);
      }
    }else{
      // The upper strand curls backwards and thins as the tip peels off.
      for(let i=0;i<4;i++){
        const u=life(i,4);
        const s=i%2?1:-1;
        const side=sustain?(u<.5?-1:1):s;
        const radius=(35+48*u)*fade(u)*(sustain?smooth(0,.12,abs(.5-u)):1);
        const curl=[];
        const anchor=sway(u,0),y=bottom-394*u;
        for(let j=0;j<=80;j++){
          const v=j/80,a=PI*(1+v*(1.55+.46*sin(t+seed+u*5)));
          const r=radius*(1-.81*v),h=radius*.24*sin(PI*v)**.7;
          curl.push([anchor+side*(radius+r*cos(a)),y+r*sin(a)-radius*v*.59,side*h*cos(a),h*sin(a)]);
        }
        strip(curl,-1,1,tones[1]);strip(curl,-.5,1,tones[2]);strip(curl,.29,1,tones[3]);
        if(el)el.emit(23,anchor,y,-1.43,radius*1.32);
      }
    }
    for(let j=0;j<29;j++){
      const u=sustain?wrap(phase+j*.618):ramp(j%6,13+j%7);
      const x=sway(u,0)+(j%2?1:-1)*(36+19*sin(seed+j*27)+39*u);
      const y=bottom-388*u,r=fade(u)*(1+6*sin(j*36)**4);
      disk(x,y,r,j%3?main:tones[4]);
    }
  }
  c.rotate(p.angle*PI/180);
  const scale=.77+.26*force;
  c.scale(scale,scale);
  if(p.type===6)explosion();
  else smoke();
}
