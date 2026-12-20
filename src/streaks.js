function drawStreaks(c,p,f,tools){
  const {polar,frames,sustain,element,clamp}=tools;
  const {PI,abs,sin,cos,atan2,max,sqrt}=Math,tau=2*PI;
  const {t,shape,warp,er,stream,phase,wrap,ramp,ease,grow,fade,life,grain,flow,
    tint,main,white,deep,shade,light,pale,fill,poly,halo,star,stroke,band,arc}=effectBrush(c,p,f,tools,p.type===20?1:-1);
  const voidColor=tint(9,3,58),accent=tint(36,62);
  function orb(x,y,r,color,opacity=1){
    if(r<=0)return;
    c.beginPath();c.arc(x,y,r,0,tau);fill(color,opacity);
  }
  function chip(x,y,a,h,w,color){
    c.save();c.translate(x,y);c.rotate(a);
    poly([[-h,0],[.23*h,-w],[h,0],[0,w]],color);c.restore();
  }
  function shadows(){
    const hole=shape===0,rand=stream(11);
    const collapse=sustain?0:ease(f,9,17);
    const spread=sustain?1:grow*(1-collapse);
    const radius=(hole?87:71)*(1+.04*cos(t+phase))*spread;
    // The orbital speed increases towards the centre. A particle fades
    // at both ends of its orbit, including whenever its phase wraps.
    for(let i=0;i<79;i++){
      const u=wrap(rand()+f/frames),a=rand()*tau+u+u**3*3;
      const r=(223-(hole?154:182)*u)*(.42+.58*spread);
      const h=(4+rand()*22)*sin(PI*u)*sqrt(life);
      chip(...polar(a,r),a+1.09,h,h*.23,i%5?main:pale);
    }
    if(hole)blackHole(radius);
    else if(shape===1)consume(radius,spread);
    else ghosts();
    if(!sustain&&shape!==2){
      const k=sin(PI*collapse)**5;
      star(0,0,40*k,193*k,light);star(0,0,26*k,165*k);
    }
  }
  function blackHole(r){
    c.save();c.rotate(-.32+.06*sin(t));
    halo(0,0,204,main,life);
    // The far half of the disk bends over the horizon. Its near half
    // is painted last to occlude the lower edge of the sphere.
    for(const front of [false,true]){
      for(let j=0;j<9;j++){
        const at=u=>{
          const a=PI*(u+(front?0:1));
          const k=sin(a),lens=abs(k)**6;
          const x=(226-10*j)*cos(a);
          const y=r*(.38*k+(front?-.05:-.84)*lens)*(1-j*.031);
          return [x*life,y+flow(u*182,j*7)*17*life+2.1*(j-4)*life];
        };
        const path=stroke(at,u=>{
          const dust=grain(u*247+12*cos(t),j*23+10*sin(t));
          return (j===3?13:5)*sin(PI*u)**.42*life*(1-er*.8*dust)*(.77+.3*sin(u*17+3*t+j));
        },72);
        band(path,-1,1,[shade,main,accent,main,light,pale,main,accent,deep][j]);
        if(j===3)band(path,-.63,.18,white);
        if(j%2===0)element?.emit(j+Number(front),...at(front?.25:.75),front?2.8:-.4,50*life);
      }
      if(!front){
        orb(0,0,r+9*life,main);orb(0,0,r+4*life,pale);orb(0,0,r,voidColor);
        for(let j=0;j<8;j++){
          const a=phase+j*tau/8+t;
          arc(0,0,r+13*life,r+13*life,a,.67,3*life,j%2?light:accent);
          element?.emit(j+13,...polar(a,r+6*life),a,41*life);
        }
      }
    }
    for(let j=0;j<6;j++){
      const u=wrap(f/frames+j/6);
      const x=(1-2*u)*196*life;
      star(x,r*.31*sin(PI*u),sin(PI*u)*19*life);
    }
    c.restore();
  }
  function consume(r,spread){
    // Opposing hooked tendrils wind into a common pupil. Their tips
    // contract further than the pupil during the closing frames.
    const rand=stream(3);
    halo(0,0,176,main,life);
    for(let j=0;j<10;j++){
      const base=j*tau/10+phase+.34*sin(t+2*j)+.15*rand();
      const length=rand()*59+112;
      const at=u=>{
        const a=base+1.29*u+.26*sin(6*u-t+j)+warp*.46*sin(4*u+t);
        const d=r*.55+length*u*spread+flow(91*u,j*41)*28*life;
        return polar(a,d);
      };
      const path=stroke(at,u=>(49-27*u)*(1-u)**.64*life*
        (1-er*.66*grain(j*36,213*u+9*sin(t))),66);
      band(path,-1,1,main);band(path,-.88,.72,deep);band(path,-.64,.36,voidColor);
      band(path,.62,.79,accent);
      element?.emit(j,...at(.78),base+1.6,47*life);
    }
    orb(0,0,r*1.14,voidColor);
    c.save();c.rotate(-.19);
    const blink=sustain?1-.91*(.5+.5*cos(t-PI*1.5))**12:ease(f,1,5)*ease(f,14,9);
    const width=r*1.21;
    const eye=stroke(u=>[(u*2-1)*width,0],u=>sin(u*PI)**1.1*r*.44*blink);
    band(eye,-1,1,main);band(eye,-.68,.68,pale);band(eye,-.45,.46,white);
    halo(0,0,r,accent,.94*blink);
    chip(0,0,PI/2,r*.46*blink,r*.145,voidColor);
    star(15*life,-12*life,16*life*blink);
    c.restore();
  }
  function ghosts(){
    // Trail samples lag the head on the same path. The smaller spirits
    // travel at different phases and pass behind the centre spirit.
    for(const j of [-1,1,0]){
      const k=j?.65:1,off=j*2.19+phase;
      const at=u=>{
        const a=t+off-4.6*u;
        return [j*121+k*((31+warp*36)*sin(a)+flow(97*u,j*46)*39),
          (j?-39:-102)+26*cos(a)+k*289*u+(1-grow)*151-(1-fade)*169];
      };
      const [x,y]=at(0),R=66*k*life;
      halo(x,y,R*1.63,main,.89);
      for(let i=-1;i<=1;i++){
        const curve=stroke(v=>{
          const [X,Y]=at(v*(1-abs(i)*.34));
          return [X+i*R*.72*sin(PI*v)+i*v*31*life,Y];
        },v=>R*(i?.44:1)*(1-v)**1.13*(1-er*.64*grain(v*149,off*42)),61);
        band(curve,-1,1,main);band(curve,-.87,.9,deep);band(curve,-.68,.71,voidColor);
      }
      c.save();c.translate(x,y);c.rotate(.26*sin(t+off));
      orb(0,0,R,main);orb(0,3*k,R*.92,voidColor);
      arc(0,0,R,R,3.52,1.69,R*.05,pale);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        const a=R*(1.36+.17*cos(t*2+off));
        poly([[R*.23,-R*.74],[R*.97,-a],[R*.8,-R*.15]],main);
        poly([[R*.19,-R*.62],[R*.93,-a*.92],[R*.76,-R*.14]],voidColor);
        chip(R*.35,R*.14,-.42,R*.25,R*.13,light);
        chip(R*.35,R*.14,-.42,R*.18,R*.08,white);
        element?.emit(j*2+side+8,R*.73,-R*.57,-.93,42*life*k);
        c.restore();
      }
      c.restore();
    }
  }
  function gunfire(){
    const cannon=shape===1,scatter=shape===2;
    const root=cannon?-145:scatter?-161:-108;
    const pulse=ease(f,0,3)*ease(f,cannon?10:8,5);
    const flash=ease(f,-.35,2)*ease(f,6,3);
    const rand=stream(53);
    c.save();c.translate(root,0);
    // Hot gas curls off the socket. Each curl continues to rise and
    // thin after the brief white core has gone out.
    for(let j=0;j<9;j++){
      const side=j%2?-1:1,u=ramp(f,2+rand()*4,18+rand());
      const x=rand()*121,y=rand()*75,turn=rand()*PI;
      const at=v=>{
        const a=turn+v*4+u*4;
        return [u*(x+96*v)+cos(a)*36*v,(y*side-87*v)*u+sin(a)*26*v-76*u*u];
      };
      const smoke=stroke(at,v=>sin(PI*u)*sin(PI*v)**.78*(cannon?26:16)*
        (1-er*.73*grain(v*134,j*48+u*27)),36);
      band(smoke,-1,1,tint(-14,48,24),.43);band(smoke,-.82,-.37,tint(-8,84,25),.42);
    }
    // The muzzle flare and its outgoing plume have independent lifetimes.
    function plume(id,angle,length,width,offset){
      const age=f-offset,front=ease(age,.2,4);
      const rear=ease(age,5,cannon?12:10);
      const k=ease(age,0,3)*ease(age,cannon?11:9,5)*(1-rear);
      const rng=stream(73+id);
      c.save();c.rotate(angle);
      const axis=u=>[length*u,(17*flow(152*u,id*37)+warp*9*sin(13*u+id-t))*sin(PI*u)];
      const path=stroke(v=>axis(rear+(front-rear)*v),v=>{
        const wave=1+.15*sin(19*v+id-3*t)+.14*cos(29*v+phase+t);
        const cut=grain(v*178-8*age,67*id);
        return width*k*sin(PI*v)**.65*(1.21-v)*max(.03,wave-er*.92*cut);
      },80);
      band(path,-1,1,shade);band(path,-.9,.96,main);
      band(path,-.68,.63,light);band(path,-.48,.46,white);
      for(let i=0;i<8;i++){
        const side=i%2?1:-1,start=.05+rng()*.33;
        const span=.22+rng()*.35,wing=width*(.61+rng()*.92);
        const flame=stroke(u=>{
          const v=start+u*span;
          const [x,y]=axis(rear+(front-rear)*v);
          return [x,y+side*k*wing*v**.52*(1+.29*sin(6*u+id+t))];
        },u=>k*width*.21*sin(PI*u)**.81*(1-u*.8),22);
        band(flame,-1,1,main);band(flame,-.62,.47,light);
        if(i%2===0||i===3)element?.emit(id*10+i,flame[11][0],flame[11][1],side*1.24,(cannon?61:45)*k);
      }
      c.restore();
    }
    if(scatter){
      for(let j=-2;j<=2;j++)plume(j+2,j*(.26+warp*.13),354-41*abs(j),33,.58*abs(j));
    }else{
      plume(1,0,cannon?359:243,cannon?83:43,0);
      for(let j=0;j<(cannon?4:10);j++){
        const a=(j%2?1:-1)*(.48+rand()*(cannon?.59:1.52));
        const h=(cannon?133:119)*(.54+rand()*.63)*pulse;
        c.save();c.rotate(a);
        poly([[0,-14*pulse],[h*.44,-18*pulse],[h,0],[h*.29,9*pulse],[0,0]],main);
        chip(h*.38,0,0,h*.42,9*pulse,pale);
        c.restore();
      }
    }
    if(cannon){
      for(let j=0;j<2;j++){
        const u=ramp(f,1+j*2,14+j*2);
        const x=15+u*(75+j*169),r=(j?86:151)*sqrt(u);
        for(let i=0;i<8;i++){
          const a=i*tau/8+.37*u;
          const width=(j?9:14)*sin(PI*u)*(1-er*.8*grain(i*21,j*75))*(1-u*.72);
          arc(x,0,r*.27,r,a,.89,width,main);
          arc(x,0,r*.27,r,a,.86,width*.45,pale);
        }
      }
    }
    const radius=flash*22+pulse*17;
    for(let j=0;j<9;j++){
      const a=(j-4)*.49+rand()*.28;
      const L=(54+rand()*97)*flash;
      c.save();c.rotate(a);
      poly([[0,-radius],[L*.42,-radius*.32],[L,0],[L*.24,radius*.33],[0,radius]],light);
      chip(L*.32,0,0,L*.54,radius*.38,white);
      c.restore();
    }
    halo(0,0,148,main,pulse*1.5);
    orb(0,0,radius,white);
    star(0,0,139*pulse,64*pulse);star(0,0,31*flash,84*flash);
    // Short dash-shaped embers retain the heading of their trajectory.
    for(let i=0;i<57;i++){
      const u=ramp(f,rand()*4,10+rand()*9);
      const a=(rand()-.5)*(scatter?1.64:2.85);
      const d=(73+rand()*290)*u**.65;
      const x=d*cos(a),y=d*sin(a)+53*u*u;
      const w=(1+rand()*4)*sin(PI*u)*(1-er*.56*grain(i*23,u*58));
      chip(x,y,atan2(d*sin(a)+158*u*u,x),w*(3+8*rand())*(1-.8*u),w,i%3?main:white);
    }
    c.restore();
  }
  function trails(){
    const meteor=shape===0,dash=shape===1;
    const rand=stream(81);
    // Earlier points are evaluated on the same trajectory, independent
    // of playback order. A sustained trail instead streams past a fixed tip.
    const head=sustain?1:1-(1-ramp(f+.48,0,11))**1.65;
    const tail=sustain?0:ease(f,3,19);
    const at=u=>{
      const x=(u-.5)*406;
      const bend=sustain?t:0;
      const wave=sin(PI*u);
      const y=meteor?74-151*u+wave*(57+warp*36*cos(5*u+phase+bend)):
        dash?wave*(9+warp*14)*sin(u*5+phase+bend):
        wave*(94+warp*61)*sin(u*7.8+phase*.28+bend);
      return [x,y];
    };
    const point=u=>at(tail+(head-tail)*u);
    const [x,y]=point(1),[X,Y]=point(.986);
    const angle=atan2(y-Y,x-X);
    const strength=sustain?1:ease(f,-.3,4)*ease(f,19,10);
    const tip=sustain?.92+.08*cos(t):ease(f,-.5,3)*ease(f,13,8);
    if(dash){
      // Staggered, broken speed lines give the wake a leading edge.
      for(let i=0;i<36;i++){
        const v=wrap(rand()-f/frames),side=i%2?1:-1;
        const L=.25+rand()*.73,offset=side*(6+rand()*82)*sqrt(strength);
        const w=(2+rand()*10)*sin(PI*v)**.54*strength;
        const curve=stroke(u=>{
          const z=clamp(1-v*(1-L)-L*(1-u));
          const [a,b]=point(z);
          return [a,b+offset*(1-.83*z**3)];
        },u=>w*sin(PI*u)**.7*(1-er*.8*grain(137*u,i*81)),23);
        band(curve,-1,1,i%3?main:shade);
        band(curve,-.47,.43,i%4?pale:light);
      }
      for(let j=0;j<3;j++){
        const u=wrap(f/frames*2+j/3);
        const [a,b]=point(1-u*.74);
        const r=(j===1?125:85)*sin(PI*u)**.67*strength;
        for(const side of [-1,1]){
          const path=stroke(v=>[a-r*(.14+v**2.2*.44),b+v*side*r],
            v=>r*.091*sin(PI*v)**.62,24);
          band(path,-1,1,main);band(path,-.59,.47,white);
          element?.emit(j*2+side,...path[14].slice(0,2),side*2.37,.52*r);
        }
      }
      const spine=stroke(point,u=>sin(PI*u)**.66*(9+17*u)*strength);
      band(spine,-1,1,main);band(spine,-.6,.57,white);
    }else if(meteor){
      // As the star fades, pull the leading edge to a point as well.
      const spine=stroke(point,u=>u**.72*(30+4*cos(8*u-2*t))*strength*
        (1-(1-tip)*ease(u,.67,1))*
        (1-er*.78*grain(146*u-8*cos(t),56+9*sin(t))),80);
      band(spine,-1,1,shade);band(spine,-.8,.9,main);band(spine,-.48,.58,light);
      band(spine,-.28,.32,white);
      for(let j=0;j<6;j++){
        const a=rand()*tau;
        const orbit=stroke(v=>{
          const [x,y]=point(v);
          return [x,y+sin(v*(2+j*.44)-a-t)*(1-v)**.74*(38+warp*28)*sqrt(strength)];
        },v=>sin(PI*v)**.7*(j%2?4:2)*strength);
        band(orbit,-1,1,j%3?main:pale);
        if(j%2===0)element?.emit(j,...orbit[34].slice(0,2),angle+PI,54*strength);
      }
    }else{
      // Perspective folds change which face is lit. Sort short spans at
      // each depth crossing so the two ribbons weave over and under.
      const strips=[];
      for(const side of [-1,1]){
        const surface=stroke(v=>{
          const [a,b]=point(v);
          const wave=sin(PI*v)**.6*sqrt(strength);
          return [a,b+side*wave*(46*sin(9*v-t)+flow(v*127,72)*36)];
        },v=>sin(PI*v)**.55*(23+12*sin(13*v-t+side))*strength*
           (1-er*.6*grain(136*v+10*sin(t),43*side)),96);
        for(let i=0;i<12;i++){
          const depth=side*cos(9*(i+.5)/12-t);
          strips.push({depth,side,path:surface.slice(i*8,i*8+9)});
        }
        for(let j=0;j<4;j++){
          const [a,b,nx,ny]=surface[21+j*19];
          element?.emit(4*side+j,a,b,atan2(ny,nx)+(side<0?PI:0),44*strength);
        }
      }
      strips.sort((a,b)=>a.depth-b.depth);
      for(const {path,side,depth} of strips){
        band(path,-1,1,side===1?shade:deep);
        band(path,-.92,.83,side===1?main:accent,.71+.24*depth);
        band(path,-.75,-.54,pale);band(path,.36,.67,light,.9);
        band(path,-.13,.06,white,.8);
      }
    }
    for(let i=0;i<57;i++){
      const u=wrap(rand()+f/frames),v=1-u;
      const [a,b]=point(v),[A,B]=point(v+.005);
      const dx=A-a,dy=B-b;
      const scatter=(rand()-.5)*(dash?196:172)*sqrt(u);
      const h=sin(PI*u)*sqrt(strength)*(5+rand()*18);
      const q=atan2(dy,dx);
      const drift=sustain?0:ease(f,9,19);
      const xx=a-sin(q)*scatter-drift*u*140,yy=b+cos(q)*scatter;
      if(!dash&&i%3===0)star(xx,yy,h,h*.63,i%2?white:light);
      else chip(xx,yy,q,h,h*(dash?.11:.24),i%3?main:pale);
    }
    halo(x,y,meteor?102:85,main,tip*1.52);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(tip,tip);
    if(meteor){
      orb(0,0,35,main);orb(0,0,27,light);orb(0,0,21,white);
      star(0,0,76,70);c.rotate(.79);star(0,0,47,41);
    }else if(dash){
      for(const side of [-1,1]){
        poly([[19,0],[-92,52*side],[-51,21*side],[-147,0]],main);
        poly([[18,0],[-48,27*side],[-28,13*side],[-126,0]],white);
      }
    }else{
      orb(0,0,14,pale);star(0,0,49,36);
    }
    c.restore();
  }
  if(p.type===19)shadows();
  else if(p.type===20)gunfire();
  else trails();
}
