// A prism is built from cross sections. Neighbouring fragments share a
// fracture line until they split, so the intact crystal and debris match.
function drawIce(c,p,f,{random,noise,clamp,element,paint}){
  const {sin,cos,PI,min,max,abs,hypot}=Math,tau=2*PI;
  const force=p.force/100,warp=p.warp/100,erosion=p.erosion/100;
  const stream=id=>random(p.seed*23497+id*31991);
  const seed=stream(0)()*tau;
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  const ease=(x,a,b)=>1-(1-ramp(x,a,b))**3;
  const smooth=(x,a,b)=>{const u=ramp(x,a,b);return u*u*(3-2*u)};
  const iceMap=(x,y)=>clamp(noise(p.texture?'36R':'34R',x+seed*39,y)*(p.texture?1.28:1.64));
  const [r,g,b]=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const top=max(r,g,b),delta=top-min(r,g,b);
  const hue=!delta?0:60*(top===r?(g-b)/delta:top===g?2+(b-r)/delta:4+(r-g)/delta);
  const tint=(d,L)=>'hsl('+(hue+d*(hue>75&&hue<241?1:-1))+' '+min(100,delta*210)+'% '+L+'%)';
  const ink=paint?.ink??tint(44,15),deep=paint?.shadow??tint(39,33);
  const blue=paint?.dark??tint(27,49),mid=paint?.face??tint(14,60);
  const main=paint?.body??p.color,pale=paint?.light??tint(-5,88),white=paint?.ivory??'#fff';
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const along=(x,y,a,d)=>[x+sin(a)*d,y-cos(a)*d];
  function poly(pts,color,border,width=1){
    c.beginPath();
    for(const pt of pts)c.lineTo(...pt);
    c.closePath();c.fillStyle=color;c.fill();
    if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
  }
  function line(pts,color,w){
    c.beginPath();for(const pt of pts)c.lineTo(...pt);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function glow(x,y,r,k){
    if(!p.glow||r<1||k<=0)return;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(k*p.glow/100);
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,white);grad.addColorStop(.22,main);grad.addColorStop(1,'transparent');
    c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function glint(x,y,r,a=0){
    if(r<.9)return;
    c.save();c.translate(x,y);c.rotate(a);
    glow(0,0,r*1.45,.97);c.scale(r,r);
    poly([[0,-1],[.08,-.1],[.74,0],[.07,.09],[0,1],[-.06,.09],[-.74,0],[-.07,-.09]],white);
    c.restore();
  }
  function chip(x,y,a,w,h){
    if(w<.4)return;
    c.save();c.translate(x,y);c.rotate(a);
    const tip=[w*.39,-h],left=[-w,-.05*h],foot=[.12*w,h*.64],right=[w,h*.18];
    poly([tip,left,foot,right],blue,ink,.96);
    poly([tip,left,foot,[0,0]],main);
    poly([tip,[0,0],right],mid);
    poly([tip,left,[-w*.1,-.31*h]],white);
    c.restore();
  }
  const gleams=[],tips=[];
  // A single travelling reflection bends at the central ridge. Work in
  // crystal space so each broken piece keeps its own inclusions and bevel.
  function refraction(id,w,h,delay,L,M,R,A,B,C){
    if(w<11||h<35)return;
    const phase=seed+id*2.41;
    const t=ramp(f,delay+.7,delay+8.9);
    const level=1.52*t-.26+.065*sin(phase);
    for(const side of [-1,1]){
      const left=side<0,U=left?L:R,V=left?A:C;
      const span=left ? .32 : -.57;
      c.save();c.beginPath();
      for(const pt of [U,M,B,V])c.lineTo(...pt);
      c.closePath();c.clip();
      const gradient=c.createLinearGradient(0,0,w*span,-h);
      gradient.addColorStop(0,ink);gradient.addColorStop(.28,left?mid:deep);
      gradient.addColorStop(.52,left?pale:paint.opal);gradient.addColorStop(.69,blue);
      gradient.addColorStop(1,main);
      c.globalAlpha*=left ? .38 : .5;
      poly([U,M,B,V],gradient);
      const at=(x,y)=>[side*x*w,-h*(y+span*x*.52)];
      const v=level+(left?0:.085);
      const band=(y,width,color)=>poly([at(-.42,y),at(1.55,y+.025),at(1.55,y+width),at(-.42,y+.57*width)],color);
      band(v,.15,left?white:paint.opal);
      band(v-.04,.041,left?paint.gold:pale);
      band(v-.38,.065,left?main:paint.opal);
      const m=mix(M,B,.28+.18*sin(phase+side));
      poly([m,mix(m,V,.84),mix(m,U,.35)],left?pale:main);
      poly([mix(U,V,.18),mix(U,V,.69),mix(M,B,.76)],left?main:deep);
      if(w>24){
        const rand=stream(id*41+side);
        for(let i=0;i<7;i++){
          const x=.12+.76*rand(),y=rand(),s=.019+.059*rand();
          poly([at(x,y),at(x+s,y+.004),at(x+s*.44,y+s*.62)],i%3?pale:white);
        }
      }
      c.restore();
    }
    line([L,A],pale,1.25);
    line([M,B],pale,Math.min(1.5,w*.042));
    poly([B,mix(B,A,.11),mix(B,M,.52)],white);
    poly([C,mix(C,B,.08),mix(C,R,.46)],paint.opal);
  }
  // Draw the complete faces first. During the break each shard clips
  // the same artwork along its two shared cuts before moving away.
  function iceBlade(id,x,y,a,len,width,delay,split,gem){
    const rand=stream(142+id),grow=ease(f,delay,delay+5.6);
    if(!grow)return;
    const h=grow*len,w=width*grow**.66;
    const skew=(rand()-.5)*warp*.72;
    const ridge=(rand()-.5)*.52;
    const point=(u,v)=>[w*(u+v*skew),-h*v];
    const L=point(gem?-.93:-.7,gem?.22:0),R=point(gem?.81:.59,gem?.14:0);
    const foot=point(.04,gem?0:-.07);
    const A=point(-1,gem?.71:.39+.23*rand()),B=point(ridge,gem?.86:.64+.11*rand());
    const C=point(.96,gem?.67:.3+.28*rand()),T=point(.09+.23*warp*sin(seed+id),1);
    const M=point(ridge*.39,gem?.2:.02);
    const outline=[foot,L,A,T,C,R];
    const flash=1-smooth(f,delay+1,delay+4.1);
    const front=cold=>{
      const g=c.createLinearGradient(0,0,0,-h);
      g.addColorStop(0,cold?ink:deep);
      g.addColorStop(.48,cold?deep:mid);
      g.addColorStop(1,cold?mid:main);return g;
    };
    c.save();c.translate(x,y);c.rotate(a);
    const lit=front(false),shade=front(true);
    function face(){
      poly(outline,shade,ink,w>18?2:1);
      poly([L,A,B,M,foot],lit);
      poly([T,C,B],mid);
      poly([T,B,A],main);
      poly([T,A,mix(A,B,.59)],white);
      poly([C,R,mix(M,R,.82),mix(B,C,.72)],blue);
      poly([R,foot,M,mix(B,C,.19)],deep);
      poly([L,M,foot],blue);
      poly([A,L,mix(L,M,.29),mix(A,B,.11)],main);
      poly([T,mix(C,T,.56),mix(B,C,.45)],pale);
      poly([T,B,mix(A,B,.22)],pale);
      poly([A,mix(L,A,.51),mix(M,B,.84)],pale);
      poly([B,M,mix(M,R,.15)],main);
      poly([B,mix(A,B,.76),mix(M,B,.42)],white);
      line([L,A,T,C],pale,w>20?2.7:1.35);
      if(w>15){
        poly([L,mix(L,A,.08),mix(M,B,.55),mix(M,B,.51)],blue);
        poly([C,mix(C,B,.14),mix(R,M,.85)],main);
        line([L,M,B],main,1.7);
        line([A,mix(A,B,.69)],white,2.6);
      }
      if(paint){
        refraction(id,w,h,delay,L,M,R,A,B,C);
        poly([T,mix(T,B,.83),mix(T,C,.73)],paint.opal);
        line([A,T],white,w>20?1.9:1);
        if(w>24){
          line([mix(A,B,.08),B,mix(B,C,.36)],paint.gold,1.25);
          glint(...mix(A,B,ramp(f,delay+2,delay+8)),min(w*.32,17)*sin(PI*ramp(f,delay+2,delay+8)),.28);
        }
      }else if(w>15){
        // A slanted highlight crosses all facets while the ice sets.
        const v=ramp(f,delay+1,delay+7.4)*1.7-.31;
        c.save();c.beginPath();for(const pt of outline)c.lineTo(...pt);c.clip();
        c.globalAlpha*=.62;
        poly([point(-1.3,v-.34),point(1.3,v+.23),point(1.3,v+.39),point(-1.3,v-.24)],pale);
        poly([point(-1.3,v-.19),point(1.3,v+.45),point(-1.3,v-.15)],white);
        c.restore();
      }
      if(!paint&&w>16&&f===Math.round(delay+4)){
        c.save();c.globalAlpha*=.48;
        poly([A,T,C,mix(C,R,.36),mix(M,B,.27),mix(L,A,.56)],pale);c.restore();
        poly([T,A,mix(L,A,.75),mix(B,A,.33)],white);
      }
      if(flash){
        c.save();c.globalAlpha*=flash*(paint ? .48 : .78);poly(outline,white);c.restore();
      }
    }
    const cuts=[
      [L,foot,R],
      [mix(L,A,.36),point(-.18,.13),point(.21,.33),mix(R,C,.29)],
      [mix(L,A,.83),point(.04,gem?.55:.4),mix(R,C,.97)],
      [mix(A,T,.44),mix(B,M,.21),mix(C,T,.38)],
      [T]
    ];
    const times=cuts.slice(0,4).map((_,j)=>split-j*.74+erosion*(.52-iceMap(id*46+j*21,seed*22+j*26))*3.1);
    const intact=f<=Math.min(...times);
    if(intact)face();
    for(let j=0;j<4;j++){
      const age=max(0,f-times[j]);
      const life=1-smooth(age,0,5.3+rand()*2.38);
      const vx=(rand()-.5)*(26+29*erosion)+sin(a)*9;
      const vy=-13-14*rand();
      const turn=(rand()-.5)*(.33+.82*erosion)*age;
      if(!life)continue;
      const crack=smooth(f,times[j]-2.6,times[j]);
      const low=cuts[j],high=cuts[j+1];
      c.save();
      if(!intact){
        const [px,py]=point(0,.125+j*.25);
        const gravity=age*age*3.34;
        c.translate(px+vx*age-sin(a)*gravity,py+vy*age+cos(a)*gravity);
        c.rotate(turn);c.scale(life,life);c.translate(-px,-py);
        // The third piece spans the two shoulder vertices.
        const upper=high.slice().reverse();
        const shard=j===2?[...low,C,...upper,A]:[...low,...upper];
        c.save();c.beginPath();for(const v of shard)c.lineTo(...v);c.clip();
        face();c.restore();
        if(age>0){
          line(low,pale,min(w*.32,4));
          line(shard,main,1);
        }
      }
      if(crack&&j<3){
        line(high,white,crack*min(w*.14,3.6));
        if(w>14)poly([high[0],high[1],mix(high[0],low[0],.21*crack)],pale);
      }
      c.restore();
    }
    c.restore();
    const tx=x+T[0]*cos(a)-T[1]*sin(a),ty=y+T[0]*sin(a)+T[1]*cos(a);
    const spark=1-smooth(f,times[3]-1,times[3]+.1);
    if(width>18){
      gleams.push([tx,ty,min(w,34)*spark*(.19+cos(id*6+f*.8)**6),.19+a*.52]);
      tips.push([id,tx,ty,a-PI/2,min(w*1.41,58)*spark]);
    }
  }
  function prism(id,x,y,a,len,width,delay,split,gem=false){
    if(p.ink)return iceBlade(id,x,y,a,len,width,delay,split,gem);
    const rand=stream(80+id);
    const grow=1-(1-ramp(f,delay,delay+5))**1.87;
    if(!grow)return;
    const h=len*grow,w=width*grow**.57;
    const lean=warp*(rand()-.5)*.66;
    const spine=rand()*.57-.44;
    const sections=(gem?[0,.18,.63,.82,1]:[0,.32,.6,.81,1]).map((u,i)=>{
      const half=w*(gem?[.05,.94,1,.65,0]:[.72,1,.77,.44,0])[i];
      const X=w*(u*lean+warp*(rand()-.5)*.31),Y=-u*h;
      const slant=(rand()-.5)*min(1.07*half,h*(gem?.12:.25));
      return [[X-half,Y+slant],[X+half*spine,Y+min(half,h*.21)*(rand()-.43)*.44],[X+half,Y-slant]];
    });
    c.save();c.translate(x,y);c.rotate(a);
    const front=c.createLinearGradient(0,0,0,-h);
    front.addColorStop(0,blue);front.addColorStop(.61,mid);front.addColorStop(1,main);
    const shadow=c.createLinearGradient(0,0,0,-h);
    shadow.addColorStop(0,deep);shadow.addColorStop(.52,blue);shadow.addColorStop(1,mid);
    let intact=0;
    for(let j=0;j<4;j++){
      const [L,M,R]=sections[j],[A,B,C]=sections[j+1];
      const grain=iceMap(id*27+j*21,17*j+seed*31);
      const start=split-.67*j+(rand()-.5)*1.1+(1-grain*2)*erosion*2;
      if(j===3)intact=1-smooth(f,start-1,start+.4);
      const age=max(0,f-start);
      const u=clamp(age/(6.3+rand()*2.6));
      const scale=1-smooth(u,.01,gem?.82:1);
      const side=sin(a)*.67+(rand()-.5)*(gem?1.9:1);
      const dx=side*age*(14+24*erosion)-sin(a)*age*age*2.9;
      const dy=age*(-12-13*rand()+cos(a)*2.9*age);
      const [px,py]=mix(M,B,.5);
      const turn=age*(rand()-.5)*(.38+.66*erosion);
      if(!scale)continue;
      c.save();c.translate(px+dx,py+dy);c.rotate(turn);c.scale(scale,scale);c.translate(-px,-py);
      const lower=[L,M,R];
      const flash=1-smooth(f-delay,1,4.7);
      const fine=w<19;
      poly([...lower,C,B,A],shadow,age>0?ink:blue,age>0?1.5:.6);
      poly([L,M,B,A],front);
      poly([L,A,mix(A,B,.27),mix(L,M,.15)],main);
      poly([R,C,mix(C,B,.15),mix(R,M,.09)],mid);
      poly([B,M,mix(L,M,.18)],j===3?pale:main);
      poly([A,L,mix(L,M,.1)],pale);
      if(!fine){
        if(j===2||j===0)poly([M,mix(R,C,.8),mix(M,B,.23)],mid);
        if(j===1)poly([L,B,mix(M,B,.24)],mid);
        // A specular reflection travels up the crystal as it freezes.
        const v=ramp(f,delay+.8,split)*5-j;
        if(!paint&&v>-.3&&v<1.42){
          const lo=clamp(v-.33),hi=clamp(v+.22);
          poly([mix(L,A,lo),mix(M,B,clamp(lo+.25)),mix(M,B,hi),mix(L,A,clamp(hi-.25))],pale);
        }
        if(j===1||j===2)poly([mix(M,B,.18),mix(R,C,.7),mix(M,B,.22)],main);
      }
      line([A,L],pale,fine?1.16:2.1);
      line([C,R],ink,fine?.86:1.4);
      line([M,B],main,fine?.74:1.6);
      if(paint)refraction(id,w,h,delay,L,M,R,A,B,C);
      // Brighten the growing front, then draw a crack along the exact
      // contour that will separate when the neighbouring section moves.
      if(flash){
        c.save();c.globalAlpha*=flash*.48;poly([...lower,C,B,A],pale);c.restore();
      }
      if(j===3){
        poly([A,mix(L,A,.37),mix(M,A,.13),mix(M,A,.43),mix(R,A,.67)],white);
      }else{
        const crack=smooth(f,start-3.2,start-.6);
        if(crack){
          const edge=mix(A,L,.12*crack);
          poly([A,B,mix(B,C,crack),mix(B,M,.06*crack),edge],white);
          if(w>18)poly([B,mix(B,R,.5),mix(B,C,.09*crack)],pale);
        }
      }
      if(age>0)poly([L,M,R,mix(M,B,.12)],pale);
      if(!fine&&j<3){
        const v=smooth(f,4,8)*erosion*(.35+grain);
        const root=mix(C,R,.22+grain*.4);
        const fork=mix(root,M,.87*v);
        line([root,fork,mix(fork,B,.57*v),mix(fork,L,.51*v)],pale,2.7*v+.1);
      }
      c.restore();
    }
    c.restore();
    const [tx,ty]=sections[4][1];
    const X=x+tx*cos(a)-ty*sin(a),Y=y+tx*sin(a)+ty*cos(a);
    if(width>19){
      gleams.push([X,Y,min(w,31)*(.21+.88*cos(id*7+f*.68)**6)*intact,a*.5+.19]);
      tips.push([id,X,Y,a-PI/2,min(w*1.27,53)*intact]);
    }
  }
  // Broad strokes of powder and thin refrozen edges follow a tilted ellipse.
  function gust(x,y,rx,ry,start,span,width,slope){
    if(width<.5)return;
    const outer=[],lip=[],inner=[];
    for(let i=0;i<=42;i++){
      const u=i/42,a=start+span*u;
      const X=rx*cos(a),Y=ry*sin(a)+slope*X;
      const h=width*sin(PI*u)**.75*(1+.31*sin(8*u+seed)+warp*.21*sin(31*u));
      outer.push([x+X,y+Y]);lip.push([x+X,y+Y-h*.29]);inner.push([x+X,y+Y-h]);
    }
    poly(outer.concat(inner.reverse()),mid);
    poly(outer.concat(lip.reverse()),pale);
  }
  function spikes(){
    const rand=stream(16);
    const grow=ease(f,-.5,4),hold=1-smooth(f,9,17);
    // Fissures advance from the roots across the ground in perspective.
    for(let i=0;i<15;i++){
      const a=tau*(i+rand()*.72)/15;
      const q=grow*(140+rand()*69)*hold;
      const arm=d=>[cos(a)*d*q,114+sin(a)*d*q*.27];
      const [x,y]=arm(.72);
      poly([arm(0),[x-9,y-9],arm(1),[x+18,y+3]],blue);
      poly([arm(.21),[x,y-8],arm(1),[x+5,y-3]],main);
    }
    glow(0,78,156*grow,.7*hold);
    // Chips of hoarfrost run ahead of each new spire.
    for(let i=0;i<25;i++){
      const a=sin(i*23+seed)*1.16;
      const u=ramp(f,.5+(i%5)*.59,6+i%4);
      const d=(158+117*cos(i*91)**2)*u;
      const [x,y]=along(0,107,a,d);
      const k=sin(u*PI);
      if(k<.02)continue;
      poly([along(x,y,a,-65*k),along(x,y,a-.81,6*k),along(x,y,a,20*k),
        along(x,y,a+.87,4*k)],i%2?white:main);
    }
    // The spires at the sides break before the tall central one.
    const group=p.ink?[
      [-68,111,-.98,152,24,1.3,9.7],[61,103,.91,165,28,1.2,9.6],
      [-38,102,-.42,261,36,.61,10.6],[44,111,.52,217,40,.91,10.3],
      [-7,124,.16,334,55,-.64,12.3],[-36,131,-.66,146,38,1.55,10.5],
      [35,138,.62,130,32,1.71,10.9],[-7,147,-.24,88,24,2.4,10.9]
    ]:[
      [-65,103,-.89,160,21,1.4,9.3],[53,98,.79,173,24,1.7,9.6],
      [-28,96,-.37,254,35,.5,10.4],[29,113,.49,232,37,.92,10.6],
      [4,124,.09,328,48,-.48,12.4],[-40,132,-.67,158,33,1.1,10.7],
      [64,129,.94,122,25,1.96,9.3],[17,141,.4,136,33,1.8,11.3],
      [-6,146,-.23,96,25,2.21,10.9]
    ];
    group.forEach(([x,y,a,h,w,delay,end],i)=>{
      prism(i,x*grow,y,a+(rand()-.5)*.39*warp,h*(.94+.1*rand()),w,delay,end);
    });
    for(let i=0;i<(p.ink?4:10);i++){
      const x=(rand()-.5)*264*grow;
      prism(20+i,x,133+rand()*19,x*.006+(rand()-.5)*.7,23+rand()*52,6+rand()*13,rand()*2+1,8+rand()*4);
    }
    gust(0,113,194*grow,44*grow,.29-f*.08,3.15,12*grow*hold,.035);
    gust(0,131,157*grow,32*grow,1.39-f*.11,2.49,6*grow*hold,-.1);
    glow(0,112,95,hold*(.87-.54*smooth(f,3,7)));
  }
  function seal(){
    const grow=ease(f,-.6,5),hold=1-smooth(f,8,14),turn=f*.32+seed;
    glow(0,0,207*grow,.77*hold);
    gust(0,-35*grow,189*grow,58*grow,turn,4.3,19*grow*hold,-.27);
    for(const side of [-1,1]){
      prism(35+side,side*83*grow,93*grow,-side*.16,208,39,.2,10.8);
    }
    prism(40,0,188*grow,.005,383,p.ink?127:109,-.55,12.5,true);
    // A sixfold frost pattern nucleates inside the sealed core.
    const cold=smooth(f,.1,4)*(1-smooth(f,8,10));
    c.save();c.scale(grow,grow);c.rotate(.19);
    if(p.ink&&cold){
      const ring=Array.from({length:6},(_,i)=>along(0,0,i*tau/6,66*cold));
      poly(ring,blue,paint?.gold??pale,2);
      for(let j=0;j<6;j++){
        const a=ring[j],b=ring[(j+1)%6];
        poly([a,b,mix([0,0],b,.57)],j%2?mid:deep);
        poly([a,mix(a,b,.36),mix([0,0],a,.57)],paint?.opal??main);
      }
    }
    for(let i=0;i<6;i++){
      c.rotate(PI/3);
      const h=(p.ink?86:72)*cold;
      poly([[-11*cold,0],[0,-h],[11*cold,0]],main);
      poly([[-5*cold,0],[0,-h],[3*cold,0]],white);
      if(paint)poly([[0,-h*1.2],[4*cold,-h],[0,-h*.87],[-4*cold,-h]],paint.gold);
      for(const s of [-1,1]){
        poly([[0,-h*.35],[s*24*cold,-h*.68],[0,-h*.54]],pale);
      }
    }
    c.restore();
    for(const side of [-1,1]){
      const a=side*(.56-.89*grow);
      prism(42+side,side*95*grow,91*grow,a,p.ink?143:190,29,1,10.7);
      prism(45+side,side*29*grow,152*grow,side*.67,132,25,1.6,10);
    }
    gust(0,72*grow,185*grow,57*grow,turn+PI,4.34,(p.ink?12:21)*grow*hold,-.33);
    gust(0,58*grow,197*grow,55*grow,turn+PI+.49,3.12,7*grow*hold,-.33);
    glow(0,-11,73,cold*.69);
  }
  function flower(){
    const grow=1-(1-ramp(f,-.8,4.6))**1.87,hold=1-smooth(f,8,16);
    const rand=stream(55);
    glow(0,0,210*grow,.53*hold);
    for(let i=0;i<6;i++){
      const a=i*PI/3+.085*sin(seed)*warp;
      const len=198+rand()*13;
      const id=50+i*10;
      if(p.ink&&f>1&&f<11){
        const k=smooth(f,1.1,4)*(1-smooth(f,7.5,11));
        const root=along(0,0,a,51*k);
        const end=along(0,0,a,143*k);
        const l=along(0,0,a-.29,91*k),r=along(0,0,a+.29,91*k);
        poly([root,l,end,r],deep,main,2*k+.01);
        poly([root,l,end],blue);
        poly([l,end,mix(root,end,.48)],pale);
      }
      const [x,y]=along(0,0,a,len*grow*.96);
      prism(id,0,0,a,len,p.ink?18:11,-.8,11.1);
      for(const side of [-1,1]){
        for(let j=0;j<2;j++){
          const root=along(0,0,a,len*grow*(.32+.3*j));
          const angle=a+side*(.98+.13*warp*sin(i+seed));
          prism(id+2+j*2+side,...root,angle,j?56:75,j?8:10,1+j*.86,9.9-j*.7);
          const tip=along(...root,angle,(j?31:43)*grow);
          prism(id+100+j*2+side,...tip,a,j?24:36,5,2+j,9.4);
        }
      }
      prism(id+7,0,0,a+PI/6,p.ink?109:80,16,1.05,11.7);
      const bud=along(0,0,a,len*grow*.72);
      prism(id+8,...bud,a,52,p.ink?20:15,2.3,10.3,true);
      gleams.push([x,y,23*grow*hold*(.6+.4*cos(i*3+f)),a+.19]);
      tips.push([id,x,y,a-PI/2,61*grow*hold]);
    }
    if(p.ink&&f<11){
      const k=grow*(1-smooth(f,8,11));
      c.save();c.rotate(.085*sin(seed)*warp);
      for(let i=0;i<6;i++){
        const tip=along(0,0,i*tau/6,97*k);
        const l=along(0,0,(i-.5)*tau/6,39*k),r=along(0,0,(i+.5)*tau/6,39*k);
        poly([[0,0],l,tip,r],main);
        poly([[0,0],tip,r],blue);
        poly([tip,l,mix([0,0],l,.78)],white);
      }
      c.restore();
    }
    glow(0,0,87,hold*.65);
    glint(0,0,48*grow*hold,.15);
  }
  // The early burst shoots out with the growth front. Fracture debris
  // starts later, turns in flight and accelerates downwards.
  function debris(){
    const rand=stream(92);
    for(let i=0;i<114;i++){
      if(p.ink&&i%3===1)continue;
      const late=i>=49;
      const delay=late?8+rand()*5:rand()*3-.7;
      const age=f-delay,life=5+rand()*5;
      const u=clamp(age/life),pulse=sin(PI*u)**.69;
      const a=(rand()-.5)*(p.shape===1?2.94:tau);
      const radius=(late?64:13)+(late?85:191)*ease(u,0,1)*(.57+rand()*.62);
      const [x,y]=along(0,p.shape===1?73:0,a,radius);
      const Y=y+(late?age*age*1.98:0);
      const k=clamp((234-hypot(x,Y))/37);
      const w=(1.6+rand()**3*(late?10:7))*k*pulse*(late?.6+erosion*.8:1);
      const rotation=a+age*(rand()-.5)*.7;
      const aspect=1.2+rand()*1.72;
      if(age<=0||age>=life||w<.3)continue;
      if(i%4===0)glint(x,Y,w*2.34,rotation*.38);
      else chip(x,Y,rotation,w,w*aspect);
    }
  }
  c.rotate(p.angle*PI/180);
  const size=.76+.26*force;
  c.scale(size,size);c.lineJoin='round';
  if(p.shape===0)seal();
  else if(p.shape===1)spikes();
  else flower();
  if(element)for(const args of tips)element.emit(...args);
  debris();
  // Frost dust hangs briefly after the last large shards have fallen.
  const dust=stream(61);
  for(let i=0;i<48;i++){
    const u=ramp(f,1+11*dust(),15+5*dust());
    const a=dust()*tau;
    const d=119+94*dust();
    const x=d*cos(a),y=d*sin(a)+41-79*u;
    const size=(1.1+3*dust())*sin(u*PI)*clamp((229-hypot(x,y))/28);
    if(i%6===0)glint(x,y,size*3.7,a);
    else chip(x,y,a+u*3,size*.65,size*1.13);
  }
  for(const args of gleams)glint(...args);
}
