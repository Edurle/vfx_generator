// All three effects trace moving curves. Each step samples the same
// trajectory at a different age, so seeking never needs a previous frame.
function drawMotion(c,p,f,{random,noise,clamp,frames,sustain,element}){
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
  const deep=tint(-25,40),main=p.color,light=tint(20,66),pale=tint(26,88),white='#fff';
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
  // Separate drawings for the burning mass, its golden face and the
  // white-hot core. All control points bend with the same moving flow.
  function paintedFire(){
    const jet=kind===1,column=kind===2,angle=jet?0:-PI/2;
    const origin=jet?-220:column?-161:-144,span=jet?402:column?366:323;
    const base=span*(.9+.13*power);
    const rand=stream(12),scarlet=tint(-17,48),amber=tint(16,56),sun=tint(33,70);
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
      shape(heart,sun);
      shape(core,'#fffdeb');
      // The bright, narrow ridge separates the back of the flame
      // from the leading tongue without another concentric contour.
      const ridge=jet?[[149,-39],[221,-57,236,-104,283,-62],[236,-91,218,-44,149,-39]]:
        [[39,-69],[59,-95,102,-65,153,-79],[119,-55,74,-84,39,-69]];
      shape(ridge,sun);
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
    if(column&&intact>.002){
      const helix=curve(v=>[origin+intact*(26+281*v)+base*tail,
        width*(131-56*v)*cos(5.3*v+.25*sin(t)+seed)],v=>intact*14*sin(PI*v)**.64);
      band(helix,-1,1,scarlet);band(helix,-.9,.59,amber);band(helix,-.83,-.46,white);
      for(const side of [-1,1]){
        const ring=curve(v=>[origin+rise*25*cos(PI*v),side*rise*131*sin(PI*v)],v=>intact*8*sin(PI*v));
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
    const rand=stream(12),hot=tint(23,56),gold=tint(37,68);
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
  function wind(){
    const rand=stream(36);
    // Torn edges move along the stroke. The shorter highlight is drawn
    // against its leading side and stays thin on tight turns.
    function sweep(id,at,width,k,bright=true){
      const q=id*13+seed;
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
  function missile(){
    const orb=kind===0,seeking=kind===2;
    const rand=stream(54),tip=tint(13,69),rim=tint(-38,50);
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
        return [x,y+flow(46*v,29*j)*22*sin(PI*v)];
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
            return fade*profile*length*(m?.26:1)*max(0,1+.17*sin(q*31-t*3+m)-holes*(1.1-v*.76));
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
  else if(p.type===11)wind();
  else missile();
  for(const args of tips)element.emit(...args);
}
