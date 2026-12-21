function waterField(c,drawn,colors){
  const {sin,cos,sqrt,max,abs,min}=Math;
  const {n,N,step,field,light:surface,bead,flame:foam,contour}=celField(c);
  const light=drawn?new Float32Array(surface.length):surface;
  const reflection=colors&&new Float32Array(surface.length);
  function paint(ink,edge,main,sky,glint,t,highlights){
    // A broad cool underside and a second narrow reflected rim. Light
    // follows changes in local thickness, including newly exposed edges.
    for(let j=1;j<n;j++){
      for(let i=1,k=j*N+1;i<n;i++,k++){
        const h=field[k];
        if(h<.45)continue;
        const dx=(field[k+1]-field[k-1])/step;
        const dy=(field[k+N]-field[k-N])/step;
        const facing=(dy+dx*.58)/sqrt(dx*dx+dy*dy+.0025);
        const ripple=.08*sin(i*step*.061+j*step*.027+t)+.07*cos(j*step*.086-t*2);
        const rim=max(0,1-abs(h-.73)*3.2);
        light[k]=min((h-.48)*9,.27+.14*h+facing*.43+rim*.41+ripple);
        if(colors){
          // Bend a pair of moving wave fronts around local changes in
          // thickness. Both phases repeat exactly after a full cycle.
          const x=i*step+46*dx,y=j*step+53*dy;
          const a=.054*x+.031*y+1.2*sin(.049*y-t)+t;
          const b=.019*x-.065*y+.73*cos(.062*x+t)-2*t;
          const caustic=1-abs(sin(a)+.64*cos(b));
          reflection[k]=min((h-.49)*6,caustic+.24*facing-.18*rim);
          if(drawn)surface[k]*=.73+.19*cos(2*a-b)+.18*sin(2*b-a);
        }
      }
    }
    c.save();c.translate(-256,-256);c.scale(step,step);c.lineJoin='round';
    if(colors){
      // Retain partial coverage inside the sheet. Reflections and foam
      // can be opaque without baking the scene into the exported sprite.
      const alpha=c.globalAlpha;
      c.globalAlpha=alpha*.39;
      contour(field,.5,edge,ink,2.3);
      c.clip();
      c.globalAlpha=alpha*.34;contour(light,.28,main);
      c.globalAlpha=alpha*.55;contour(light,.74,sky);
      c.globalAlpha=alpha*.22;contour(reflection,.69,colors.opal);
      c.globalAlpha=alpha*.47;contour(reflection,.92,glint);
      c.globalAlpha=alpha*.91;contour(light,1.045,glint);
      c.globalAlpha=alpha;contour(light,1.19,colors.ivory);
      c.save();c.scale(1/step,1/step);c.translate(256,256);highlights();c.restore();
      if(drawn){
        contour(surface,.51,glint);
        contour(surface,.85,colors.ivory);
      }
      c.restore();return;
    }
    contour(field,.5,edge,ink,3.25);
    c.clip();
    contour(light,.325,main,drawn?null:ink,1.1);
    contour(light,.755,sky);
    if(!drawn)contour(light,1.035,glint);
    contour(light,drawn?1.09:1.16,'white');
    c.save();c.scale(1/step,1/step);c.translate(256,256);highlights();c.restore();
    if(drawn){
      contour(surface,.43,sky);
      contour(surface,.68,glint);
      contour(surface,.95,'white');
    }
    c.restore();
  }
  return {bead,foam,paint};
}

