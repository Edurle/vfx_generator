// All three effects trace moving curves. Each step samples the same
// trajectory at a different age, so seeking never needs a previous frame.
function drawMotion(c,p,f,{random,noise,clamp,frames,sustain,element,paint}){
  const {sin,cos,PI,min,max,hypot,atan2}=Math,tau=2*PI;
  const kind=p.shape,tauFrame=f/frames,t=tau*tauFrame;
  const warp=p.warp/100,er=p.erosion/100,power=p.force/100;
  const stream=i=>random(17389*p.seed+13907*i+37*p.type);
  const seed=stream(0)()*tau;
  const wrap=x=>x-Math.floor(x);
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  const smooth=(x,a,b)=>{const u=ramp(x,a,b);return u*u*(3-2*u)};
  const rise=sustain?1:1-(1-ramp(f+1,0,6))**2;
  const end=sustain?0:smooth(f,7,19);
  const heat=rise*(1-end);
  const grain=(x,y)=>noise(p.texture?'36R':'34R',seed*39+x,y)*(p.texture?1.28:1.65);
  const flow=(x,y)=>warp*(noise('17_NR',x+34*seed+9*cos(t),y+9*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const high=max(r,g,b),d=high-min(r,g,b);
  const hue=!d?0:60*(high===r?(g-b)/d:high===g?2+(b-r)/d:4+(r-g)/d);
  const tint=(h,l)=>'hsl('+(hue+h*(hue>85&&hue<233?-1:1))+' '+min(100,d*224)+'% '+l+'%)';
  const deep=paint?.dark??tint(-25,40),main=paint?.body??p.color,light=paint?.face??tint(20,66);
  const pale=paint?.light??tint(26,88),white=paint?.ivory??'#fff';
  const tips=[];
  function emit(id,x,y,a,size){
    if(element&&size>1)tips.push([id,x,y,a,size]);
  }
  function glow(x,y,r,color,k){
    if(r<1||!p.glow||k<=0)return;
    c.save();c.globalAlpha*=clamp(p.glow*.01*k);c.globalCompositeOperation='lighter';
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function poly(points,color){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function spark(x,y,a,h,w,color){
    if(w<.15||h<.3)return;
    c.save();c.translate(x,y);c.rotate(a);
    poly([[-h,0],[0,-w],[h*.65,0],[h*.09,w]],color);c.restore();
  }
  // The two edges of a ribbon follow the local normal. Asymmetric bands
  // let a thin hot highlight slide along one side of the silhouette.
  function curve(at,width,n=52){
    const pts=[];
    for(let i=0;i<=n;i++){
      const u=i/n;
      pts.push([...at(u),max(0,width(u))]);
    }
    return pts.map(([x,y,w],i)=>{
      const [X,Y]=pts[min(i+1,n)],[A,B]=pts[max(i-1,0)];
      const k=w/max(.001,hypot(X-A,Y-B));
      return [x,y,(B-Y)*k,(X-A)*k];
    });
  }
  function band(line,lo,hi,color){
    c.beginPath();
    for(const [x,y,nx,ny] of line)c.lineTo(x+nx*lo,y+ny*lo);
    for(let i=line.length-1;i>=0;i--){
      const [x,y,nx,ny]=line[i];
      c.lineTo(x+nx*hi,y+ny*hi);
    }
    c.closePath();c.fillStyle=color;c.fill();
  }
  // Fuel travels in local +x. A lick peels away from the edge as its
  // root cools, leaving a tapering pocket of air and a drifting coal.
  function flameEdges(origin,length,centre,tail,live){
    if(live<.002)return;
    const jet=kind===1,column=kind===2;
    for(let i=0;i<7;i++){
      const side=i%2?1:-1,q=seed+i*2.4;
      const age=wrap(tauFrame+.38197*i+.05*seed);
      const k=sin(PI*age)**.85*live;
      const u=jet ? .31+.55*age : .035+age*.73;
      const root=tail+live*u;
      const d=jet?13+52*u:column?53-22*u:92-65*u;
      const shift=(d*(.62+.15*cos(q))+26*age)*live;
      const reach=min((1.13-root)*length,(jet?132:112)*(1+.24*cos(q))*k);
      const at=v=>{
        const s=root+reach*v/length;
        const curl=sin(4*v+q-t)*(.28+v)*(13+19*warp);
        const y=centre(s)+side*(shift+k*(28*sin(PI*v)+curl));
        return [origin+length*s,y];
      };
      const pressure=v=>k*(13+9*sin(q)**2)*sin(PI*v)**.78*(1.4-v);
      const line=curve(at,pressure,38);
      band(line,-1,1,main);band(line,-.65*side,.59*side,light);
      band(line,-.56*side,-.3*side,pale);
      if(er>0){
        const cut=curve(v=>{
          const [x,y]=at(.08+.88*v);
          return [x,y+side*k*(16+22*v)];
        },v=>er*(8+14*age)*k*sin(PI*v)**.66,32);
        c.save();c.globalCompositeOperation='destination-out';
        band(cut,-1,1,white);c.restore();
      }
    }
  }

  function cinders(origin,length,centre){
    const jet=kind===1,rand=stream(125);
    for(let i=0;i<16;i++){
      const q=rand()*tau,side=i%2?1:-1;
      const age=sustain?wrap(tauFrame+rand()):ramp(f,4+rand()*6,15+rand()*4);
      const lift=sin(PI*age)*rise;
      const distance=(jet?82:kind===2?80:115)+rand()*42;
      const at=v=>{
        const u=.15+age*.83+v*.095;
        const y=centre(u)*.61+side*(distance*(jet?u:1-u*.44)+
          (16+warp*20)*sin(8*u+q)+lift*31)-end*u*(jet?68:0);
        return [origin+length*u,y];
      };
      const [x,y]=at(.5);
      const w=lift*clamp((230-hypot(x,y))/35)*(1.5+rand()*5.5)*(.56+.69*er);
      const trail=curve(at,v=>w*sin(PI*v)**.8*(.48+v),14);
      band(trail,-1,1,main);band(trail,-.5,.33,pale);
    }
  }

  // Separate drawings for the burning mass, its golden face and the
  // white-hot core. All control points bend with the same moving flow.
  function paintedFire(){
    const jet=kind===1,column=kind===2,angle=jet?0:-PI/2;
    const origin=jet?-220:column?-161:-144,span=jet?402:column?366:323;
    const base=span*(.9+.13*power);
    const rand=stream(12),scarlet=paint?.dark??tint(-17,48),amber=paint?.face??tint(16,56),sun=paint?.light??tint(33,70);
    const tail=sustain?0:smooth(f,7,17),intact=rise*(1-tail);
    const width=(column?.68:1)*Math.sqrt(intact);
    const tongue=inkSample(artData.flame,tauFrame+seed);
    const sway=(tongue(18)-227)*.43; // Tip of the third cubic in the source drawing.
    const centre=u=>{
      const q=seed+u*10-2*t;
      const curl=sin(q)+.39*sin(1.5*q);
      return (jet?-31*u*u:0)+(jet?.48:column?.62:1)*u*
        (sway+curl*(14+warp*31)+flow(74*u,36)*12);
    };
    // (s,d) is a distance along/across the stream at rest. The base
    // releases before the leading tip so the last flames can drift free.
    function point(s,d){
      const v=s/320,u=rise*(tail+(1-tail)*v);
      const phase=v*13-2*t+seed;
      const speed=1+.022*sin(phase)+.008*cos(2*phase+d*.04);
      const rough=grain(75*v+31,51+12*sin(t+v*4));
      const pinch=1+.09*sin(phase)+.078*cos(phase*1.5+d*.031)-.19*er*rough;
      if(paint){
        // Delay one side of the crown and pinch the neck of each new tongue.
        const a=phase+d*.027,neck=sin(1.5*phase+.014*d);
        const stretch=1+.055*sin(6*v-t+seed)+.022*cos(a);
        const split=1+.08*sin(a)-(.12+.19*er)*max(0,neck)**3;
        return [origin+base*u+intact*s*(stretch-1),
          centre(u)+d*width*pinch*split+intact*v*6*sin(2*a)-(jet?tail*64:0)];
      }
      return [origin+base*u+intact*s*(speed-1),
        centre(u)+d*width*pinch-(jet?tail*64:0)];
    }
    function shape(path,color,scale=1,offset=0){
      const xy=(s,d)=>point(s*scale+offset,d*scale);
      c.beginPath();c.moveTo(...xy(...path[0]));
      for(let i=1;i<path.length;i++){
        const [a,b,d,e,x,y]=path[i];
        const prev=path[i-1];
        const sx=prev.at(-2),sy=prev.at(-1);
        for(let j=1;j<=19;j++){
          const v=j/19,q=1-v;
          c.lineTo(...xy(q*q*q*sx+3*q*q*v*a+3*q*v*v*d+v*v*v*x,
            q*q*q*sy+3*q*q*v*b+3*q*v*v*e+v*v*v*y));
        }
      }
      c.closePath();c.fillStyle=color;c.fill();
    }
    c.save();c.rotate(angle);
    if(intact>.002){
      const shell=jet?[
        [0,0],[120,-5,129,-31,181,-40],[161,-42,144,-46,135,-62],
        [190,-40,215,-112,273,-77],[258,-78,248,-71,243,-63],
        [296,-72,332,-35,321,6],[319,38,289,63,246,58],
        [265,62,274,73,279,83],[242,60,191,92,145,39],
        [160,49,178,47,187,42],[125,16,72,9,0,0]
      ]:[
        [0,0],[0,-84,55,-126,148,-98],[136,-93,119,-83,119,-70],
        [163,-79,193,-56,231,-110],[212,-59,198,-64,178,-40],
        [262,-65,255,20,324,-10],[294,48,229,22,212,66],
        [235,56,248,70,259,77],[207,68,170,128,119,87],
        [129,103,147,113,161,115],[80,123,8,95,0,0]
      ];
      const heart=jet?[
        [0,0],[146,-2,178,-44,219,-35],[210,-42,192,-40,186,-45],
        [229,-48,241,-82,283,-39],[291,-31,297,-13,291,-4],
        [284,-19,272,-19,264,-18],[275,18,224,54,183,19],
        [203,26,215,22,223,12],[143,13,82,4,0,0]
      ]:[
        [3,0],[1,-49,60,-95,115,-61],[85,-61,74,-36,78,-29],
        [123,-71,177,-9,259,-30],[240,18,176,3,159,50],
        [171,39,193,42,205,51],[147,55,126,100,71,69],
        [26,49,16,30,3,0]
      ];
      const core=jet?[
        [0,0],[136,-4,187,-3,257,-43],[235,-9,218,-14,208,-5],
        [217,-6,225,-3,230,1],[176,-3,120,9,0,0]
      ]:[
        [11,0],[36,-48,72,-18,104,-45],[97,-26,81,-15,74,-9],
        [106,-7,121,11,184,-10],[160,35,114,17,98,44],[62,67,26,36,11,0]
      ];
      glow(...point(173,0),162*width,main,.83);
      for(const side of [-1,1]){
        const a=side>0?.32:.77,age=wrap(tauFrame+a);
        const k=sin(PI*age)**.72;
        const u=jet?(.58+.39*age):(.13+.62*age);
        const sideWidth=jet?55+age*9:(column?90:88)*(1-.34*age);
        const [x,y]=point(u*320,side*sideWidth);
        const len=(jet?148:123)*k*intact;
        const w=(jet?51:62)*width*k;
        const tilt=jet?PI-side*.21:side*(.2-.77*age);
        inkFlame(c,age,x,y,len,(jet?side:-side)*w,tilt,[scarlet,main,amber,sun]);
      }
      shape(shell,scarlet);
      shape(shell,main,.95,jet?0:4);
      shape(heart,amber,1.03,2);
      shape(heart,sun,paint ? .79+.075*sin(t*2+seed) : 1);
      shape(core,paint?.ivory??'#fffdeb',paint ? .68+.12*cos(t*2+seed) : 1);
      // The bright, narrow ridge separates the back of the flame
      // from the leading tongue without another concentric contour.
      const ridge=jet?[[149,-39],[221,-57,236,-104,283,-62],[236,-91,218,-44,149,-39]]:
        [[39,-69],[59,-95,102,-65,153,-79],[119,-55,74,-84,39,-69]];
      shape(ridge,sun);
      if(paint){
        flameEdges(origin,base,u=>centre(u)-(jet?tail*64:0),rise*tail,intact);
        if(jet){
          // Fork the jet front into two uneven points.
          const bite=curve(v=>point(246+106*v,19+19*sin(4*v-t+seed)),
            v=>intact*er*(12+9*cos(2*t+seed))*sin(PI*v)**1.3);
          c.save();c.globalCompositeOperation='destination-out';
          band(bite,-1,1,sun);c.restore();
        }
      }
      glow(...point(109,0),86*width,amber,.46);
    }
    // Sparse curling embers pull away from alternating sides. Use the
    // same advancing tip for elemental attachments and detached sparks.
    for(let i=0;i<9;i++){
      const side=i%2?1:-1;
      const age=sustain?wrap(tauFrame+i*.382):ramp(f,i*.92,11+i*.93);
      const k=sin(PI*age)**.85*rise;
      const u=age*.92;
      const x=origin+base*u,y=centre(u);
      const edge=jet?23+75*u:(column?82:131)*(1-.49*u);
      const d=y+side*edge*k-(jet?end*68:0);
      const a=side*(.31-.94*u+.16*sin(seed+i+t));
      const length=(46+45*rand())*k;
      const w=(17+rand()*18)*k*(.71+er*.49);
      const lift=i%4===0?.6:smooth(end,.03,.55);
      inkFlame(c,age,x,d,length*lift,-side*w*lift,a,[main,amber,sun,sun]);
      emit(i,jet?x:d,jet?d:-x,angle+side*1.2,68*k);
    }
    if(paint)cinders(origin,base,centre);
    if(column&&intact>.002){
      const helix=curve(v=>[origin+intact*(26+281*v)+base*tail,
        width*(131-56*v)*cos(5.3*v+(paint?t:.25*sin(t))+seed)],
        v=>intact*(paint?9+7*sin(v*15-2*t):14)*sin(PI*v)**.64);
      band(helix,-1,1,scarlet);band(helix,-.9,.59,amber);band(helix,-.83,-.46,white);
      for(const side of [-1,1]){
        const ring=curve(v=>[origin+rise*25*cos(PI*v),side*rise*131*sin(PI*v)],v=>intact*(paint?5+4*sin(v*12-t):8)*sin(PI*v));
        band(ring,-1,1,main);band(ring,-.58,.41,sun);
      }
    }
    for(let i=0;i<28;i++){
      const offset=rand(),side=i%2?1:-1;
      const u=sustain?wrap(tauFrame+offset):ramp(f+1,offset*9,11+offset*9);
      const x=origin+base*u;
      const d=centre(u)+side*((jet?20+56*u:column?76:120-45*u)+rand()*62)-end*u*(jet?84:0);
      const k=rise*sin(PI*u)**.65*clamp((236-hypot(x,d))/38);
      const h=k*(6+rand()**3*21);
      spark(x,d,.38*sin(u*8+seed+i),h,h*.24,i%3?amber:pale);
    }
    c.restore();
  }
  function fire(){
    if(p.ink)return paintedFire();
    const jet=kind===1,column=kind===2;
    const rand=stream(12),hot=paint?.face??tint(23,56),gold=paint?.light??tint(37,68);
    const origin=jet?-221:column?-159:-135;
    const length=(jet?402:column?368:318)*(.87+.17*power);
    const angle=jet?0:-PI/2;
    c.save();c.rotate(angle);
    const grid=celField(c),{bead,n,N,step,field,light:temp}=grid;
    const head=rise*(.945+.05*cos(t+seed));
    const tail=end*.96,live=max(0,head-tail);
    function centre(u){
      const a=10*u-2*t+seed;
      const wave=(.61*sin(a)+.4*sin(1.5*a)+.26*cos(u*24-3*t))*(16+warp*51);
      return wave*(jet?.41:column?.39:1.32)*u-(jet?30*u*u:0)+flow(76*u,45)*16;
    }
    const width=u=>jet?7+71*u**1.82:column?53-12*u+8*cos(8*u-t):90*(1-u**1.24);
    if(live>0){
      for(let i=0;i<=80;i++){
        const v=i/80,u=tail+live*v;
        const shape=jet?sin(PI*v**4)**.26:column?sin(PI*v**1.33)**.4:sin(PI*v**.48)**.49;
        const flicker=1+.17*cos(22*u-3*t)+.14*sin(13*u-2*t+seed);
        const tear=er*grain(74*u,10*cos(t-u*7)+72);
        const w=(width(u)*shape+6*(1-v))*heat*(flicker-.29*tear);
        bead(origin+length*u,centre(u),w,jet?1.07:.78);
      }
    }
    // The fuel shuts off at the root first. Flames already in flight
    // retain their own position and velocity as the body breaks apart.
    const holes=[],flares=[];
    for(let i=0;i<16;i++){
      const side=i%2?1:-1,q=seed+i*2.39;
      const age=sustain?wrap(tauFrame+i*.618+seed):ramp(f+1,i*.52,11+i*.52);
      const k=sin(PI*age)**.75*(sustain?1:rise);
      const u=age*(jet?.94:column?.87:.79);
      const x=origin+length*u,y=centre(u);
      const reach=min(length*(1.15-u),90+rand()*99)*k;
      const bend=(32+rand()*58)*(jet?.06+.77*u:column?.64:1.02-.82*u)*k;
      const w=(22+29*rand())*k*(jet?.22+1.2*u:column?.7:1);
      const foot=side*width(u)*(.43+.26*cos(q))*k;
      const at=v=>{
        const a=v*(2.62+.77*sin(q+t));
        return [x+reach*(v-.063*sin(a*2)),y+foot+side*(bend*(sin(a)+.22*v)+
          (warp*26+11)*sin(q+7*v-t)*v)-end*age*(jet?64:0)];
      };
      for(let j=0;j<32;j++){
        const v=j/32;
        const rough=er*grain(54*v+26*i,45+17*sin(t-4*v));
        const size=w*(1.15-v)*sin(PI*v)**.49*(1-.57*rough);
        bead(...at(v),size,1.27,.31*side);
      }
      const [X,Y]=at(.56);
      if(i%3===1)holes.push([X,Y+side*bend*.19,er*w*(.64+1.43*end),2.21,-side*.26]);
      flares.push([at,w,side]);
      emit(i,jet?X:Y,jet?Y:-X,angle+side*.97,k*54);
    }
    for(const hole of holes)bead(...hole,true);
    // Run heat along the moving centreline. A thinner layer of hot gas
    // follows each outer tongue, including the rims of the torn openings.
    for(let i=1;i<n;i++){
      const u=clamp((i*step-256-origin)/length);
      const spine=centre(u)+sin(13*u-2*t)*width(u)*heat*.33;
      const core=1/(4+width(u)*(.48-.13*u));
      for(let j=1,k=N+i;j<n;j++,k+=N){
        const h=field[k];
        if(h<.42)continue;
        const v=j*step-256-spine;
        const burn=max(0,1-Math.abs(v)*core)*(1.05-u*.71)*heat;
        const wave=.079*sin(v*.067+u*19-3*t)+.05*cos(v*.061-27*u+4*t)-v*(jet?.004:.001);
        temp[k]=min((h-.46)*5,(h-.5)*1.12+burn+wave);
      }
    }
    grid.layers([deep,main,hot,gold,pale,white],[.21,.56,.83,1.16,1.32]);
    for(const [at,w,side] of flares){
      const tip=curve(v=>at(.66+.34*v),v=>w*.49*sin(PI*v)**.88*(1-v),20);
      band(tip,-1,1,main);
      band(tip,-.66*side,.34*side,gold);
    }
    if(paint){
      flameEdges(origin,length,centre,tail,live);
      cinders(origin,length,centre);
    }
    if(jet&&live>0){
      // The bright nozzle streak stretches into the flow, losing its
      // connection to the source as soon as the stream shuts off.
      const streak=curve(v=>{
        const u=tail+live*v*.71;
        return [origin-11*heat+length*u,centre(u)+5*sin(18*u-t)*v];
      },v=>heat*(5+11*v)*sin(PI*v)**.67);
      band(streak,-1.3,1.3,hot);band(streak,-.9,.66,white);
    }
    if(column){
      for(let i=0;i<3;i++){
        const age=wrap(tauFrame+i/3),s=sin(PI*age);
        const spiral=curve(v=>[origin+length*(tail+live*(.64*age+.38*v)),
          heat*(97-38*age)*cos(v*4.7+seed+i*2)],v=>heat*s*14*sin(v*PI)**.67);
        band(spiral,-1,1,main);band(spiral,-.68,.74,hot);band(spiral,.36,.71,white);
      }
      for(const side of [-1,1]){
        const ring=curve(v=>[origin+rise*32*cos(PI*v),side*rise*132*sin(PI*v)],v=>heat*heat*sin(PI*v)*8);
        band(ring,-1,1,main);band(ring,-.66,.4,gold);
      }
    }
    for(const v of [.39,.74]){
      const u=tail+live*v;
      glow(origin+length*u,centre(u),112*heat,main,.67);
    }
    for(let i=0;i<56;i++){
      const offset=rand(),side=i%2?1:-1;
      const u=sustain?wrap(tauFrame+offset):ramp(f+1,offset*9,11+offset*9);
      const x=origin+length*u;
      const y=centre(u)+side*(width(u)+rand()*72)*(jet?.29+.83*u:1)-end*u*(jet?75:0);
      const k=rise*sin(PI*u)**.68*clamp((235-hypot(x,y))/34);
      const h=k*(5+rand()**3*24);
      spark(x,y,.47*sin(u*8+seed+i),h,h*.26,i%3?hot:pale);
    }
    c.restore();
  }
  // Brush pressure travels along the stroke. The cutting edge stays intact
  // while pigment pulls away on the other side, leaving gaps between hairs.
  function feather(id,at,width,side,back){
    const phase=seed+id*2.37;
    const spine=curve(at,width,104),wash=[],rim=[],split=[],silk=[];
    for(let j=0;j<spine.length;j++){
      const u=j/104,[x,y,a,b]=spine[j];
      const nx=side*a,ny=side*b,q=phase+13*u-2*t;
      const dry=er*grain(96*u+13*id,54+16*sin(q*.5+phase));
      const nick=max(0,sin(2*q+1.7*cos(q)))**6;
      const edge=.84+.14*cos(q)-dry*.13;
      const base=-.82+.21*sin(q)+er*.46*nick+dry*.48;
      function put(path,d,w){
        path.push([x+nx*d,y+ny*d,nx*w,ny*w]);
      }
      put(wash,edge,edge-base);
      put(rim,edge+.02,.17*(.76+.45*sin(q))*(1-.7*dry));
      put(split,base-.15-.5*nick-.28*sin(q),max(0,.19+.17*cos(q)-dry*.42));
      put(silk,1.36+.51*sin(q*.5),max(0,.074+.1*cos(q)-dry*.15));
    }
    c.save();c.globalAlpha*=back ? .32 : .72;
    band(wash,-1,0,deep);band(wash,-.77,0,main);
    band(wash,-.43,0,light);band(rim,-1,0,white);
    band(split,-1,0,light);band(silk,-1,0,pale);
    c.restore();
    // A moving glint narrows and vanishes before it reaches the tip.
    const z=wrap(tauFrame+id*.39);
    const glint=curve(u=>{
      const [x,y]=at(.74*z+.26*u);return [x,y];
    },u=>width(.74*z+.26*u)*.13*sin(PI*u)*sin(PI*z),28);
    if(!back)band(glint,-1,1,paint.gold);
  }

  // One long, lifting gust. The lee stream crosses it and peels away.
  // Cubic handles are displaced together so no corner forms at the crest.
  function gust(){
    const phase=seed+t;
    const lift=23*sin(phase),drift=18*cos(phase);
    const paths=[
      [[-207,87],[-95,-22+lift],[74,144+drift],[176,-27+lift]],
      [[-218,-51],[-55,50+lift],[51,-147+drift],[156,-80+lift]],
      [[-212,36],[-56,98+lift],[154,14+drift],[194,-97+lift]],
      [[-146,116],[-48,126+drift],[54,42+lift],[112,64+drift]]
    ];
    for(const j of [1,3,0,2]){
      const q=seed+2.63*j,side=j===1||j===2?-1:1;
      const [a,b,d,e]=paths[j];
      const from=.97*end,to=rise;
      const point=u=>{
        const v=from+(to-from)*u,s=1-v;
        const xy=i=>s*s*s*a[i]+3*s*s*v*b[i]+3*s*v*v*d[i]+v*v*v*e[i];
        const wave=sin(6.5*v-t+q)+.33*cos(12*v-2*t+q);
        const tip=smooth(v,.57,1);
        return [xy(0)+(8+8*warp)*wave-16*tip*sin(t+q),
          xy(1)+(12+18*warp)*wave+side*(9+19*cos(t+q))*tip];
      };
      const width=u=>{
        const v=from+(to-from)*u;
        const bulge=.77+.29*cos(8*v-t+q)+.13*cos(15*v-2*t+q);
        return [16,12,28,8][j]*heat*sin(PI*u)**.77*bulge;
      };
      feather(j,point,p.ink?width:u=>width(u)*.67,side,j===3);
      const thread=curve(u=>{
        const [x,y]=point(.12+.83*u);
        return [x-14,y+side*(12+21*sin(PI*u)+6*cos(7*u-t+q))*heat];
      },u=>heat*(j===2?2.9:1.5)*sin(PI*u)**.74);
      band(thread,-1,1,j===1?paint.gold:pale);
      const v=wrap(tauFrame+.27*j);
      glow(...point(.67),85,main,.53*heat);
      emit(j,...point(.72),side*.53,56*heat);
      emit(j+4,...point(v),side*.18,47*heat*sin(PI*v));
      if(p.ink){
        // A leaf rolls as it crosses the crest. Its arcing path continues
        // beyond the strand instead of sticking to the stroke's outline.
        const [x,y]=point(v),turn=q+9*v;
        const size=(14+6*cos(q))*sin(PI*v)*heat*clamp((233-hypot(x,y))/34);
        c.save();c.translate(x,y+side*heat*(24+29*sin(6*v+q)));
        c.rotate(.63*cos(turn)-.25);c.scale(size,size*cos(turn));
        c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(-.1,-.8,1,-.14);
        c.quadraticCurveTo(.2,.74,-1,0);c.fillStyle=main;c.fill();
        poly([[-1,0],[-.12,-.37],[1,-.14],[.2,-.11]],j%2?pale:paint.gold);
        c.restore();
      }
    }
  }

  // Keep one continuous cutting edge. Only the trailing side breaks up,
  // with a second, thinner strand lifting off as the air accelerates.
  function windStroke(id,at,width,side=1,back=false){
    const q=id*4.9+seed;
    if(paint)return feather(id,at,width,side,back);
    const line=curve(at,width,100);
    const face=[],slip=[];
    line.forEach(([x,y,nx,ny],j)=>{
      const u=j/100;
      const gust=sin(11*u-2*t+q);
      const scar=er*grain(87*u+19*id,34+14*cos(5*u-t));
      const cut=clamp(.76*scar+.43*max(0,sin(27*u-3*t+q))**6);
      const d=side*(.36*cut-.12*gust);
      face.push([x+nx*d,y+ny*d,side*nx*(1-d*side),side*ny*(1-d*side)]);
      const lift=1.19+.56*gust,thin=.21*max(0,1-cut)*(.5+.5*gust);
      slip.push([x-side*lift*nx,y-side*lift*ny,nx*thin,ny*thin]);
    });
    c.save();
    if(back)c.globalAlpha*=.47;
    band(face,-1.15,1,deep);
    band(face,-.8,1,main);
    band(face,-.29,.94,light);
    band(face,.34,.97,white);
    band(slip,-1,1,pale);
    c.restore();
  }

  function paintedWind(){
    const blade=kind===0,twister=kind===2,rand=stream(86);
    const taper=u=>max(0,sin(PI*u))**.78;
    const foot=h=>(1-h)*(49+32*warp)*sin(4.8*h-2*t+seed);
    if(blade){
      // Each new blade overtakes the fading edge of the previous one.
      // On release, the thin lower point follows through after the top.
      for(let j=2;j>=0;j--){
        const age=wrap(tauFrame+j/3+.16);
        const life=sin(age*PI)**1.35*heat;
        const a=-.26+.46*(age-.5)+.11*sin(seed+j);
        const reach=(164+25*sin(PI*age))*rise;
        const at=u=>{
          const v=end*.53+u*(1-.53*end);
          const theta=-1.54+v*(2.77+.24*sin(t+j));
          const x=-209+176*age+reach*1.14*cos(theta)+98*end;
          const y=reach*sin(theta)+14*warp*sin(5*v+t+seed);
          return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)];
        };
        windStroke(j,at,u=>(31+13*sin(u*5+seed+t))*life*taper(u),-1);
        const cut=curve(u=>{
          const [x,y]=at(.1+.77*u);
          return [x+14+54*taper(u)*life,y-9];
        },u=>4*life*taper(u));
        band(cut,-1,1,light);
        for(let i=0;i<3;i++){
          const [x,y]=at(.29+i*.22);
          emit(3*j+i,x,y,a+(i-1)*.69,63*life);
          if(i===1)glow(x,y,89,main,.72*life);
        }
      }
    }else if(paint&&!twister){
      gust();
    }else if(!twister){
      // The stream and the coil share a horizontal tangent at the join.
      // In a single gust the leading point draws the curl, then the tail
      // catches up along the same path.
      for(const j of [1,2,0]){
        const q=seed+j*2.43,side=j===2?1:-1;
        const r=(j===0?64:j===1?32:41)*(1+.14*sin(q+t));
        const X=(j===0?118:j===1?42:77)+24*cos(t+q);
        const Y=(j===0?8:j===1?-87:69)+16*sin(t+q);
        const swell=(j===0?30:16)*(1+.22*cos(q+t*2));
        const at=u=>{
          const v=min(1,u/.59);
          const a=max(0,(u-.59)/.41)*(6.48+.66*cos(q+t));
          const curl=r*(1-.126*a*smooth(a,0,1.34));
          const bend=(1-v)**2*(23+54*warp)*sin(6*v-2*t+q);
          return [-217+(X+217)*v+curl*sin(a),Y+bend+side*(r-curl*cos(a))];
        };
        const from=end*.92,to=rise;
        const point=u=>at(from+(to-from)*u);
        windStroke(j,point,u=>{
          const v=from+(to-from)*u;
          return swell*heat*taper(u)*(.78+.29*sin(10*v-2*t+q))*(1-.69*smooth(v,.5,1));
        },side);
        const wisp=curve(u=>{
          const [x,y]=point(.55*u);
          return [x-8,y-side*(swell+13)*taper(u)*(1-end)];
        },u=>3*heat*taper(u));
        band(wisp,-1,1,j?pale:main);
        const v=wrap(tauFrame+.27*j);
        glow(...point(.62),r*1.47,main,.55*heat);
        emit(j,...point(.63),side*.53,56*heat);
        emit(j+3,...point(v),side*.18,47*heat*taper(v));
      }
    }else{
      // Open ascending helix. The far side shows through the gaps between
      // turns. The last turn unwinds upwards after the foot leaves the ground.
      const helix=(h,a)=>{
        const radius=21+158*h**1.63;
        const y=179-318*h;
        return [foot(h)+radius*cos(a),y+radius*.31*sin(a)+warp*14*cos(2*a-t+h*7)];
      };
      for(const back of [true,false]){
        for(let j=0;j<5;j++){
          const v=wrap(tauFrame+j/5);
          const k=smooth(v,0,.14)*(1-smooth(v,.84,1))*heat;
          const h=end*.79+(1-end*.79)*rise*v;
          const at=u=>helix(clamp(h+(u-.5)*.186),PI*(u+(back?1:0)));
          windStroke(j+6,at,u=>(14+15*h)*k*taper(u),-1,back);
          if(!back){
            const edge=curve(u=>helix(clamp(h-.037+(u-.5)*.186),PI*u),u=>3*k*taper(u));
            band(edge,-1,1,pale);
            emit(j,...at(.24),PI-.42,62*k);
          }
        }
      }
      for(let i=0;i<2;i++){
        const turn=paint?3.6+.5*sin(t+i):4.94;
        const at=u=>helix((.98-.077*i)*rise,seed+2*t+i*PI+turn*u);
        if(paint){
          // Each rim opens at a different angle as the vortex sheds air.
          feather(12+i,at,u=>heat*(i?9:18)*taper(u),-1,false);
        }else{
          const top=curve(at,u=>heat*(i?8:15)*taper(u),80);
          band(top,-1,1,main);band(top,-.35,.72,white);
        }
        const root=curve(u=>{
          const a=3.81*u+2*t+i*PI,h=u*u*.15*rise;
          const r=12+(1-u)**2*(67+17*i);
          return [foot(h)+r*cos(a),175-318*h+.19*r*sin(a)];
        },u=>heat*(1-end)*9*taper(u));
        band(root,-1,1,main);band(root,-.51,.22,paint?pale:white);
      }
    }
    // The two faces of each leaf exchange the light as it rolls over.
    for(let i=0;i<23;i++){
      const v=wrap(tauFrame+rand()),q=rand()*tau;
      const u=v*rise+end*(1-v),turn=q+tau*u*2;
      const a=q+u*8;
      const x=twister?foot(u)+(56+157*u)*cos(a):411*(u-.5);
      const y=twister?175-329*u+39*sin(a):(rand()-.5)*277+(20+warp*26)*sin(6*u+q);
      const k=taper(v)*heat*clamp((232-hypot(x,y))/32);
      const size=(8+12*rand())*k;
      if(i>8||blade){
        spark(x,y,twister?-.65*sin(a):-.13,2*size,size*.11,i%2?main:pale);
      }else{
        c.save();c.translate(x,y);c.rotate(.49*cos(6*u+q)+.4*sin(turn));
        c.scale(size,size*cos(turn));
        c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(-.26,-.84,1,-.17);
        c.quadraticCurveTo(.14,.72,-1,0);c.fillStyle=main;c.fill();
        poly([[-1,0],[.1,-.34],[1,-.17]],paint?.gold??light);c.restore();
      }
    }
  }
  function wind(){
    const rand=stream(36);
    // Torn edges move along the stroke. The shorter highlight is drawn
    // against its leading side and stays thin on tight turns.
    function sweep(id,at,width,k,bright=true){
      const q=id*13+seed;
      if(paint)return feather(id,at,u=>heat*k*width(u),-1,!bright);
      const line=curve(at,u=>{
        const holes=grain(u*97+id*7,56+15*cos(t-5*u));
        const breeze=1+.13*sin(19*u-2*t+q)+.09*cos(27*u-3*t-q);
        return heat*k*width(u)*max(0,breeze-er*holes*.91);
      },74);
      c.save();c.globalAlpha*=bright?.94:.46;
      band(line,-1.03,1.03,deep);
      band(line,-.82,1,main);
      band(line,-.62,.32,pale);
      band(line,-.42,-.19,white);c.restore();
    }
    const taper=u=>sin(PI*u)**.76;
    if(kind===0){
      // Three offset cutting fronts, each accelerating into its own arc.
      for(let j=0;j<3;j++){
        const z=wrap(tauFrame+j/3);
        const a=(j-1)*.29-.32+.17*sin(t+j);
        const reach=(183-j*18)*rise;
        const at=u=>{
          const angle=(u-.5)*(2.43+.35*sin(t+j));
          const x=-99-j*36+reach*1.37*cos(angle)+71*end+34*(z-.5);
          const y=reach*sin(angle)+flow(90*u,39*j)*27;
          return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)];
        };
        const width=u=>taper(u)*(1+.57*cos(4*u+t+j*2));
        const pulse=sin(PI*z)**.65;
        sweep(j,at,width,(41-j*7)*pulse);
        for(let m=0;m<2;m++){
          const arc=u=>{
            const [x,y]=at(u*.86+.12*m);
            return [x+22-55*m+17*sin(4*u+seed+t),y-7];
          };
          sweep(5*j+m,arc,taper,(m?4:7)*pulse,m===0);
        }
        for(let i=0;i<3;i++){
          const [x,y]=at(.25+.23*i);
          emit(3*j+i,x,y,a+(i-1)*.66,61*heat*pulse);
        }
        glow(...at(.46),89*heat,main,.48*pulse);
      }
    }else if(kind===1&&paint){
      gust();
    }else if(kind===1){
      // Broad streams bend past one another. Their leading ends roll
      // back into vortices of opposite handedness.
      for(let j=0;j<5;j++){
        const side=j%2?1:-1;
        const z=wrap(tauFrame+.41*j);
        const q=seed+j*3.8;
        const y=(j-2)*47+17*sin(q+t);
        const r=j===2?66:31+9*cos(t+q);
        const X=rise*(314+42*cos(t+q))-181+end*48;
        function at(u){
          const v=min(1,u/.65);
          const a=max(0,(u-.65)/.35)*(5.3+.56*sin(t+q));
          const curl=r*(1-a*.137)*rise;
          const x=-183+(X+183)*v+curl*sin(a);
          const bend=sin(v*5.1+t+q)*(1-v)*(36+warp*44);
          const Y=y+side*(r*rise-curl*cos(a))+bend+flow(u*66,j*27)*15;
          return [x,Y];
        }
        const width=u=>taper(u)*(.37+.75*sin(PI*min(1,u*1.2))**2);
        sweep(j,at,width,j===2?27:13+4*sin(q+t),j!==3);
        for(let i=0;i<2;i++){
          const offset=i?1:-1;
          const trail=u=>{
            const [x,y]=at(u*.61);
            return [x-14+11*cos(u*6-t+q),y+offset*(j===2?32:19)*(.6+.5*sin(4*u-t))];
          };
          sweep(j*7+i,trail,taper,4);
        }
        const [x,Y]=at(.735);
        emit(j,x,Y,side*.78,52*heat);
        emit(10+j,...at(.32),side*1.31,41*heat);
        glow(...at(.59),r*1.4,main,.38);
        const [px,py]=at(z*.72);
        spark(px,py,0,37*heat*sin(PI*z),3*heat,white);
      }
    }else{
      // Descending helical bands narrow towards a wandering ground
      // contact. Turn the back faces translucent for an open funnel.
      const point=(h,a)=>{
        const radius=(26+142*h*h)*(1+.055*cos(3*a+t))*rise;
        const bend=(sin(h*6-2*t+seed)*(22+warp*42)+flow(h*91,5)*43)*(1-h);
        return [bend+radius*cos(a),173-318*h*rise+radius*.27*sin(a)];
      };
      for(const back of [true,false]){
        for(let j=-1;j<7;j++){
          const z=wrap(tauFrame+j*.131),k=sin(PI*z)**.48;
          const at=u=>{
            const h=.01+.945*z+(u-.5)*.16;
            const a=PI*(u+(back?1:0));
            return point(h,a);
          };
          sweep(j+10,at,taper,k*(17+17*z),!back);
          sweep(j+7,u=>{
            const [x,y]=at(u);
            return [x*1.06,y-18];
          },taper,k*5,!back);
          if(!back)emit(j+2,...at(j%2?.07:.93),j%2?-.57:PI+.57,55*k*heat);
        }
      }
      for(let j=0;j<3;j++){
        const at=u=>point(.94-.085*j+.033*cos(6*u-t),u*4.9+t*2+j*2);
        sweep(20+j,at,taper,j?10:20,j!==2);
      }
      glow(...point(.15,1),87*heat,main,.62);
    }
    // Narrow leaves make the direction and speed of the air legible.
    for(let i=0;i<43;i++){
      const u=wrap(tauFrame+rand()),h=sin(PI*u)**.7*heat;
      const q=rand()*tau;
      let x=399*(u-.5),y=(rand()-.5)*275+32*sin(5*u+q+t),a=.46*cos(5*u+q+t);
      if(kind===2){
        const theta=3*t+q;
        x=(64+144*u)*cos(theta);y=176-333*u+31*sin(theta);a=-.6*sin(theta);
      }
      const k=h*clamp((235-hypot(x,y))/36);
      const size=(4+18*rand())*k;
      spark(x,y,a,size,size*(i%4?.085:.32),i%3?main:white);
    }
  }
  // Shed material at fixed points of flight. Once detached, a sliver
  // follows the local tangent instead of turning with the projectile.
  function slipstream(path,clock,j){
    if(!er)return;
    const rand=stream(216+j),wide=kind===0,count=kind===2?14:27;
    for(let i=0;i<count;i++){
      const q=(i+rand())*.96/count,side=i%2?1:-1;
      const age=ramp(clock-q,0,.27+rand()*.39);
      const length=(wide?52:37)*(.63+.87*rand()),spread=(wide?78:kind===1?51:34)*(.55+.7*rand());
      if(age<=0||age>=1)continue;
      const [x,y]=path(q),[X,Y]=path(q+.001),a=atan2(Y-y,X-x);
      const k=sin(PI*age)**.73*er*(1.39-.69*grain(q*139,side*23));
      const h=side*spread*(.34+.85*age),l=length*k*(1.42-age);
      const w=k*(wide?10:6)*(1-.8*age);
      c.save();c.translate(x,y);c.rotate(a);c.translate(-length*age,h);
      c.rotate(side*(.14+.29*age+warp*.23*sin(8*q+j)));
      poly([[-l,0],[-.2*l,-w],[.37*l,-.12*w],[.18*l,.17*w],[.56*l,0],[-.15*l,.78*w]],main);
      poly([[-.75*l,0],[-.17*l,-.62*w],[.33*l,0],[-.16*l,.2*w]],age<.48?white:paint.gold);
      c.restore();
    }
  }

  // The point of maximum pressure stays just in front of the nose.
  // Stretch the lip sideways as the incoming velocity is lost on impact.
  function bow(nose,r,hit){
    const squash=smooth(hit,0,1.3);
    for(const side of [-1,1]){
      const line=curve(v=>{
        const a=v*1.94;
        const x=nose+9-r*(kind===1?3.3*v:1.13*(1-cos(a)));
        return [x,side*r*(1+1.11*squash)*(sin(a)+.26*v)];
      },v=>r*.087*sin(PI*v)**.74*(1.28-v*.76));
      band(line,-1.44,1.44,paint.shadow);
      band(line,-1,1,paint.gold);
      band(line,-.62,.24,white);
    }
    spark(nose-3,0,0,r*.54,r*.11,white);
  }

  // Tears open at the trailing end and travel with the fading wake.
  function tornWake(v,q,hit){
    const scar=grain(q*167,33+16*sin(9*q-t));
    const cut=er*(1-smooth(v,.24,.92))*(1.4+smooth(hit,0,3));
    return 1-clamp(cut*(scar+.36*cos(43*q-2*t)));
  }

  function paintedMissile(){
    const fireball=kind===0,lance=kind===1,seeking=kind===2;
    const rim=paint?.shadow??tint(-34,48),amber=paint?.gold??tint(8,60);
    const duration=fireball?12:lance?10.7:11;
    const start=paint?-183:seeking?-139:-142,target=fireball?182:lance?169:154;
    const progress=v=>v*(1+(lance?.57:fireball?.38:.21)*(1-v));

    // The bullet leaves pressure waves behind at two fixed crossings.
    // Each wave grows outward even after the point is far downrange.
    function shock(crossing){
      const x=start+(target-start)*progress(crossing/duration);
      const u=ramp(f+.76-crossing,0,6.7);
      if(!u||u>=1)return;
      const k=sin(PI*u)**.68,r=30+98*(1-(1-u)**2);
      for(const side of [-1,1]){
        const ring=curve(v=>{
          const a=(v-.5)*PI;
          return [x+side*r*.32*cos(a),r*sin(a)];
        },v=>sin(PI*v)**.7*k*(side>0?9:4));
        band(ring,-1,1,paint&&side<0?deep:main);
        band(ring,-.54,.42,paint&&side<0?light:white);
        const echo=ring.map(([X,Y,nx,ny])=>[X-13*k,Y*1.08,nx*.21,ny*.21]);
        band(echo,-1,1,light);
      }
    }

    function head(k,j){
      c.scale(k,k);
      if(fireball){
        // The leading edge stays round. Two flickering cuts in its wake
        // carry the shape of the fireball back into the flame.
        const coats=paint?[[.83,light],[.67,amber],[.41,white]]:[[.83,amber],[.67,light],[.54,white]];
        for(const [scale,color] of [[1.08,rim],[1,main],...coats]){
          const flick=14*sin(3*t+seed+scale*4);
          c.save();c.scale(scale,scale);
          c.beginPath();c.moveTo(59,0);
          c.bezierCurveTo(55,-54,-12,-78,-72,-43+flick);
          c.lineTo(-46,-42);c.quadraticCurveTo(-59,-19,-103,-22);
          c.lineTo(-72,-11);c.lineTo(-113,6+flick);
          c.quadraticCurveTo(-64,3,-49,29);
          c.lineTo(-92,38);c.bezierCurveTo(-48,26,32,99,59,0);
          c.fillStyle=color;c.fill();c.restore();
        }
        const brow=curve(u=>{
          const a=3.3*u-1.86;return [65*cos(a),64*sin(a)];
        },u=>4*sin(u*PI));
        band(brow,-1,1,pale);
      }else if(lance){
        // The origin is the actual point of the spear.
        poly([[0,0],[-107,-36],[-89,-16],[-204,0],[-89,16],[-107,36]],rim);
        poly([[0,0],[-98,-29],[-81,-12],[-184,0],[-81,12],[-98,29]],main);
        poly([[0,0],[-88,-20],[-67,-8],[-171,0],[-66,4]],white);
        poly([[0,0],[-69,8],[-92,23]],light);
        spark(-73,0,PI/2,59,6,white);
      }else{
        const l=65+9*cos(2*t+j);
        for(const [scale,color] of [[1.09,rim],[1,main],[.72,light],[.5,white]]){
          c.save();c.scale(scale,scale);
          c.beginPath();c.moveTo(35,0);
          c.quadraticCurveTo(-4,-47,-l,-23);
          c.quadraticCurveTo(-33,-20,-l*1.44,1);
          c.bezierCurveTo(-24,-4,-53,56,35,0);
          c.fillStyle=color;c.fill();c.restore();
        }
        spark(10,0,0,49,7,white);
      }
      glow(lance?-63:0,0,fireball?115:88,main,.86);
    }

    function contact(x,y,hit,j,heading){
      const rand=stream(131+j);
      const u=ramp(hit,0,seeking?5.8:lance?9.4:8.2),burst=1-(1-u)**3;
      const hot=1-smooth(hit,.45,seeking?2.4:3.1);
      const size=seeking?.74:1;
      c.save();c.translate(x,y);c.scale(size,size);
      for(let i=0;i<23;i++){
        const a=i*tau/23+rand()*.37;
        const R=(51+94*rand())*burst;
        const X=cos(a)*R,Y=sin(a)*R+u*u*28;
        const k=(1-u)*clamp((235-hypot(x+X*size,y+Y*size))/34);
        const length=(14+53*rand())*k;
        spark(X,Y,a+u*.61,length,8*k,main);
        spark(X,Y,a+u*.61,length*.72,4*k,pale);
      }
      if(hot){
        const rays=fireball?7:4;
        c.rotate(heading+(seeking?.66:0));
        glow(0,0,124,main,hot);
        for(const [scale,color] of [[1,rim],[.92,main],[.72,white]]){
          const pts=[];
          for(let i=0;i<rays;i++){
            const a=i*tau/rays+.12*sin(seed+i);
            const L=hot*scale*(i%2?103:fireball?71:57);
            const w=(fireball?39:29)*hot*scale**2;
            pts.push([L*cos(a),L*sin(a)],[w*cos(a+PI/rays),w*sin(a+PI/rays)]);
          }
          poly(pts,color);
        }
      }
      c.restore();
    }

    if(lance){
      shock(2.13);
      shock(4.94);
    }
    for(let j=seeking?2:0;j>=0;j--){
      const age=f+.76-j*1.5;
      if(age<=0)continue;
      const u=clamp(age/duration),hit=max(0,age-duration);
      const launch=smooth(age,0,seeking?2.25:3.45);
      const k=launch*(j?.8:1),charge=k*(1-smooth(hit,0,1.55));
      // Noise on the trajectory is locked to flight time, so earlier
      // positions don't wobble when the head moves to the next frame.
      const at=v=>{
        const x=start+(target-start)*progress(v);
        const arc=sin(PI*v);
        const bow=[-1,.99,.11][j];
        const y=seeking?([-29,32,0][j]*(1-v)+bow*(107+67*warp)*arc+20*sin(2*PI*v+j)*arc):
          fireball?-37*arc:0;
        const bend=warp*(noise('17_NR',49*v+34*seed,31*j)-.5);
        return [x,y+(lance?0:bend*19*arc)];
      };
      const angle=v=>{
        const [x,y]=at(v),[X,Y]=at(v-.001);
        return atan2(y-Y,x-X);
      };
      const [x,y]=at(u),heading=angle(u);
      // Sample a fixed span of flight time behind the head. The rear end
      // catches up on the original bend after the projectile has struck.
      const tail=clamp((age-(seeking?6.4:8.8))/duration);
      const trail=k*(1-smooth(hit,.2,5.1));
      if(trail>.002&&u>tail){
        const width=fireball?47:lance?13:18;
        const path=v=>at(tail+(u-tail)*v);
        const wake=curve(path,v=>{
          const q=tail+(u-tail)*v;
          const chip=er*grain(157*q+31*j,37+13*sin(6*q-t));
          const taper=(1-smooth(v,lance?.62:.81,1))*(paint?tornWake(v,q,hit):1);
          return width*trail*v**.71*taper*(1-.83*chip*(1-v))*(1+.13*sin(26*q-3*t));
        },80);
        for(const side of [-1,1]){
          const phase=seed+side*2+j;
          for(let i=0;i<(fireball?3:1);i++){
            const from=i*.16,to=1-i*.09;
            const strand=curve(z=>{
              const v=from+(to-from)*z,q=tail+(u-tail)*v;
              const [px,py]=at(q);
              const a=angle(q);
              const wave=sin(12*q-2*t+phase+i*4)+.6*cos(19*q-3*t+i);
              const h=width*(.82+i*.39)+(fireball?29:9)*warp*wave;
              const d=side*trail*h*(1-v**3);
              return [px-sin(a)*d,py+cos(a)*d];
            },z=>{
              const cut=clamp(er*grain(127*z,43*side+17*i));
              const intact=paint?tornWake(z,tail+(u-tail)*z,hit):1;
              return trail*(fireball?17:4)*sin(PI*z)**.74*(1-cut*.86)*intact;
            });
            band(strand,-1.3,1.3,rim);band(strand,-.9,.96,main);
            band(strand,-.47,.41,light);
          }
        }
        band(wake,-1.1,1.1,rim);band(wake,-.94,.94,main);
        band(wake,-.64,.7,light);band(wake,-.32,.27,paint?paint.gold:white);
        const rand=stream(93+j);
        for(let i=0;i<(seeking?9:22);i++){
          const q=rand(),life=ramp(u-q,0,.49);
          const [px,py]=at(q),a=angle(q);
          const h=(rand()-.5)*(fireball?184:113)*Math.sqrt(life);
          const w=(2+rand()*5)*trail*sin(PI*life);
          spark(px-h*sin(a),py+h*cos(a),a,w*(3+rand()*4),w,i%3?main:pale);
        }
      }
      if(paint)slipstream(at,age/duration,j);
      if(charge>.001){
        // Anchor the nose to the trajectory even during the impact squash.
        const nose=(fireball?59:seeking?35:0)*charge;
        const cx=x-nose*cos(heading),cy=y-nose*sin(heading);
        c.save();c.translate(cx,cy);c.rotate(heading);head(charge,j);
        if(paint)bow(fireball?59:seeking?35:0,fireball?61:seeking?29:24,hit);
        c.restore();
        for(let i=0;i<5;i++){
          const a=heading+PI+.66*(i-2);
          const r=(seeking?23:45)*charge;
          emit(5*j+i,cx+r*cos(a),cy+r*sin(a),a,charge*(seeking?43:69));
        }
      }
      if(hit>0)contact(x,y,hit,j,heading);
    }
  }
  function missile(){
    const orb=kind===0,seeking=kind===2;
    const rand=stream(54),tip=paint?.gold??tint(13,69),rim=paint?.shadow??tint(-38,50);
    const count=seeking?3:1;
    // The head and every trail sample use the same flight function.
    // A delayed second pair takes different arcs to the same target.
    for(let j=count-1;j>=0;j--){
      const age=f-j*1.46;
      if(age<0)continue;
      const duration=seeking?11.2:orb?12.5:11.6;
      const clock=(age+.65)/duration;
      const u=clamp(clock)*(1+.31*(1-clamp(clock))),hit=max(0,age+.65-duration);
      const side=j===2?-1:1;
      const lift=(103+71*warp)*side*(j?.83:1);
      const x0=seeking?-162:-191,x1=seeking?143:137;
      function path(v){
        const x=x0+(x1-x0)*v;
        const y=seeking?((j===0?80:j===1?-64:14)*(1-v)-lift*sin(PI*v)*(j?1:sin(PI*v*1.52))):
          (orb?-38:4)*sin(PI*v);
        const bend=paint?warp*(noise('17_NR',46*v+34*seed,29*j)-.5):flow(46*v,29*j);
        return [x,y+bend*22*sin(PI*v)];
      }
      const [x,y]=path(u),[X,Y]=path(u-.001);
      const heading=atan2(y-Y,x-X);
      const charge=smooth(age+.81,0,2.9);
      const k=charge*(1-smooth(hit,0,2.2))*(j?.68:1);
      const radius=(orb?54:seeking?31:24)*k;
      const from=clamp(clock-(seeking?.56:.83));
      const span=u-from;
      if(span>0){
        const fade=charge*(1-smooth(hit,0,4.6))*(j?.69:1);
        const length=orb?51:seeking?24:22;
        for(let m=-2;m<=2;m++){
          const trail=curve(v=>{
            const q=from+span*v;
            const [px,py]=path(q);
            const a=16*q-t*3+m*5+seed;
            const shear=warp*(10*sin(a)+7*cos(q*8-t+m));
            return [px,py+(shear+m*(orb?28:seeking?13:16))*(1-v**2)*fade];
          },v=>{
            const q=from+span*v;
            const holes=er*grain(q*129+m*23,40+sin(t+v*6)*17);
            const profile=m?sin(v*PI)**.85:v**.72;
            const intact=paint?tornWake(v,q,hit):1;
            return fade*profile*length*(m?.26:1)*max(0,1+.17*sin(q*31-t*3+m)-holes*(1.1-v*.76))*intact;
          });
          band(trail,-1.28,1.28,deep);band(trail,-1.14,1.14,rim);band(trail,-.83,.83,main);
          band(trail,-.65,.63,light);
          if(!m)band(trail,-.33,.33,pale);
        }
        for(let i=0;i<36;i++){
          const v=rand(),[px,py]=path(from+span*v);
          const size=fade*sin(PI*v)*(.44+rand()**2);
          const offset=(rand()-.5)*(orb?153:102)*charge;
          spark(px,py+offset,heading*.32+offset*.003,size*(9+rand()*24),size*2.9,i%3?main:white);
        }
      }
      if(paint)slipstream(path,clock,j);
      if(k>.01){
        c.save();c.translate(x,y);c.rotate(heading);c.scale(k,k);
        if(orb||seeking){
          const h=orb?54:31;
          for(let i=0;i<7;i++){
            const a=i*2.4+seed;
            const d=i%2?1:-1;
            const arc=curve(v=>{
              const q=a+v*6-3*t;
              return [h*(.54-v*(1.26+.76*sin(a)**2)),d*h*(.46+sin(v*PI)*.54+.26*cos(q)*v)];
            },v=>h*.34*sin(v*PI)**.78*(.87+.32*cos(a+8*v-3*t)));
            band(arc,-1,1,rim);band(arc,-.72,.53,main);band(arc,-.33,.3,tip);
          }
          for(const [size,color] of [[1.07,deep],[1,rim],[.88,main],[.75,tip],[.53,white]]){
            const pts=[];
            for(let i=0;i<56;i++){
              const a=tau*i/56,s=size*h*(1+warp*.1*cos(4*a-t));
              pts.push([cos(a)*s-max(0,-cos(a))**5*h*(orb?1.42:.73),sin(a)*s]);
            }
            poly(pts,color);
          }
          glow(0,0,h*1.93,main,.97);
        }else{
          // Two counter-moving pressure rings frame a long faceted point.
          for(let i=0;i<2;i++){
            const z=wrap(clock*2+i*.5);
            const ring=curve(v=>{
              const a=v*5.73+2*t+i*PI;
              return [-49*z+cos(a)*(10+18*z),sin(a)*(31+76*z)];
            },v=>sin(PI*z)*sin(PI*v)**.65*11);
            band(ring,-1,1,main);band(ring,-.67,.36,white);
          }
          poly([[-180,0],[-19,-32],[85,0],[-19,32]],rim);
          poly([[-158,0],[-18,-27],[82,0],[-18,27]],main);
          poly([[-138,0],[-18,-17],[82,0],[-18,8]],white);
          poly([[-19,17],[82,0],[-13,25]],light);
          spark(-10,0,PI/2,63,5,white);
          glow(0,0,112,main,.95);
        }
        if(paint)bow(orb?54:seeking?31:85,orb?55:seeking?32:25,hit);
        c.restore();
        for(let i=0;i<5;i++){
          const a=heading+.96+i*1.09;
          emit(10*j+i,x+radius*cos(a),y+radius*sin(a),a,(seeking?38:56)*k);
        }
      }
      if(hit>0){
        const burst=clamp(hit/8.8),spread=1-(1-burst)**3;
        const fade=(1-burst)**1.5;
        for(let i=0;i<31;i++){
          const a=rand()*tau;
          const d=(41+rand()*95)*spread;
          const px=x+d*cos(a),py=y+d*sin(a)+19*burst*burst;
          const size=fade*clamp((230-hypot(px,py))/27)*(rand()**2+.2);
          spark(px,py,a,size*44,size*6,i%2?pale:main);
        }
        glow(x,y,104*fade,light,1.26*fade);
      }
    }
  }
  c.rotate(p.angle*PI/180);
  const scale=.81+.2*power;
  c.scale(scale,scale);
  if(p.type===10)fire();
  else if(p.type===11&&p.ink)paintedWind();
  else if(p.type===11)wind();
  else if(p.ink)paintedMissile();
  else missile();
  for(const args of tips)element.emit(...args);
}
