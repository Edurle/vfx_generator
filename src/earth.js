// Earth, foliage and healing. Geometry is evaluated at the requested frame,
// with separate random streams for the silhouette and secondary particles.
function drawEarth(c,p,f,{random,noise,clamp,polar,frames,sustain,element}){
  const {PI,abs,sin,cos,atan2,hypot,min,max,sqrt}=Math,tau=2*PI;
  const t=tau*f/frames,shape=p.shape,power=p.force/100,warp=p.warp/100,er=p.erosion/100;
  const stream=i=>random(24989*p.seed+5171*i+87*p.type);
  const phase=stream(0)()*tau;
  const wrap=x=>x-Math.floor(x);
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  function ease(x,a,b){
    const u=ramp(x,a,b);return u*u*(3-2*u);
  }
  const grow=sustain?1:ease(f,-1,5),fade=sustain?1:ease(f,19,9),life=grow*fade;
  const grain=(x,y)=>noise(p.texture?'36R':'34R',x+phase*37,y)*(p.texture?1.28:1.65);
  const flow=(x,y)=>warp*(noise('17_NR',x+phase*32+9*cos(t),y+9*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const hi=max(r,g,b),d=hi-min(r,g,b);
  const hue=d?60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d):0;
  const tint=(offset,value,sat=100)=>'hsl('+(hue+offset)+' '+min(sat,d*235)+'% '+value+'%)';
  const rock=p.type===16,dir=rock?1:-1;
  const main=p.color,white='#fff',ink=tint(-dir*28,12,39),deep=tint(-dir*17,26,66);
  const shade=tint(-dir*11,40,78),light=tint(dir*17,69),pale=tint(dir*29,88);
  c.rotate(p.angle*PI/180);
  const scale=.8+.24*power;
  c.scale(scale,scale);
  function fill(color,alpha=1){
    const base=c.globalAlpha;
    c.globalAlpha*=clamp(alpha);c.fillStyle=color;c.closePath();c.fill();c.globalAlpha=base;
  }
  function poly(pts,color,alpha){
    c.beginPath();for(const point of pts)c.lineTo(...point);
    fill(color,alpha);
  }
  function halo(x,y,r,color,k=1){
    if(r<1||k<=0||!p.glow)return;
    c.save();c.globalCompositeOperation='lighter';
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    c.beginPath();c.arc(x,y,r,0,tau);fill(grad,p.glow*.01*k);c.restore();
  }
  function star(x,y,h,w=h*.68,color=white){
    if(h<.2)return;
    const a=min(h,w)*.18;
    poly([[x,y-h],[x+a,y-a],[x+w,y],[x+a,y+a],[x,y+h],[x-a,y+a],[x-w,y],[x-a,y-a]],color);
  }
  // Sample the normal once so highlight bands stay locked to a bending stroke.
  function stroke(at,width,n=50){
    const path=Array.from({length:n+1},(_,i)=>at(i/n));
    return path.map(([x,y],i)=>{
      const [X,Y]=path[min(i+1,n)],[A,B]=path[max(0,i-1)];
      const k=width(i/n)/max(.001,hypot(X-A,Y-B));
      return [x,y,(B-Y)*k,(X-A)*k];
    });
  }
  function band(path,lo,hi,color,alpha=1){
    c.beginPath();
    for(const [x,y,u,v] of path)c.lineTo(x+lo*u,y+lo*v);
    for(let i=path.length-1;i>=0;i--){
      const [x,y,u,v]=path[i];c.lineTo(x+hi*u,y+hi*v);
    }
    fill(color,alpha);
  }
  function arc(x,y,rx,ry,a,span,w,color,alpha=1){
    const path=stroke(u=>[x+rx*cos(a+span*u),y+ry*sin(a+span*u)],u=>w*sin(PI*u)**.7);
    band(path,-1,1,color,alpha);
  }
  function stone(x,y,w,h,angle,id,hot){
    if(min(w,h)<.4)return;
    const rand=stream(510+id);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
    const a=[-.92,-.28],b=[-.39,-.84],top=[.47,-1+rand()*.46];
    const side=[1,.03],foot=[.33,.92],left=[-.74,.65],ridge=[.06,-.33+rand()*.3];
    poly([a,b,top,side,foot,left],ink);
    poly([a,ridge,foot,left],deep);
    poly([top,side,foot,ridge],shade);
    poly([a,b,top,ridge],main);
    poly([ridge,top,side],main,.46);
    poly([a,b,top,[0,-.65]],hot?white:light);
    poly([ridge,foot,[.46,.74]],hot?light:main);
    c.restore();
  }
  function rocks(){
    const fissure=shape===0,spires=shape===1;
    const ground=fissure?16:spires?130:76;
    const rise=1-(1-ramp(f+1,0,6))**2;
    const impact=ease(f,0,4)*ease(f,10,5);
    const rand=stream(1);
    // Draw the cracks in a flattened ground plane. Each fork inherits the
    // current front of its parent, so no segment appears ahead of the impact.
    c.save();c.translate(0,ground);c.scale(1,fissure?.61:.24);
    halo(0,0,186,main,impact);
    const span=rise*(fissure?216:183);
    if(fissure){
      const slabs=stream(91);
      for(let i=0;i<13;i++){
        const a=i*tau/13+phase,r=(114+slabs()*98)*grow;
        const base=(37+slabs()*46)*grow;
        const face=[polar(a,base),polar(a+.08,r*.92),polar(a+.32,r),polar(a+.46,base*1.3)];
        poly(face,deep,fade*.8);
        poly([face[0],face[1],polar(a+.2,r*.76),face[3]],shade,fade*.71);
        poly([face[0],polar(a+.05,base+16),face[3]],light,fade);
      }
    }
    for(let i=0;i<11;i++){
      const a=tau*(i+.38*rand())/11+phase;
      c.save();c.rotate(a);
      const L=(.73+.31*rand())*span;
      const pts=Array.from({length:8},(_,j)=>[L*j/7,(rand()-.5)*j*(5+warp*12)]);
      const width=(fissure?29:13)*life;
      const split=stroke(u=>pts[Math.round(7*u)],u=>width*(1-u)**.7,7);
      band(split,-1,1,ink);band(split,-.68,.64,deep);
      band(split,-.28,.43,main);band(split,-.04,.23,pale,fade);
      if(fissure){
        const [x,y]=pts[4];
        poly([[x,y-6*life],[x+19*life,y-28*life],[x+56*life,y-46*life],[x+21*life,y-18*life],[x,y+6*life]],shade);
        if(i%2)element?.emit(i,x,y,0,52*life);
      }
      c.restore();
    }
    for(let i=0;i<6;i++)arc(0,0,span,span,i*tau/6+.14*phase,.9,6*life,i%2?main:light,fade);
    c.restore();
    // Blocks break along common irregular bedding planes. The individual
    // strata retain their face shading as they separate, spin and fall.
    function column(id,x,H,W,lean,delay){
      const rng=stream(80+id);
      const age=f-delay,rise=ease(age,-1,4);
      if(!rise)return;
      const drop=ramp(age,7,17);
      const levels=[0,.32,.66,1];
      const cuts=levels.map((u,i)=>{
        const w=W*(1-u*.45),y=-H*u;
        const rough=(grain(42*i,32*id)-.45)*er*W;
        return [[-w,y+rough+w*.18],[-.21*w,y-w*(i===3?1.1:.27)],[.44*w,y-w*.04],[w,y+rough*.6+w*.43]];
      });
      c.save();c.translate(x,ground);c.rotate(lean);
      c.beginPath();c.rect(-300,-500,600,504);c.clip();
      for(let j=0;j<3;j++){
        const a=cuts[j],b=cuts[j+1],q=(j+.5)/3;
        const split=ramp(age,6+j*.65,16);
        const dx=split*(rng()-.5)*(50+er*125);
        const dy=(H+W*.58)*(1-rise)+drop*drop*H*1.5-90*split*q;
        c.save();c.translate(dx,dy-q*H);c.rotate(split*(rng()-.5)*2.1);c.translate(0,q*H);
        poly(a.concat(b.slice().reverse()),ink);
        for(let i=0;i<3;i++){
          poly([a[i],b[i],b[i+1],a[i+1]],[shade,deep,ink][i]);
        }
        const A=b[0],B=b[1],C=b[2],D=b[3];
        const ridge=[B[0]+W*.18,B[1]+H*.17];
        poly([A,B,C,D,ridge],j===2?main:shade);
        poly([A,B,ridge,[A[0]+W*.15,A[1]+H*.16]],main);
        poly([A,B,C,[B[0],B[1]+W*.22]],light);
        poly([B,C,ridge],j===2?light:main,.76);
        poly([ridge,[ridge[0]-W*.14,ridge[1]-H*.04],a[1]],main,.78);
        const seam=[B[0]+W*.16,B[1]+H*.21];
        poly([C,[C[0]+W*.07,C[1]+H*.12],seam,[C[0]+W*.13,C[1]+H*.17],a[2]],ink,.87);
        poly([A,[A[0]+W*.13,A[1]+H*.07],a[0]],light,.68);
        const crack=stroke(u=>b[Math.round(u*3)],u=>sin(u*PI)*(.6+er*4),3);
        band(crack,-1,1,pale,impact);
        if(j===2)element?.emit(id,...B,-PI/2,47*life);
        c.restore();
      }
      c.restore();
    }
    if(spires){
      for(const s of [-1,1]){
        column(1+s,89*s,163,38,s*(.45+.22*warp),2);
        column(5+s,47*s,245+21*s,51,s*(.22+.24*warp),1.2);
      }
      column(9,0,295,67,warp*.36*sin(phase),0);
      for(let j=0;j<5;j++){
        const side=j%2?1:-1;
        const at=u=>[side*(44+10*j+(1-u)*60),ground-171*(1-u)*(1-.12*j)];
        const streak=stroke(at,u=>sin(PI*u)*impact*5);
        band(streak,-1,1,light);
      }
    }else{
      const n=fissure?9:13;
      for(let i=0;i<n;i++){
        const a=PI*(1+(i+.2+rand()*.6)/n),L=(fissure?98:226)*(.37+.68*rand())*grow;
        const path=stroke(u=>[cos(a)*L*u,ground+sin(a)*L*u],u=>sin(PI*u)**.6*13*impact);
        band(path,-1,1,main);band(path,-.45,.47,pale);
      }
      halo(0,ground,104,light,impact*1.6);
      star(0,ground,(fissure?34:49)*impact,182*impact);
    }
    // A shallow dust wave precedes the heavier ballistic debris.
    const dust=stream(3);
    for(let i=0;i<24;i++){
      const u=ramp(f,dust()*3,13+dust()*6),s=i%2?1:-1;
      const x=s*(25+151*sqrt(u))*(.33+.67*dust()),y=ground+14-24*u+dust()*18;
      const r=(11+dust()*25)*sin(PI*u)**.72*(fissure?.55:1);
      c.save();c.translate(x,y);c.scale(r,r*.7);
      c.beginPath();c.arc(0,0,1,0,tau);fill(shade,.8);
      c.beginPath();c.arc(.1,-.25,.81,0,tau);fill(main,.85);
      c.beginPath();c.moveTo(-.68,-.34);c.quadraticCurveTo(-.32,-1.52,.77,-.84);
      c.quadraticCurveTo(.04,-1,-.68,-.34);fill(light,.91);
      c.restore();
    }
    const bits=stream(2);
    for(let i=0;i<54;i++){
      const s=i%2?1:-1,big=i<10,u=ramp(f,bits()*3,12+bits()*6.9);
      const k=grain(i*28,32);
      const x=s*(bits()*32+(21+bits()*179)*u**.69);
      const height=(fissure?102:spires?203:289)*(.25+bits()*.76);
      const y=ground-4*height*u*(1-u)+bits()*38;
      const w=(big?(spires?20:fissure?24:36):9)*(.42+bits()*.68)*sin(PI*u)**.62*(1+er*(k-.38));
      const a=s*(u*(2+warp*4)+bits()*3);
      if(!fissure&&!spires&&big){
        const trail=stroke(v=>[x*(.4+.6*v),ground+(y-ground)*v],v=>w*.46*v);
        band(trail,-1,1,main,impact*.67);
      }
      stone(x,y,w,w*(.7+bits()*.86),a,i,i%3===0);
      if(!spires&&!fissure&&big)element?.emit(i,x,y,atan2(y-ground,x),w*1.95);
    }
  }
  function leaf(x,y,a,h,fold,blossom=false){
    if(h<.3)return;
    c.save();c.translate(x,y);c.rotate(a);c.scale(h,h*fold);
    if(blossom){
      // A notched petal rolls through its edge-on profile.
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(.14,-.49,.77,-.75,1,-.16);
      c.lineTo(.77,-.05);c.lineTo(1.02,.02);
      c.bezierCurveTo(.93,.58,.34,.52,0,0);fill(tint(-103,64));
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.45,.32,1.02,.02);
      c.lineTo(.77,-.05);c.lineTo(1,-.16);
      c.quadraticCurveTo(.67,-.81,0,0);fill(tint(-96,85));
      c.beginPath();c.moveTo(.33,-.19);c.quadraticCurveTo(.79,-.53,1,-.16);
      c.lineTo(.77,-.05);c.quadraticCurveTo(.76,-.29,.33,-.19);fill(white);
      poly([[0,0],[.63,-.03],[.25,.07]],white);
    }else{
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.17,-.48,.67,-.25,1,-.17);
      c.bezierCurveTo(.68,.18,.31,.52,0,0);fill(shade);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.18,-.41,.67,-.25,1,-.17);
      c.quadraticCurveTo(.45,-.07,0,0);fill(main);
      c.beginPath();c.moveTo(.12,.03);c.quadraticCurveTo(.59,-.04,1,-.17);
      c.quadraticCurveTo(.39,.28,.12,.03);fill(deep,.55);
      poly([[0,0],[.7,-.13],[1,-.17],[.4,-.024]],light);
      poly([[.33,-.055],[.54,-.22],[.43,-.05]],pale,.86);
    }
    c.restore();
  }
  function nature(){
    const petals=shape===1,thorn=shape===2;
    if(petals)petalWind();
    else vines(thorn);
    const rand=stream(51);
    for(let i=0;i<42;i++){
      const u=wrap(rand()+f/frames),a=i*2.4+u*1.4;
      const r=(85+128*rand())*(.58+.42*grow);
      const x=r*cos(a),y=r*sin(a)+34*(.5-u);
      const h=(2+rand()*10)*sin(PI*u)*sqrt(life);
      star(x,y,h,h*.6,i%4?light:white);
    }
  }
  function vines(thorn){
    const count=thorn?4:3;
    const rand=stream(41);
    const energy=sustain?1:ease(f,-1,4)*ease(f,18,10);
    halo(0,125,128,main,life*.69);
    for(let j=0;j<3;j++)arc(0,146,141*grow,24*grow,j*tau/3+t/3,1.84,5*life,main);
    for(let i=0;i<count;i++){
      const side=i%2?-1:1,outer=i<2;
      const head=sustain?1:ease(f-i*.56,-1,5);
      const tail=sustain?0:ease(f,9+i*.54,18);
      const offset=phase+i*2.39+rand()*.61;
      const at=u=>{
        const sway=(7+21*warp)*sin(6*u+t+offset)*u;
        const bend=flow(i*47,112*u)*19;
        if(thorn){
          const reach=outer?147:89;
          const a=u*(outer?4.34:4.95)-.62+.13*sin(t+offset);
          return [side*(reach*sin(a)+bend+sway),147-(outer?289:334)*u+19*sin(6*u+offset)*u];
        }
        const v=max(0,u-.68),curl=v*14;
        const x=outer?120*sin(PI*min(u,.68)*.95)+17:61*sin(min(u,.68)*7.7-1);
        const y=153-(outer?307:415)*min(u,.68);
        return [side*(x+47*(cos(curl)-1))+sway+bend,y-63*sin(curl*.76)-v*22];
      };
      const width=u=>(outer?20:15)*(thorn?1.26:1)*(1-u)**.62*
        (1-er*.49*grain(132*u,i*34))*sqrt(energy);
      const body=stroke(v=>at(tail+v*(head-tail)),v=>width(v)*min(1,head*4)*ease(v,0,.12)**.36,88);
      band(body,-1,1,thorn?ink:deep);
      band(body,-.78,.48,thorn?deep:shade);
      band(body,-.85,-.29,main);
      band(body,-.86,-.69,light);
      band(body,.57,.79,shade);
      for(let j=0;j<11;j++){
        const u=.1+.074*j+rand()*.028;
        const k=ease(head,u-.06,u+.085)*ease(tail,u+.06,u-.065)*sqrt(energy);
        const [x,y]=at(u),[X,Y]=at(u+.003);
        const a=atan2(Y-y,X-x),sign=j%2?1:-1;
        const h=(25+rand()*44)*k;
        if(thorn){
          c.save();c.translate(x,y);c.rotate(a);c.scale(h,sign*h);
          c.beginPath();c.moveTo(-.38,0);c.quadraticCurveTo(.08,.25,.44,1);
          c.quadraticCurveTo(.26,.12,.46,0);fill(deep);
          poly([[-.23,.08],[.44,1],[.16,.22]],main);
          poly([[.44,1],[.16,.22],[.39,.06]],shade);
          poly([[.44,1],[.19,.45],[.24,.4]],light);
          c.restore();
        }else{
          const direction=a+sign*(.89+.28*sin(t+offset+j*2));
          leaf(x,y,direction,h,sign*(.69+.35*sin(t+j)));
        }
        if(j===3||j===7)element?.emit(i*20+j,x,y,a+sign*1.26,52*k);
      }
      const [x,y]=at(head);
      halo(x,y,42,main,life);
      star(x,y,19*life,12*life);
    }
    for(let i=0;i<20;i++){
      const v=wrap(rand()+f/frames),a=rand()*tau+t;
      const x=cos(a)*(110+rand()*68),y=174-355*v;
      const h=(10+31*rand())*sin(PI*v)*life;
      leaf(x,y,a+sin(t+i),h,cos(a*2),!thorn&&i%4===0);
    }
  }
  function petalWind(){
    const rand=stream(37);
    // The back of the stream crosses behind a second, brighter sweep.
    c.save();c.rotate(-.55);
    const head=sustain?1:ease(f,-1,6),tail=sustain?0:ease(f,8,18);
    const path=(u,j)=>{
      const a=(u*1.45+.34)*PI+j*.41+.27*sin(t+phase);
      const r=196-86*u+flow(71*u,j*26)*30;
      return [r*cos(a)+45*u,r*sin(a)*.78+21*j-12+warp*23*sin(9*u-t)];
    };
    for(let j=0;j<3;j++){
      const ribbon=stroke(v=>path(tail+v*(head-tail),j),v=>
        sin(v*PI)**.77*(j===1?18:6)*life*(1-.7*er*grain(185*v,52*j)),84);
      band(ribbon,-1,1,deep,.64);
      band(ribbon,-1,.52,main,.94);
      band(ribbon,-.89,-.6,pale);
    }
    for(let i=0;i<63;i++){
      const v=wrap(rand()+f/frames),j=i%3;
      // Late petals fly free instead of collecting at the tip as the trail fades.
      const u=v*head+tail*(1-v)*.42,[x,y]=path(u,j);
      const [X,Y]=path(u+.003,j);
      const a=atan2(Y-y,X-x),drift=(rand()-.5)*(68+er*114);
      const width=(i%4===0?58:19+rand()*24)*sin(PI*v)**.56*sqrt(life);
      const tilt=rand()*tau+t+v*6;
      const xx=x-sin(a)*drift+tail*(55+drift),yy=y+cos(a)*drift+tail*tail*69;
      leaf(xx,yy,a+.84*sin(tilt),width,cos(tilt),i%3!==1);
      if(i%4===0)element?.emit(i,xx,yy,a,width*.93);
    }
    c.restore();
  }
  function heal(){
    const stars=shape===0,bloom=shape===1;
    const rand=stream(77),base=stars?151:bloom?99:130;
    const breath=.5+.5*sin(t+phase);
    const lift=sustain?1:ease(f,-1,6);
    const retreat=sustain?0:ease(f,8,18);
    const pulse=(.82+.18*breath)*life;
    // The luminous core is cut into the same silhouette at every size.
    function cross(x,y,h,a){
      if(h<.15)return;
      c.save();c.translate(x,y);c.rotate(a);c.scale(h,h);
      const pts=[[-.32,-1],[.32,-1],[.32,-.32],[1,-.32],[1,.32],[.32,.32],
        [.32,1],[-.32,1],[-.32,.32],[-1,.32],[-1,-.32],[-.32,-.32]];
      poly(pts,main);c.scale(.76,.76);poly(pts,white);c.restore();
    }
    function motes(count,r,y,h){
      const rng=stream(91);
      for(let i=0;i<count;i++){
        const u=wrap(rng()+f/frames),v=sin(PI*u)**.75;
        const a=rng()*tau+t;
        const x=(rng()-.5)*2*r+warp*42*sin(a+6*u);
        const z=y-u*h,k=(4+rng()*23)*v*life*(1-er*grain(i*26,81)*.66);
        if(i%4===0)cross(x,z,k*ease(abs(x),32,78),.18*sin(a));
        else star(x,z,k,k*.56,i%3?pale:main);
      }
    }
    c.save();c.translate(0,base);c.scale(1,.22);
    halo(0,0,221,main,life);
    for(let i=0;i<3;i++){
      const u=wrap(f/frames+i/3),r=(63+132*u)*sqrt(grow);
      for(let j=0;j<3;j++)arc(0,0,r,r,j*tau/3+t,2.05,6*sin(PI*u)*life,j===1?white:light);
    }
    c.restore();
    // Shafts have independent rise phases and fade at their upper tips.
    const height=(stars?372:bloom?227:308)*lift;
    const beam=c.createLinearGradient(0,base,0,base-height-1);
    beam.addColorStop(0,light);beam.addColorStop(.4,main);beam.addColorStop(1,'transparent');
    for(let i=0;i<21;i++){
      const u=wrap(f/frames+rand()),x=(rand()-.5)*(stars?242:163);
      const v=sin(PI*u),w=v*(2+rand()*17)*life;
      const y=base-height*(.5+.51*v),dx=flow(123,i*26)*34;
      poly([[x-w,base],[x+w,base],[x+w*.26+dx,y],[x-w*.42+dx,y]],beam,.1+v*.34);
    }
    if(stars){
      for(let j=0;j<3;j++){
        const at=u=>{
          const v=retreat+(lift-retreat)*u,a=tau*j/3+t+v*5.4;
          return [sin(a)*(125+31*warp*sin(8*v+t))*(1-.38*v),base-334*v+cos(a)*25];
        };
        const curve=stroke(at,u=>sin(PI*u)**.65*(j?8:14)*life*(1-er*.65*grain(u*172,j*30)));
        band(curve,-1,1,main);band(curve,-.55,.27,pale);
        for(let i=0;i<3;i++){
          const u=wrap(f/frames+i/3);
          element?.emit(j*3+i,...at(u),-PI/2,53*sin(PI*u)*life);
        }
      }
      const cy=base-(171+breath*37)*lift-88*retreat;
      halo(0,cy,116,main,1.15*pulse);
      cross(0,cy,54*pulse,.06*sin(t));
      star(16*pulse,cy-34*pulse,26*life,22*life);
      motes(53,156,base,368);
    }else if(bloom){
      // Outer sepals unfold first. The tip can lift away while its root
      // stays at the heart of the flower, then peels off on release.
      for(let row=0;row<3;row++){
        const n=3-row;
        for(let i=-n;i<=n;i++){
          const u=i/n,a=abs(u),id=row*15+i+5;
          const k=sustain?1:ease(f,-.6+row*.69,5+row*.7);
          const drift=ease(retreat,.08*row,1);
          const q=t+row*1.4+a*2;
          const tilt=u*(1.5+row*.12)*(.34+.66*k)+.15*sin(q)*u+flow(14*id,36)*.16;
          const h=(249-46*row-70*a+19*sin(q))*k*(1-drift*.81);
          const w=(42-row*3+6*cos(q))*k*(1-drift);
          const x=u*(28+98*drift),y=base-11+row*6-drift*(127+104*rand());
          c.save();c.translate(x,y);c.rotate(tilt+drift*u*.45);
          const bend=warp*17*sin(q+id)-u*8;
          const path=stroke(v=>[bend*sin(v*PI),-v*h],v=>
            w*sin(PI*v)**.78*(1-er*.38*grain(v*71,id*24)),24);
          band(path,-1,1,row===0?deep:shade,.95);
          band(path,-.89,.92,main,.49+row*.16);
          band(path,-.65,.25,light,.48+row*.2);
          band(path,-.5,-.32,pale);
          band(path,.54,.68,white,.73);
          const top=path[path.length-1];
          star(top[0],top[1],(7+8*cos(q)**4)*life);
          if(!row&&i%2===0)element?.emit(id,top[0],top[1],-PI/2,49*life);
          c.restore();
        }
      }
      const y=base-107*lift-138*retreat+7*sin(t);
      c.save();c.translate(0,y);c.scale(pulse,pulse);
      c.beginPath();c.arc(0,0,63,0,tau);fill(deep,.69);
      for(let j=0;j<3;j++)arc(0,0,63,63,j*tau/3+t,1.98,3,pale);
      c.restore();
      halo(0,y,102,main,life);
      star(0,y,109*pulse,114*pulse,light);
      star(0,y,96*pulse,91*pulse);
      cross(0,y,46*pulse,0);
      motes(42,186,base,276);
    }else{
      const y=32-39*lift-103*retreat+9*sin(t);
      // Each feather flexes about its own root, with a delayed upstroke
      // towards the tips. Mirrors share phases and surface markings.
      for(const side of [-1,1]){
        c.save();c.translate(0,y);c.scale(side,1);
        for(let i=0;i<8;i++){
          const u=i/7,q=t-u*1.8;
          const spread=sustain?.87+.13*sin(q):ease(f,-1+u,4+u*3)*fade;
          const dx=(206-119*u)*spread,dy=(-182+232*u+32*cos(q))*lift;
          const at=v=>[17+dx*v,45+dy*v-(21+warp*31)*sin(PI*v)+70*(1-spread)*v];
          const path=stroke(at,v=>(25-8*u)*spread*sin(PI*v)**.8*(1-er*.39*grain(i*81,143*v)));
          band(path,-1,1,shade);
          band(path,-.85,.85,main);
          band(path,-.62,.31,pale);
          band(path,-.37,.16,white);
          if(i%2===0)element?.emit(i+(side+1)*6,...at(.85),-.65,43*life);
        }
        c.restore();
      }
      const haloY=y-127*life;
      for(let i=0;i<4;i++)arc(0,haloY,79*life,19*life,t+i*PI/2,1.55,5,light,life);
      star(79*life*cos(t),haloY+19*life*sin(t),23*life);
      halo(0,y,106,main,1.4*pulse);
      star(0,y,139*life,65*life,main);
      star(0,y,121*life,46*life);
      motes(38,155,base,359);
    }
  }
  if(rock)rocks();
  else if(p.type===17)nature();
  else heal();
}
