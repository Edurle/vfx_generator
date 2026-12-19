// Geometry is evaluated at the requested phase. A loop has no duplicated end pose.
function drawEnergy(c,p,frame,{random,noise,clamp,polar,frames,peak,sustain,element:el}){
  const {sin,cos,abs,PI,pow}=Math,tau=PI*2,phase=frame/frames,t=phase*tau;
  const force=p.force/100,warp=p.warp/100,er=p.erosion/100,glow=p.glow/100;
  const kind=p.shape,seed=p.seed*7919+343,offset=seed%256;
  const wrap=x=>x-Math.floor(x);
  const rise=sustain?1:1-(1-clamp((frame+.5)/(peak+.5)))**2;
  const end=sustain?0:clamp((frame-peak)/(frames-1-peak));
  const grain=(x,y)=>noise(p.texture?'36R':'34R',x+offset,y)*(p.texture?1.25:1.7);
  const flow=(x,y)=>warp*(noise('17_NR',x+offset+8*cos(t),y+8*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(h=>parseInt(h,16)/255);
  const hi=Math.max(r,g,b),delta=hi-Math.min(r,g,b);
  const hue=delta===0?0:60*(hi===r?(g-b)/delta:hi===g?2+(b-r)/delta:4+(r-g)/delta);
  const tint=(shift,light)=>'hsl('+(hue+shift)+' '+Math.min(100,delta*210)+'% '+light+'%)';
  const cool=hue>=60&&hue<=230?1:-1;
  const ink=tint(cool*50,13),deep=tint(cool*39,34),shadow=tint(cool*22,49);
  const main=p.color,light=tint(-cool*19,72),pale=tint(-cool*14,91),white='#fff';
  function gradient(x,y,r,stops){
    const paint=c.createRadialGradient(x,y,0,x,y,r);
    for(const [at,color] of stops)paint.addColorStop(at,color);
    return paint;
  }
  function fill(color){c.fillStyle=color;c.fill()}
  function disk(x,y,r,color){
    if(r<=0)return;
    c.beginPath();c.arc(x,y,r,0,tau);fill(color);
  }
  function aura(x,y,r,color,strength){
    if(r<=0||strength<=0||!glow)return;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(glow*strength);
    disk(x,y,r,gradient(x,y,r,[[0,color],[1,'transparent']]));
    c.restore();
  }
  function poly(points,color){
    if(points.length<3)return;
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();fill(color);
  }
  // Concave four-point highlights with independent reach and waist.
  function spark(x,y,a,length,width,color,cross=.64){
    if(length<=0||width<=0)return;
    c.save();c.translate(x,y);c.rotate(a);
    c.beginPath();c.moveTo(-length,0);
    for(const side of [-1,1]){
      c.bezierCurveTo(side*.22*length,0,0,side*width,0,side*length*cross);
      c.bezierCurveTo(0,side*width,-side*.22*length,0,-side*length,0);
    }
    fill(color);c.restore();
  }
  // A crescent that narrows to a point at both ends.
  function crescent(rx,ry,start,span,width,color){
    const points=[];
    for(let i=0;i<=40;i++){
      const a=start+span*i/40;
      points.push([rx*cos(a),ry*sin(a)]);
    }
    for(let i=39;i>0;i--){
      const a=start+span*i/40,w=width*sin(i*PI/40);
      points.push([(rx-w)*cos(a),(ry-w)*sin(a)]);
    }
    poly(points,color);
  }
  // Stretch a bolt at the corners, pinch it between bends. Every pass shares
  // the same centreline, so changing the voltage doesn't move the lead tip.
  function arc(points,width,hot=true,outline=true){
    if(width<=0)return;
    const normals=points.map((point,i)=>{
      const [ax,ay]=points[Math.max(i-1,0)],[bx,by]=points[Math.min(i+1,points.length-1)];
      const k=(point[2]??1)/Math.max(1,Math.hypot(by-ay,bx-ax));
      return [(by-ay)*k,(ax-bx)*k];
    });
    function stroke(w,color){
      c.beginPath();c.moveTo(points[0][0],points[0][1]);
      for(const side of [1,-1]){
        for(let j=0;j<points.length;j++){
          const i=side>0?j:points.length-1-j;
          const [x,y]=points[i],[nx,ny]=normals[i];
          if(j){
            const [ax,ay]=points[i-side];
            c.quadraticCurveTo((x+ax)/2+side*nx*w*.24,(y+ay)/2+side*ny*w*.24,x+side*nx*w,y+side*ny*w);
          }else c.lineTo(x+side*nx*w,y+side*ny*w);
        }
      }
      fill(color);
    }
    if(outline&&width>1.4)stroke(width*1.7,shadow);
    stroke(width*1.22,main);
    stroke(width*.88,hot?white:light);
  }
  function lightning(){
    const y=124,pulse=[.12,.15,.18,.38,1.25,1,.54,.31,.76,.42,.26,.18,.13,.07,.04][frame]||0;
    const travel=clamp((frame+.6)/3.6),age=clamp((frame-3)/16);
    const wave=1-(1-age)**3;
    function channel(side){
      const rand=random(seed+side*3271);
      const mirror=rand()>.5?1:-1;
      const bolt=side?[[0,-145],[32,-75],[-23,-67],[20,12],[-14,4],[5,69],[0,y]]:
        [[0,-219],[39,-148],[19,-153],[58,-91],[-23,-54],[5,-29],[-42,32],[-9,17],[-21,63],[0,y]];
      const pts=bolt.map(([x,h],i)=>{
        if(i===bolt.length-1)return [side*100,y,.48];
        const jiggle=sin(i*9+frame*1.84)*8*warp+flow(x,h)*18;
        return [side*100+mirror*x*(.54+warp)+(rand()-.5)*(12+warp*40)+jiggle,
          h+(rand()-.5)*17, i===0?0:.6+rand()*.91];
      });
      const reach=(pts.length-1)*clamp(travel-(side&&travel<1 ? .21 : 0));
      const first=Math.floor(clamp((frame-9)/6)*(pts.length-1));
      const line=pts.slice(first,Math.floor(reach)+1);
      if(reach%1){
        const [a,b]=line.at(-1),[x,h]=pts[Math.ceil(reach)];
        line.push([a+(x-a)*(reach%1),b+(h-b)*(reach%1),.4]);
      }
      const power=pulse*(side ? .51 : 1)*(.57+force*.65);
      if(line.length<2||!power)return;
      for(let i=1;i<pts.length-1;i++){
        const [x,h]=pts[i],s=i%2?mirror:-mirror;
        const dx=s*(kind===1?86+rand()*71:39+rand()*52),dy=35+rand()*64;
        const flick=.68+.31*sin(frame*1.68+i*5);
        const attenuation=clamp(1-er*grain(x,h)*age*2);
        if(i<first||i>=reach||kind===0)continue;
        const w=(kind===1?6.6:2.3)*power**.6*flick*attenuation;
        const j=.24+.2*cos(seed+i*47),slope=sin(seed+i*73);
        const branch=[[x,h,1.4],[x+dx*(j+.24),h+dy*slope*.22,.86],[x+dx*(j+.1),h+dy*.38,1],
          [x+dx*.81,h+dy*(.52-.16*slope),.67],[x+dx*(.8-j*.33),h+dy*.61,.6],[x+dx,h+dy,0]];
        arc(branch,w);
        arc([branch[2],[x+dx*.55,h+dy*.77,.5],[x+dx*.73,h+dy,0]],w*.45,false);
        if(i%2)spark(x,h,.19,w*6,w*.84,light);
      }
      for(const [x,h] of line)aura(x,h,69,main,power*.65);
      if(el){
        for(let i=1;i<line.length-1;i++){
          const [x,y]=line[i];
          const dir=(i+first)%2 ? .62 : PI-.62;
          el.emit(i+first+side*13,x,y,dir,(side?42:68)*Math.sqrt(power));
        }
      }
      arc(line,11*power);
      const [x,h]=line.at(-1);
      if(travel<1)spark(x,h,1.25,29,7,white);
      else if(!first)spark(...pts[0].slice(0,2),.2,power*35,power*5,pale);
    }
    c.scale(.83+.19*force,.83+.19*force);
    if(kind===2){channel(-1);channel(1)}
    channel(0);
    if(frame<3)return;
    // The contact stays anchored while the flare dies, the wave spreads and
    // the ejected specks drop back under gravity.
    c.translate(0,y);
    const rand=random(seed+122),flash=clamp(pulse*1.28),radius=wave*(136+force*66);
    aura(0,0,160,main,1.5*flash);
    for(let j=0;j<7;j++){
      const a=j*tau/7-.42;
      const cut=clamp(1-er*age*grain(cos(a)*125,sin(a)*80)*1.65);
      crescent(radius,radius*.21,a,.9*cut,(1-age)*10,main);
      crescent(radius,radius*.21,a,.74*cut,(1-age)*5,pale);
    }
    for(let i=0;i<60;i++){
      const s=i%2?1:-1,a=rand()*1.43,range=(55+rand()*132)*(.5+force*.71);
      const u=clamp((age-rand()*.12)*(1+rand()*.35));
      const x=s*range*cos(a)*(1-(1-u)**2),h=-range*sin(a)*u*2+u*u*165;
      const k=sin(PI*u)**.45*clamp(1-er*grain(x,h)*u);
      const len=k*(2+rand()**3*21);
      spark(x,h,Math.atan2(165*u-range*sin(a),s*range*(1-u)),len,k*4,i%3?light:white,.19);
    }
    for(let i=0;i<10;i++){
      const s=i%2?1:-1,x=s*flash*(28+rand()*110),h=-flash*(14+rand()*91);
      const tip=[x,h,0],k=flash*(4+rand()*6);
      arc([[0,0,2],[x*.53,h*.26,.72],[x*.41,h*.47,1],tip],k,i%3!==0);
    }
    if(el){
      for(let i=0;i<9;i++){
        const a=-PI*(.04+.92*i/8),k=clamp(age*9)*(1-age)**(el.volt?4:1.5);
        el.emit(40+i,...polar(a,radius*.49),a,k*(i%2?86:141));
      }
    }
    disk(0,0,flash*39,light);disk(0,0,flash*31,white);
    spark(0,0,-.04,181*flash,13*flash,white,.22);
    aura(0,0,105,white,flash);
  }
  function orb(){
    const rand=random(seed),spin=rand()*tau;
    const breath=sin(t+spin),charge=rise*(1-end**2);
    const size=(.73+force*.34)*charge*(1+.035*breath);
    const R=123;
    c.save();c.scale(size,size);
    aura(0,0,234,shadow,1.2);aura(-20,-22,188,main,.86);
    function orbit(front){
      for(let i=0;i<2;i++){
        c.save();c.rotate(spin+i*1.28-.62+.22*breath);
        const y=53+16*cos(t+i*3),a=front?0:PI;
        crescent(195,y,a,PI,4,main);
        crescent(195,y,a,PI,1.4,pale);
        const f=t+i*PI;
        if((sin(f)>0)===front){
          const x=195*cos(f),h=y*sin(f);
          aura(x,h,53,light,1.3);spark(x,h,-.52,29,9,white);
        }
        c.restore();
      }
    }
    if(kind===0)orbit(false);
    if(el)el.rim(R-9,kind===2?23:14,kind===2?97:79,.14*breath);
    // Slipping boundaries divide the shell into irregular, elastic cells.
    // Adjacent cells sample the same boundary, leaving thin membranes.
    const shell=gradient(-6,-9,141,[[0,white],[.27,pale],[.53,light],[.78,main],[1,shadow]]);
    disk(0,0,R,shell);
    const cells=gradient(0,0,128,[[0,light],[.32,shadow],[.69,deep],[1,ink]]);
    const count=[5,7,9][kind],step=tau/count;
    function border(i,u){
      const a=step*i+spin;
      return a+(.16+.13*warp)*step*sin(a*3+t+.95*u)+.13*sin(t+a*2-3*u)
        +(kind===0?1.65:kind===1 ? .34 : -.81)*u;
    }
    for(let i=0;i<count;i++){
      const off=rand()*tau,z=cos(t+off),pulse=sin(t+off);
      const inner=28+rand()*24+z*15,outer=107+11*pulse;
      const points=[];
      const facets=el?.ice ? 9 : 76;
      for(let j=0;j<facets;j++){
        const a=tau*j/facets;
        // Rounded sectors stretch radially as the membrane folds.
        const u=.5+.5*Math.sign(sin(a))*abs(sin(a))**.74;
        const v=.5+(.43+.051*z)*Math.sign(cos(a))*abs(cos(a))**.72;
        const angle=border(i,u)*(1-v)+border(i+1,u)*v;
        const rr=inner+(outer-inner)*u+warp*5*sin(a*3+off+t)+(el?el.edgeWave(a)*19:0);
        points.push(polar(angle,rr));
      }
      poly(points,cells);
      const angle=border(i,.84)+.03;
      const [x,y]=polar(angle,93+z*16);
      if(kind===1){
        const q=border(i,.38)+.5*step;
        disk(...polar(q,inner*.71),Math.max(0,(inner-35)*.24),cells);
      }
      disk(x,y,(1+pulse)*2.4,deep);
    }
    // Thin slivers skim the outer shell. The same flow map is sampled at
    // both ends of the cycle, including during a change of texture.
    for(let j=0;j<16;j++){
      const a=spin+j*tau/16+.13*sin(t+j),r=R+rand()*8;
      const [x,y]=polar(a,r);
      const len=clamp(1-er*grain(x+7*cos(t),y+6*sin(t))*.95);
      crescent(r,r,a,.53*len,1+rand()*6,j%3?pale:main);
    }
    const core=24+4*sin(2*t+.4);
    aura(0,0,87,white,.93);
    disk(0,0,core,white);
    crescent(core+9,core+9,-t,3.83,6,shadow);
    crescent(core+6,core+6,3-t,1.73,5,main);
    if(kind===0){
      spark(0,0,.3,88,12,white,.73);
      orbit(true);
    }else if(kind===1){
      // Curved electrical filaments bridge from the core to the air. Each
      // filament grows and vanishes on its own staggered lifetime.
      for(let i=0;i<7;i++){
        const u=wrap(phase+i*.382),k=sin(u*PI)**2;
        const a=border(i,.8)+.43*u;
        const side=i%2?-1:1;
        const bend=side*(.1+.36*warp);
        const path=[[...polar(a,core*.9),1.6],polar(a-bend,61),polar(a,91),
          polar(a+bend*.3,118),polar(a-bend*.5,146),polar(a-bend,177),[...polar(a+bend*.3,228),0]];
        arc(path,5*k,true,false);
        const [x,y]=path[4];
        aura(x,y,58,light,k*1.23);
        spark(x,y,a,37*k,14*k,white,.8);
        const branch=polar(a-.3*side,184);
        arc([path[4],branch,[...polar(a-.47*side,189),0]],2.3*k);
        spark(...branch,a,12*k,4*k,pale);
      }
    }else if(!el){
      for(let i=0;i<29;i++){
        const u=wrap(phase+rand()),k=sin(u*PI),a=spin+i*tau/29+u*.31;
        const h=(29+rand()**2*79)*k,w=(3+rand()*17)*k;
        c.save();c.rotate(a);c.translate(R-11,0);
        const lean=-h*(.28+warp*.53);
        c.beginPath();c.moveTo(-6,-w*1.9);
        c.bezierCurveTo(13,-w,18,w*.1,h,lean);
        c.bezierCurveTo(h*.38,lean*.3,h*.28,w,0,w*2);
        fill(i%3?main:light);
        poly([[-8,-w*.4],[h*.22,-w*.2],[h*.8,lean*.67],[0,w]],pale);
        c.restore();
      }
    }
    c.restore();
    // Single shots throw off a luminous skin as the centre collapses.
    if(end>0){
      const radius=118+110*end;
      for(let j=0;j<9;j++){
        const a=spin+.698*j+.41*end;
        crescent(radius,radius,a,.68*(1-end),12*sin(PI*end),j%2?light:main);
      }
    }
    for(let i=0;i<57;i++){
      const a=rand()*tau,u=wrap(phase+rand());
      const r=(124+u*(58+rand()*54))*rise+end*39;
      const [x,y]=polar(a+u*.29,r);
      const k=sin(u*PI)*clamp(1-er*grain(x,y)*.87);
      const len=k*(2+rand()**4*17);
      spark(x,y,a+1.1,len,k*5,i%2?white:light,i%7 ? .34 : .95);
    }
  }
  // Lay in the shadow, colour and bright leading edge separately. Keep
  // the broken edge attached to the air flow, not to the arm index.
  function ribbon(samples,layers){
    for(const [lo,hi,color] of layers){
      const left=[],right=[];
      for(const [x,y,dx,dy] of samples){
        left.push([x+dx*lo,y+dy*lo]);right.push([x+dx*hi,y+dy*hi]);
      }
      poly(left.concat(right.reverse()),color);
    }
  }
  function vortex(){
    const rand=random(seed),spin=rand()*tau;
    const size=(.76+.28*force)*rise*(1-end**2);
    c.scale(size,size);
    if(kind===2){funnel(rand,spin);return}
    const arms=kind+2,pitch=tau/arms,eye=kind?40:15;
    // Advancing by exactly one arm pitch per period permutes the arms.
    // Varying speed along a streamline and moving cuts break rigid rotation.
    const angle=(start,u)=>start+spin+phase*pitch+end*3.2
      -(kind?4.5:5.3)*u+.16*sin(t-5*u)+.27*warp*cos(9*u+t);
    const color=gradient(0,0,225,[[0,ink],[.26,deep],[.61,shadow],[1,ink]]);
    const face=gradient(0,0,217,[[0,pale],[.22,main],[.54,shadow],[.8,main],[1,deep]]);
    aura(0,0,225,shadow,1.12);
    if(kind===1){
      disk(0,0,70,gradient(0,0,70,[[0,ink],[.56,ink],[.59,deep],[1,'transparent']]));
      crescent(47,47,t,5.8,8,main);
    }
    for(let i=0;i<arms;i++){
      const points=[];
      for(let j=0;j<=144;j++){
        const u=j/144,a=angle(i*pitch,u);
        const radius=eye+(202-eye)*u+sin(3*a+t)*u*9;
        const [x,y]=polar(a,radius);
        const r=radius+flow(x*.38,y*.38)*22+(el?el.edgeWave(a)*13:0);
        const profile=pow(sin(PI*u),.85)*(.92+.26*cos(a*2+3*u-t));
        const scar=grain(x*.68+8*cos(t),y*.68+7*sin(t));
        const cut=clamp(1-er*(scar-.23)*(1.32+end));
        const width=(kind?50:69)*profile*(.12+.88*cut)*(1-end**2);
        points.push([...polar(a,r),...polar(a,width)]);
      }
      ribbon(points,[[-.85,.43,color],[-.55,.44,face],[.12,.46,light],[.32,.47,white]]);
      // Thin split streams peel away and rejoin the outside of each arm.
      for(let j=0;j<3;j++){
        const trail=[];
        for(let n=0;n<=48;n++){
          const v=n/48,u=.17+j*.21+.38*v;
          const a=angle(i*pitch,u);
          const r=eye+(202-eye)*u+sin(3*a+t)*u*9;
          const k=sin(PI*v)*(.65+.34*cos(a-t));
          trail.push([...polar(a,r+12+k*24),...polar(a,(j+1)*1.72*k)]);
        }
        ribbon(trail,[[-1,1,j===1?pale:main]]);
      }
    }
    // A particle starts on one of the moving arms and is swept into
    // the eye. Fade to zero at both ends of its own wrapped lifetime.
    if(el){
      for(let i=0;i<23;i++){
        const u=wrap(phase+i*.381966);
        const v=.96-.89*u;
        const a=angle((i+u-phase)*pitch,v);
        const r=eye+(202-eye)*v+sin(3*a+t)*v*9;
        const k=sin(u*PI)**.7;
        const offset=el.ice?11*k:0;
        const tilt=el.ice ? .62+.2*sin(i*12):1.13;
        el.emit(i,...polar(a,r+offset),a-tilt,(i%3?57:86)*k,el.ice?-.28:.35);
      }
    }
    // Individual tapered strokes travel faster than the three broad bands.
    for(let i=0;i<77;i++){
      const u=wrap(phase+rand()),a0=rand()*tau;
      const k=sin(PI*u)**.76,thick=i<13?2+rand()*7:.7+rand()*3;
      const extent=(i<13 ? .09 : rand()**3*.061+.004)*k;
      const points=[];
      for(let j=0;j<=20;j++){
        const v=1-u+extent*(j/20-.5);
        // Unlike arms, individual motes cannot swap places at the seam.
        const a=angle(a0,v)-phase*pitch-u*1.53,r=eye+190*v;
        const [x,y]=polar(a,r);
        const width=thick*k*sin(PI*j/20)*clamp(1-er*grain(x,y)*.69);
        points.push([x,y,...polar(a,width)]);
      }
      ribbon(points,[[-1,1,[white,main,pale,light][i%4]]]);
      if(i%12===0){
        const [x,y]=points[10];
        aura(x,y,47,main,k);spark(x,y,-.36,18*k,4*k,white);
      }
    }
    crescent(eye+6,eye+6,-t,4.3,3,pale);
    if(!kind){
      aura(0,0,58,main,1.4);spark(0,0,.11,54,7,white);
    }
  }
  function funnel(rand,spin){
    // Project a helix with a wide mouth and a curved, tapering tail.
    const centre=v=>[39*sin(4*v+t)*v,-113+279*v];
    const helix=(v,a)=>{
      const [x,y]=centre(v),r=17+165*(1-v)**2;
      return [x+r*cos(a),y+.29*r*sin(a)];
    };
    aura(0,-60,205,shadow,.85);
    c.save();c.translate(0,-113);c.scale(1,.29);
    disk(0,0,171,gradient(0,0,171,[[0,ink],[.56,deep],[.85,shadow],[1,main]]));
    for(let i=0;i<4;i++){
      const u=wrap(phase+i*.25),r=158-120*u;
      crescent(r,r,spin+t+1.6*i,5,9*sin(PI*u),light);
    }
    c.restore();
    // Paint the receding half of each turn first. Each end narrows
    // into a point where the spiral turns back behind the cone.
    for(const front of [false,true]){
      for(let j=0;j<8;j++){
        const v0=(j+wrap(phase*2))/8;
        const points=[];
        for(let n=0;n<=80;n++){
          const u=n/80,v=clamp(v0+(u-.5)*.16);
          const a=(front?0:PI)+u*PI+.27*sin(5*v+t);
          const [x,y]=helix(v,a);
          const k=sin(PI*u)**.61*(1-v)**.66*clamp(v0*19)*clamp((1-v0)*19);
          const cut=clamp(1-er*grain(x*.55,y*.55)*.86);
          const w=k*(22+28*cut);
          points.push([x,y+flow(x,y)*15,0,w]);
        }
        ribbon(points,front?[[-.55,1,deep],[-.64,.5,shadow],[-.65,.09,main],[-.67,-.48,pale]]:
          [[-.54,1,ink],[-.57,.43,deep],[-.62,-.35,shadow]]);
      }
    }
    if(el){
      for(let i=0;i<19;i++){
        const v=wrap(phase+i*.381966),a=spin+i*7+v*tau;
        const [x,y]=helix(v,a);
        el.emit(i,x,y,Math.atan2(-.72,cos(a)),94*sin(v*PI)**.5*(1-v*.58));
      }
    }
    for(let i=0;i<28;i++){
      const u=wrap(phase+rand()),a=rand()*tau;
      const r=(160+rand()*46)*(1-.68*u),k=sin(PI*u);
      c.save();c.translate(0,-108+u*u*160);c.rotate(-.08);
      crescent(r,.26*r,a+u*tau,1.2*k,4*k,i%3?light:white);
      c.restore();
    }
    for(let i=0;i<63;i++){
      const v=wrap(rand()+phase),a=rand()*tau+v*10;
      const [x,y]=helix(v,a),k=sin(PI*v)**.6;
      const len=(3+rand()**3*32)*k;
      spark(x+34*cos(a),y+15*sin(a),-.35*cos(a),len,6*k,i%2?light:white,.28);
    }
  }
  c.rotate(p.angle*PI/180);
  if(p.type===3)lightning();
  else if(p.type===4)orb();
  else vortex();
}