function drawWater(c,p,f,{random,noise,clamp,frames,sustain,element:el,paint:colors}){
  const {PI,sin,cos,abs,atan2,hypot,min,max}=Math,tau=PI*2;
  const kind=p.shape,phase=f/frames,t=phase*tau,warp=p.warp/100,erosion=p.erosion/100;
  const stream=id=>random(p.seed*19001+id*7207);
  const seed=stream(0)()*tau;
  const wrap=x=>x-Math.floor(x);
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  const smooth=(x,a,b)=>{const k=ramp(x,a,b);return k*k*(3-2*k)};
  const grain=(x,y)=>noise(p.texture?'36R':'34R',x+seed*57,y)*(p.texture?1.25:1.64);
  const flow=(x,y)=>warp*(noise('17_NG',x+seed*39+10*cos(t),y+10*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const high=max(r,g,b),delta=high-min(r,g,b);
  const hue=!delta?0:60*(high===r?(g-b)/delta:high===g?2+(b-r)/delta:4+(r-g)/delta);
  const tint=(offset,L)=>'hsl('+(hue+offset*(hue>92&&hue<235?1:-1))+' '+min(100,delta*180)+'% '+L+'%)';
  const main=colors?.body??p.color,ink=colors?.ink??tint(28,17),deep=colors?.shadow??tint(17,41);
  const sky=colors?.face??tint(-11,67),glint=colors?.light??tint(-16,86);
  const {bead,foam,paint}=waterField(c,p.ink,colors);
  const crests=[];
  const bands=[],sparkles=[],holes=[],spray=[],elements=[],landings=[];
  const floor=119,energy=.82+.23*p.force/100;
  const start=sustain?1:smooth(f+1.45,0,5.6),fall=sustain?0:smooth(f,6,16);
  const wet=sustain?1:start*(1-smooth(f,11,19));
  const cut=(x,y,r,aspect,a)=>holes.push([x,y,r,aspect,a]);
  const emit=(id,x,y,a,r)=>{if(el&&r>1)elements.push([id,x,y,a,r])};
  // Curved facets inside the sheet follow the same paths as the jets.
  // Each one tapers at both ends, catching a small specular at its bend.
  function band(at,from,to,w,offset,shade=false){
    if(w<.8||to-from<.02)return;
    const points=[];
    for(let i=0;i<=32;i++){
      const u=i/32,v=from+u*(to-from);
      const [x,y]=at(v),[X,Y]=at(v+.001);
      const a=atan2(Y-y,X-x),nx=-sin(a),ny=cos(a);
      const d=offset+w*.36*sin(u*7+t);
      points.push([x+nx*d,y+ny*d,nx,ny,w*sin(PI*u)**.78*(.86+.33*cos(u*8-t))]);
    }
    bands.push([points,shade]);
  }
  function highlights(){
    for(const [line,shade] of bands){
      function stripe(lo,hi,color){
        c.beginPath();
        for(const [x,y,nx,ny,w] of line)c.lineTo(x+lo*w*nx,y+lo*w*ny);
        for(let i=line.length-1;i>=0;i--){
          const [x,y,nx,ny,w]=line[i];
          c.lineTo(x+hi*w*nx,y+hi*w*ny);
        }
        c.closePath();c.fillStyle=color;c.fill();
      }
      if(colors){
        c.save();c.globalAlpha*=.58;
        stripe(-1,.75,shade?deep:sky);c.restore();
        stripe(-.94,shade?-.79:-.56,shade?colors.opal:glint);
        if(!shade){
          stripe(-.76,-.55,colors.ivory);
          const [x,y,nx,ny,r]=line[Math.round(16+11*sin(t+line[0][0]*.031))];
          if(r>3){
            c.save();c.translate(x-.68*r*nx,y-.68*r*ny);c.rotate(atan2(-nx,ny));
            c.beginPath();c.ellipse(0,0,r*.67,r*.112,0,0,tau);
            c.fillStyle=colors.gold;c.fill();c.restore();
          }
        }
        continue;
      }
      if(p.ink){
        if(shade)stripe(-.64,.84,deep);
        else{
          stripe(-1,.88,sky);
          stripe(-.94,-.45,'#fff');
        }
        continue;
      }
      stripe(-1,1,shade?deep:sky);
      stripe(-1,shade?-.87:-.62,shade?ink:glint);
      if(shade)continue;
      const [x,y,nx,ny,r]=line[Math.round(17+6*sin(t+line[0][0]*.025))];
      if(r<2)continue;
      c.save();c.translate(x-r*nx*.54,y-r*ny*.54);c.rotate(atan2(-nx,ny));
      const halo=c.createRadialGradient(0,0,0,0,0,r*2);
      halo.addColorStop(0,'#ffffffee');halo.addColorStop(1,'#ffffff00');
      c.save();c.globalAlpha*=p.glow/100;c.fillStyle=halo;c.fillRect(-2*r,-2*r,r*4,r*4);c.restore();
      c.beginPath();c.ellipse(0,0,r*.79,r*.34,.15,0,tau);
      c.fillStyle='#fff';c.fill();c.restore();
    }
    for(const [x,y,r] of sparkles){
      c.beginPath();c.ellipse(x-.27*r,y-.4*r,r*.39,r*.25,-.54,0,tau);
      c.fillStyle=colors?.ivory??'#fff';c.fill();
      if(colors){
        c.beginPath();c.arc(x,y,r*.72,.22,1.46);
        c.strokeStyle=glint;c.lineWidth=r*.13;c.stroke();
      }
      if(r>9&&p.glow){
        const halo=c.createRadialGradient(x,y,0,x,y,r*1.35);
        halo.addColorStop(0,'#faffffbf');halo.addColorStop(1,'#d8ffff00');
        c.save();c.globalAlpha*=p.glow/100;c.fillStyle=halo;
        c.fillRect(x-r*1.4,y-r*1.4,r*2.8,r*2.8);c.restore();
      }
    }
  }
  // Short, nearly horizontal discharges spread from each landing site.
  function ripple(x,y,rx,ry,width,q){
    if(width<.14)return;
    for(let i=0;i<4;i++){
      const a=q+PI*i/2;
      const outer=[],inner=[];
      for(let j=0;j<=30;j++){
        const u=j/30,v=a+u*1.48,h=width*sin(PI*u)**.67;
        const k=1+.036*sin(5*v+t)+.018*cos(9*v-t*2);
        const X=x+rx*cos(v)*k,Y=y+ry*sin(v)*k;
        outer.push([X,Y]);inner.push([X-h*cos(v),Y-h*sin(v)]);
      }
      for(const [amount,color] of [[1,deep],[.69,main],[.26,glint]]){
        c.beginPath();for(const [X,Y] of outer)c.lineTo(X,Y);
        for(let j=30;j>=0;j--)c.lineTo(outer[j][0]*(1-amount)+inner[j][0]*amount,outer[j][1]*(1-amount)+inner[j][1]*amount);
        c.closePath();c.fillStyle=color;c.fill();
      }
    }
  }
  // Advection along a material line. Its travelling narrow points separate
  // the stream into packets, then empty space opens between the packets.
  function thread(id,at,lo,hi,radius,rough){
    if(hi<=lo)return;
    const q=seed+id*13.5;
    // The steep trailing ends of the fountain move furthest per sample.
    const count=id>=20?Math.max(48,Math.ceil((hi-lo)*220)):56;
    for(let i=0;i<=count;i++){
      const v=lo+(hi-lo)*i/count;
      const [x,y]=at(v);
      const wave=31*v-2*t+q,tear=grain(v*65+id*18,38+9*cos(t+v*4));
      const k=1+.16*sin(wave)+.1*sin(2.5*wave)+.13*cos(v*15-t+q);
      const motion=p.ink?.56+.44*k:k;
      const w=radius(v,i/count)*max(0,motion-rough*erosion*tear);
      if(w<2.6&&id>=20)continue;
      const d=warp*(4*sin(25*v+q-t)+3*cos(41*v-t*2+q));
      bead(x+d,y+flow(x*.32,y*.32)*13,w);
    }
  }
  // Small packets shear away from the outer lip. The separation grows
  // along the local normal and gravity turns the tips back down.
  function flecks(id,at,lo,hi,n,strength,side){
    const rng=stream(90+id);
    for(let j=0;j<(p.ink?n*.45:n);j++){
      const v=wrap(phase*2+rng()),u=lo+(hi-lo)*v;
      const size=(2+7*rng()**2)*strength*sin(PI*v)**.62;
      const [x,y]=at(u),[X,Y]=at(u+.001);
      const a=atan2(Y-y,X-x);
      const d=(18+63*rng())*side*sin(PI*v)**.7*strength;
      const px=x-d*sin(a),py=y+d*cos(a)+28*v*v;
      const r=size*clamp((233-hypot(px,py))/22);
      if(r>3)bead(px,py,r,1.52,a);
      else if(r>.7)spray.push([px,py,r,1.5,a]);
    }
  }
  // Break the crest into small fans. The leading drop outruns the foam,
  // stretches along its path and falls back under gravity.
  function spindrift(id,at,lo,hi,size,side){
    if(!colors||hi<=lo||size<.4)return;
    const rng=stream(430+id);
    for(let i=0;i<9;i++){
      const u=wrap(phase*2+rng()),v=lo+(hi-lo)*(.22*u+.78*rng());
      const [x,y]=at(v),[X,Y]=at(v+.001);
      const a=atan2(Y-y,X-x);
      const dx=cos(a),dy=sin(a),speed=(.75+rng())*size;
      const vx=(1.7*dx-side*dy)*speed,vy=(1.7*dy+side*dx-1.58)*speed;
      const d=size*(1.12+.47*rng()),scale=.66+erosion*.67;
      const px=x-side*dy*d+vx*u,py=y+side*dx*d+vy*u+2.52*size*u*u;
      const k=sin(PI*u)**.76*clamp((232-hypot(px,py))/29);
      const r=k*scale*size*(.085+.16*rng());
      if(r<.4)continue;
      const tilt=atan2(vy+5.04*size*u,vx);
      spray.push([px,py,r,1.18+1.31*(1-u),tilt]);
      if(i%3===0)spray.push([px-.11*vx,py-.11*vy,r*.41,1.25,tilt]);
    }
  }
  // Drops leave a moving source with a launch velocity. The flight time is
  // solved against the pool so that a new ring starts exactly on contact.
  function scatter(id,n,source,delay,span){
    const rng=stream(150+id);
    for(let i=0;i<n;i++){
      const birth=delay+rng()*span;
      const time=sustain?wrap(phase-birth/frames+i*.618034)*frames:f-birth;
      const [x0,y0,vx,vy]=source(rng,i);
      const size=(1.5+8.5*rng()**2)*(1+erosion*.34);
      const g=9.6+2.2*rng();
      const flight=(Math.sqrt(vy*vy+2*g*(floor-y0))-vy)/g;
      if(time<=0||flight<=0)continue;
      if(time>=flight){
        const u=(time-flight)/min(4.5,frames-flight),x=x0+vx*flight;
        if(u<1&&abs(x)<183&&size>4){
          landings.push([x,floor+9*sin(i),u,size]);
          for(const side of [-1,1]){
            const r=sin(PI*u)*size*.58;
            bead(x+side*size*u*2.4,floor-u*(1-u)*size*9,r);
          }
        }
        continue;
      }
      const x=x0+vx*time,y=y0+vy*time+.5*g*time*time;
      const angle=atan2(vy+g*time,vx);
      const rad=size*smooth(time,0,.91)*min(1,(230-hypot(x,y))/18);
      if(rad<.5)continue;
      const stretch=1+min(1.3,hypot(vx,vy+g*time)*.024);
      if(rad>3){
        bead(x,y,rad,stretch,angle);
        if(rad>5)sparkles.push([x,y,rad]);
      }
      else spray.push([x,y,rad,stretch,angle]);
    }
  }

  function splash(){
    const rng=stream(1);
    // A ragged crown: each finger has its own apex and momentum. The web
    // between adjacent fingers collapses sooner than the thick tips.
    const jets=p.ink?[[-179,115],[-113,171],[-55,278],[92,205],[166,150]]:[[-171,109],[-103,200],[-51,290],[41,162],[102,231],[183,105]];
    const paths=jets.map(([dx,h],i)=>{
      const q=seed+i*2.44;
      const height=energy*(h+39*(rng()-.5))*(sustain?.84+.15*cos(q+t):1);
      const side=dx<0?-1:1,wait=rng()*1.2;
      const age=sustain?.86+.11*sin(t+q):max(0,(f+.6-wait)/(4.6+h*.006));
      const speed=age*(2-age),rise=clamp(speed);
      const reach=dx*(.89+.2*rng())*(sustain?1+.1*cos(q+t):min(age**.8,1.21));
      const turn=(14+45*rng())*side+(p.ink?side*(i===2?152:i===3?74:38):0);
      const at=v=>[reach*(p.ink?.23+.77*v:v)+turn*(v*v-v)*rise+9*warp*sin(v*8+q-t)*v,
        floor-11-height*rise*(v+(p.ink?.235:.22)*sin(PI*v))+14*v*sin(q+v*4-t)];
      const release=sustain?0:smooth(age,1.02,1.86);
      const k=smooth(age,0,.65)*(1-smooth(age,1.34,2.06));
      const width=(i===2?38:21+11*rng())*k*(p.ink?(i===2?1.26:1.02):1);
      thread(i,at,release,1,(v,u)=>width*(1.14-.72*v)*(.68+.35*sin(PI*u)),
        .25+.97*release);
      flecks(i,at,.41,1.17,6,k*rise,side);
      spindrift(i,at,max(.55,release),1,width*.55,-side);
      band(at,max(.02,release),.94,width*.34,side*width*.15,true);
      band(at,max(.15,release),.99,width*(p.ink?.39:.29),-width*.24);
      const [x,y]=at(1);
      if(p.ink){
        froth(at,max(.63,release),1,width*.42,width*.32,side,.2*i);
      }
      if(p.ink&&(i===2||i===3)){
        const size=width*rise;
        crests.push([phase+i*.23,...at(.74),side*size*(1.53+.33*cos(q+t)),size*(1.25+.24*sin(q+t)),side*(-.19+.19*sin(q+t))]);
      }
      bead(x,y,width*.56);
      sparkles.push([x,y,width*.54]);
      emit(i,x,y,atan2(-height,dx),width*2.26);
      return at;
    });
    for(let i=0;i<paths.length-1;i++){
      const power=start*(1-smooth(fall,.03,p.ink?.41:.54));
      if(power<.2)break;
      for(let j=1;j<9;j++){
        const v=j/9;
        const lip=(.92-(colors ? .51 : p.ink?.32:.48)*sin(PI*v)**.61+.11*cos(t+i*3+v*4))*power;
        const at=u=>{
          const a=paths[i](u),b=paths[i+1](u);
          return [a[0]*(1-v)+b[0]*v,a[1]*(1-v)+b[1]*v];
        };
        for(let k=0;k<=12;k++){
          const u=lip*k/12;
          const [x,y]=at(u);
          bead(x,y+7*sin(3*v+8*u+t),((p.ink?22:15)+4*sin(17*u-t+i))*power*(1-.32*u));
        }
        if(j===5){
          const u=wrap(phase+seed+i*.21);
          const [x,y]=at(lip*(.32+.59*u));
          cut(x,y,((colors?18:p.ink?8:12)+17*fall)*erosion*power*sin(PI*u),2.2,-2.5+i*.45);
        }
      }
    }
    // Shorter, forward-facing lips fold towards the viewer.
    for(const side of [-1,1]){
      const at=p.ink?v=>[side*(22+133*v)*start,
        floor-(side===1?97:57)*sin(v*2.86)*start*(1-fall)+11*cos(v*6+t)*start]:
        v=>[side*(31+136*v)*start,floor-110*sin(v*2.25)*start*(1-fall)+16*cos(v*5+t)*start];
      thread(9+side,at,0,1,v=>23*wet*(1-.57*v),.36+.8*fall);
      band(at,0,.96,10*wet,-side*7);
      if(p.ink){
        froth(at,.14,.87,11*wet,10*wet,side,.44*side+1);
        if(!sustain)rebound(76*side,9.2+.65*side,67+19*side,96*side);
      }
    }
    scatter(1,p.ink?34:65,(rand,i)=>{
      const side=i%2?1:-1;
      const vx=side*(6+rand()*19);
      return [side*rand()*73,floor-13-rand()*34,vx,-(38+rand()*38)*(1-abs(vx)*.006)*energy];
    },-.65,3.7);
  }

  function fountain(){
    // Continuous supply up the centre, then a slower, heavier cap that
    // rolls outwards, stretches into arches and rains back into the pool.
    const rng=stream(18);
    const power=sustain?.97+.03*sin(t):start*(1-smooth(f,7,15));
    for(let i=0;i<3;i++){
      const at=v=>[(p.ink?22:14)*(i-1)*v+warp*24*sin(7*v-t+seed+i)*v,
        floor-300*v*power*energy+8*sin(i*3+v*15-t)*v];
      thread(i,at,0,1,v=>power*(17-3*v+5*cos(v*12-t*2)+(p.ink?7*v**3:0)),.34);
      band(at,.02,.98,power*8,(i-1)*6,i===2);
    }
    for(let i=0;i<6;i++){
      const side=i%2?-1:1;
      const reach=side*((p.ink?196-i*19:183-i*17)+20*(rng()-.5));
      const q=i*2.87+seed;
      const h=(139+i*30+27*rng())*energy*(sustain?.94+.06*sin(t+q):1);
      const arc=v=>p.ink ? .03+.97*v+(.18+.017*i)*sin(PI*v)**2 : 1.52*v-.52*v*v;
      const at=v=>[reach*arc(v)+13*v*sin(10*v+q-t)*warp,
        floor-4*v*(1-v)*h+12*v*sin(q+v*7-t)];
      const head=sustain?.93+.07*cos(t+q):clamp((f+.3-i*.09)/(6.3+.63*i));
      const tail=sustain?0:ramp(f,4.8,12.6+i*.67);
      const k=sustain?1:smooth(head,0,.27)*(1-smooth(tail,.51,1));
      flecks(20+i,at,max(.14,tail),min(head*1.28,.92),9,k,-side);
      spindrift(20+i,at,max(.31,tail),min(.74,head),k*(9+i),-side);
      thread(20+i,at,tail,head,(v,u)=>k*(14+(p.ink?15:9)*sin(PI*v)**2)*(1-.67*v)*(.89+.2*sin(PI*u)),.18+.6*head+.85*tail);
      band(at,tail,min(.8,head),k*7,side*5,true);
      band(at,max(.19,tail),head,k*6,-side*4);
      const [x,y]=at(head);
      if(p.ink){
        froth(at,max(tail,.28),min(head,.78),k*(5+1.5*i),k*(14+i),side,.17*i);
        if(!sustain&&i<4)rebound(reach,6.3+.72*i,33+i*4,-side*57);
      }
      if(p.ink&&i>=4){
        const size=k*smooth(head,.21,.57)*(1-smooth(tail,.22,.65))*(.87+.17*cos(t+q));
        crests.push([phase+i*.31,...at(.29),side*119*size,(29+i*6)*size,side*.13]);
      }
      bead(x,y,k*(18-9*head));
      sparkles.push([x,y,k*(17-9*head)]);
      emit(i,...at(min(head,.55)),side*.94-PI/2,k*51);
      for(let j=0;j<10;j++){
        const u=sustain?wrap(phase+j/10+q):ramp(f-j*.54,0,9+i*.68);
        const [x,y]=at(u);
        const r=(1.8+7*rng()**2)*sin(PI*u)**.4;
        const dx=(rng()-.5)*101*u;
        const dy=(rng()-.5)*54*u;
        bead(x+dx,y+dy,r,1+.72*abs(2*u-1),atan2(2*u-1,side*.23));
      }
    }
    scatter(2,p.ink?28:52,(rand,i)=>[(rand()-.5)*53,-112+65*rand(),(i%2?1:-1)*(1+rand()*16),-15-rand()*29],2,5);
  }

  // Small lobes coalesce in a separate foam layer. Move the highlights
  // along the same path as the water so the caps turn with the stream.
  function froth(at,lo,hi,size,offset,side,phaseOffset){
    if(size<1||hi<=lo)return;
    for(let j=0;j<17;j++){
      const u=wrap(j/17+phase+phaseOffset),v=lo+(hi-lo)*u;
      const [x,y]=at(v),[X,Y]=at(v+.001);
      const a=atan2(Y-y,X-x),nx=side*sin(a),ny=-side*cos(a);
      const d=offset*(1+.13*cos(9*v-2*t))+size*.21*sin(j*7.4);
      const r=size*sin(PI*u)**.55*(.73+.26*cos(j*4))*(colors ? .76+.16*sin(5*j-t) : 1);
      const px=x+d*nx,py=y+d*ny;
      bead(px,py,r,1.36,a);
      foam(px+.19*r*nx,py+.19*r*ny,r*.95,1.46,a,1);
      if(j%4===0)spray.push([px+nx*r*1.68,py+ny*r*1.68,r*.16,1.35,a]);
    }
  }

  // Recoil of the sheet on impact. The root drains before the tip.
  function rebound(x,delay,height,reach){
    const age=ramp(f,delay,delay+7.6);
    if(age<=0||age>=1)return;
    const lift=4*age*(1-age)*height*energy;
    const width=lift*.18;
    const at=v=>[x+reach*(1-(1-age)**2)*v,
      floor-4-lift*(1.8*v-.92*v*v+.09*sin(6*v+seed)*v)];
    const tail=smooth(age,.43,.96);
    thread(16,at,tail,1,v=>width*(1.74-1.18*v),.28+tail);
    band(at,tail,.95,width*.52,0);
    froth(at,max(.38,tail),1,width*.69,width*.27,Math.sign(reach),.41);
    landings.push([x,floor+6,age,abs(reach)*.17]);
  }

  function breaker(){
    // The back remains attached while the nose overtakes it. Once the
    // nose hits the pool the remaining face folds onto that contact.
    const curl=sustain?.83+.14*sin(t+seed):smooth(f,2,6.3);
    const drop=sustain?.09+.07*cos(t+seed):smooth(f,5.25,8);
    const crash=sustain?0:smooth(f,5.8,10.2);
    const lift=sustain?.96+.04*sin(t):start*(1-smooth(f,6.4,12.3));
    const run=sustain?13*sin(t+seed):-91+99*smooth(f,.3,6)+58*crash;
    const h=lift*energy;
    const top=263+11*sin(t+seed);
    const nose=137-62*curl+41*drop,depth=(top-15-131*curl)*(1-drop);
    const bend=(v,a,b,d,e)=>{
      const q=1-v;
      return a*q*q*q+3*b*v*q*q+3*d*v*v*q+e*v*v*v;
    };
    function arc(u){
      // Reveal the rising back first. A thinning neck separates the
      // falling cap before it can close into a ring.
      const s=u*(.25+.75*start);
      const back=s<.53,v=back?s/.53:(s-.53)/.47;
      const x=back?bend(v,-148+81*crash,-44+68*crash,-153+213*crash,22+96*crash):
        bend(v,22+96*crash,125,151+33*curl-62*drop,nose);
      const y=back?bend(v,0,42,top-11,top):
        bend(v,top,top+8,(top-14-153*curl)*(1-drop),depth);
      return [(x+run)*(.08+.92*start)+warp*12*sin(seed+13*u-2*t),
        floor-h*(y+warp*12*cos(u*17-t+seed))*(1-.66*crash*smooth(u,.16,.65))];
    }
    // Feed the translating crest from a broad base, with darker folds
    // in the trough and a thin, travelling reflection on the back.
    for(let i=0;i<5;i++){
      const at=v=>{
        const [x,y]=arc(.49*v);
        const foot=(-158+i*38)*start+94*crash;
        return [foot+(x-foot)*v,y-5*i*(1-v)*lift];
      };
      thread(i,at,0,1,v=>lift*(32+9*sin(6*v+t+i)),.21+.65*crash);
      if(i%2===0)band(at,.03,.98,(i===2?13:21)*lift,0,i!==2);
    }
    const width=v=>lift*((colors?36:43)+10*cos(11*v-2*t)+14*smooth(v,.63,1));
    const tear=crash*(1.1+.6*erosion);
    const split=sustain?0:smooth(f,5.95,7.74);
    const neck=u=>max(0,1-split*(1.24+.56*erosion)*sin(PI*ramp(u,.46,.86))**2);
    thread(7,arc,0,1,v=>width(v)*neck(v)*max(0,1-tear*smooth(v,.32,.65)),.24+crash);
    const crest=lift*(1-crash);
    band(arc,.17,.89,18*crest,17*crest,true);
    band(arc,.08,.66,12*crest,-22*crest);
    band(arc,.61,.99,13*crest,0);
    froth(arc,.35,.78,18*crest*(1-split),41*crest,1,.16);
    froth(arc,.71+.17*split,1,26*crest,33*crest,1,.61);
    flecks(11,arc,.39,.95,26,crest,-1);
    spindrift(11,arc,.36,.76,32*crest,-1);
    spindrift(12,arc,.77,.98,23*crest,-1);
    crests.push([phase,...arc(.29),135*crest,95*crest,-.53]);
    for(let i=0;i<7;i++){
      const v=wrap(phase+i/7),u=.34+.64*v;
      const [x,y]=arc(u),[X,Y]=arc(u+.001),a=atan2(Y-y,X-x);
      const size=crest*sin(PI*v)*neck(u);
      cut(x-24*sin(a),y+24*cos(a),13*size*erosion,1.85,a);
      emit(i,x+36*sin(a),y-36*cos(a),a-PI/2,68*size);
    }
    scatter(5,19,rand=>[run+61+61*rand(),-117+56*rand(),4+rand()*14,-18-20*rand()],3.7,3);
    if(sustain)return;
    // Carry a few parcels across the opening neck on their original
    // trajectories. A second fan starts when the falling nose lands.
    const release=smooth(f,5.8,7.4)*(1-smooth(f,8.2,10.2));
    for(let i=0;i<9;i++){
      const u=.5+.04*i;
      const [x,y]=arc(u);
      const r=(6+9*sin(i*4+seed)**2)*release;
      const px=x+release*(12*i-35),py=y+release*(11+24*cos(4*i));
      bead(px,py,r,1.7,.81+.11*i);
      sparkles.push([px,py,r]);
    }
    rebound(96,6.65,127,111);
    rebound(93,7.2,107,-157);
    rebound(70,7.5,142,28);
    scatter(6,43,rand=>[78+42*rand(),floor-7,rand()*36-18,-18-rand()*38],7,2);
  }

  function wave(){
    // Circular lip with a moving centre. Its front outruns the foot;
    // after overturning, the detached tongue falls into a second splash.
    const rise=sustain?.95+.045*sin(t):start*(1-smooth(f,7,15));
    const run=sustain?13*sin(t+seed):62*(smooth(f,0,11)-.67);
    const tip=sustain?.726+.065*sin(t+seed):.16+.84*smooth(f,0,8.5);
    const fallLip=sustain?.035+.03*cos(t):smooth(f,5.5,11);
    // Once the crest makes contact the collapse travels back up the
    // sheet. Let the front stretch down before thinning and breaking.
    const crash=sustain?0:smooth(f,5,11.5);
    function arc(v){
      const a=-3.58+v*5.74,rad=157-78*v;
      const push=crash*(85*sin(PI*min(1,v*1.62))-48*smooth(v,.41,.72));
      const x=(run+25+rad*cos(a)+16*sin(12*v-t+seed)*warp+push)*(.59+.41*start);
      const gravity=fallLip*(92*v*v+172*smooth(v,.25,.77));
      const y=floor-rise*max(4,(141-rad*sin(a))*energy-gravity);
      return [x,y];
    }
    const core=v=>(51-30*v+7*cos(v*22-2*t)+4*cos(v*36+t))*rise;
    const breakUp=sustain?.18+.14*cos(t):smooth(f,6,10);
    // Water drawn up along the back leaves a hollow beneath the lip.
    for(let i=0;i<5;i++){
      const at=v=>{
        const [x,y]=arc(v*min(tip,.415));
        return [x+(-98+(i-2)*26-x)*(1-v)**2,
          floor+(y-floor)*(1-(1-v)**2)+8*(1-v)*sin(i*4+v*7-t)];
      };
      thread(i,at,0,1,v=>(31+9*sin(5*v+t+i))*rise,.13);
      band(at,.02,.87,rise*(i%2?12:16),0,i%2===0);
    }
    thread(7,arc,0,tip,v=>core(v)*(1-breakUp*smooth(v,.29,.59)),.33+.8*fall);
    // The lip rolls over the faster outside layer, then tears off.
    const lip=v=>{
      const [x,y]=arc(v);
      const a=-3.58+v*5.74,d=rise*(27+13*sin(19*v-2*t));
      return [x+d*cos(a),min(floor,y+d*sin(a)+breakUp*94*v*v)];
    };
    if(tip>.28){
      thread(11,lip,.28,tip,(v,u)=>rise*(12+12*u)*(1-.93*breakUp),.86+breakUp);
      band(lip,.28,tip,10*rise,-4);
      flecks(11,lip,.24,tip,22,rise,-1);
    }
    for(let i=0;i<21;i++){
      const v=wrap(phase+i*.618);
      const u=tip*(.31+.69*v);
      const [x,y]=arc(u),a=-3.58+u*5.74;
      const d=core(u)*(.94+.52*cos(seed+i*4))*(1-breakUp*smooth(u,.38,.82));
      const k=sin(v*PI)**.61;
      const h=k*rise*(9+15*cos(i)**2)*(1-breakUp*smooth(u,.4,.7));
      bead(x+d*cos(a),y+d*sin(a),h,1.3,a+PI/2);
      if(i%3===0)sparkles.push([x+d*cos(a),y+d*sin(a),h*.72]);
      if(i%3===1)emit(i,x+d*cos(a),y+d*sin(a),a+.23,h*3.9);
      if(i%2===1)cut(x-.49*d*cos(a),y-.49*d*sin(a),h*.68*erosion,2.2,a+PI/2);
    }
    // A shorter, heavier fold rolls forward at impact.
    if(crash>0){
      const fold=v=>[-12+175*v+12*sin(t+v*9),floor-(118+47*sin(6*v+t))*sin(PI*v)*crash*rise+9*sin(v*12+t)];
      thread(14,fold,0,1,v=>crash*rise*(43-23*v),.61);
      band(fold,.08,.93,14*rise*crash,-8);
    }
    band(arc,.04,tip,11*rise,14*rise,true);
    band(arc,.12,tip*.81,9*rise,-8*rise);
    band(arc,tip*.52,tip,8*rise,-29*rise);
    scatter(5,52,rand=>[run+59+82*rand(),-131+67*rand(),4+rand()*14,-17-23*rand()],3.3,4);
    spindrift(11,arc,.36,.82,29*wet,-1);
    if(!sustain)scatter(6,44,rand=>[61+68*rand(),floor,rand()*34-17,-26-rand()*28],6.8,2);
  }

  c.rotate(p.angle*PI/180);
  const scale=.76+.25*p.force/100;
  c.scale(scale,scale);
  const spread=sustain?.94+.05*cos(t):(.19+.81*start)*(.83+.24*smooth(f,3,18));
  const ring=sustain?1:(.46+.54*start)*(1-smooth(f,14,20));
  c.save();
  if(colors)c.globalAlpha*=.59;
  ripple(0,floor,185*spread,37*spread,8*ring,.6*sin(t));
  c.restore();
  if(kind===0)fountain();
  else if(kind===1)splash();
  else if(p.ink)breaker();
  else wave();
  for(let i=0;i<=27;i++){
    const v=i/27,a=t+v*11;
    const x=151*spread*(2*v-1);
    const y=floor+(9*sin(a)+13*sin(v*PI))*start;
    const h=wet*(10+5*sin(v*PI)+5*cos(27*v+t))+5*(1-wet)*ring;
    bead(x,y,h,1.48);
  }
  band(v=>[spread*266*(v-.49),floor+start*(10+7*sin(5*v+t)+8*sin(PI*v))],0,1,8*wet,0);
  for(const crest of crests){
    const at=inkFoam(...crest,bead,spray);
    if(!at)continue;
    const h=crest[4];
    band(at,.09,.81,h*.118,-h*.058);
  }
  for(const [x,y,r,aspect,a] of holes)bead(x,y,r,aspect,a,true);
  paint(ink,deep,main,sky,glint,t,highlights);
  for(const [x,y,r,aspect,a] of spray){
    c.beginPath();c.ellipse(x,y,r*aspect,r,a,0,tau);
    c.fillStyle=r>1.8?sky:glint;c.fill();
    if(colors&&r>1.4){
      c.beginPath();c.ellipse(x-r*.15,y-r*.29,r*aspect*.57,r*.4,a,0,tau);
      c.fillStyle=colors.ivory;c.fill();
    }
  }
  for(const [x,y,u,h] of landings)ripple(x,y,u*h*4.3,u*h,sin(u*PI)*3,.2+u);
  for(const args of elements)el.emit(...args);
  ripple(0,floor+17,141*spread,22*spread,6*ring,-.42+.22*sin(t));
}
