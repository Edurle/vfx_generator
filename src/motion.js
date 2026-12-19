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
  function fire(){
    const jet=kind===1,column=kind===2;
    const rand=stream(12);
    const hot=tint(33,60),gold=tint(43,73);
    const origin=jet?-209:column?-159:-132;
    const length=(jet?417:column?369:318)*(.87+.17*power);
    // Work along the positive x axis. Upright flames are turned at the root.
    const angle=jet?0:-PI/2;
    c.save();c.rotate(angle);
    function position(u){
      const a=u*10-2*t+seed;
      const wave=(.49*sin(a)+.34*sin(1.5*a)+.24*cos(u*24-3*t))*(12+warp*44);
      const x=origin+length*u;
      return [x,wave*(jet?.47:column?.39:1.23)*u-(jet?30*u*u:0)+flow(76*u,45)*16];
    }
    const width=u=>jet?9+78*u**1.45:column?62-22*u+10*cos(8*u-t):117*(1-u**1.36);
    const head=rise*(.945+.05*cos(t+seed));
    const tail=end*.94;
    const live=max(0,head-tail);
    // Successive tongues peel off the body. A packet has zero width at
    // birth and death, including when the loop wraps to the next cycle.
    function tongue(i,side,u,reach,w,bend,layer){
      const q=i*3.3+seed;
      const [x,y]=position(u);
      const foot=side*width(u)*(.37+.26*cos(q))*heat;
      const line=curve(v=>{
        const hook=smooth(v,.44,1);
        const wave=sin(v*5.8+q-t)*v*(11+warp*29);
        return [x+reach*(v-.135*hook*sin(v*3.6+q-t)),
          y+foot+side*(bend*(sin(v*3.01)+.12*hook)+wave)];
      },v=>{
        const holes=er*grain(57*v+12*i,seed*9+14*sin(t-4*v));
        return w*sin(PI*v)**.83*(1.27-.57*v+.15*sin(9*v+q-t)-holes*.58);
      },32);
      // Blend the tangent normals toward the stream axis to keep turns
      // rounded when a tongue becomes wider than its bend radius.
      for(const pt of line){
        const h=hypot(pt[2],pt[3]);
        pt[2]*=.38;pt[3]=.62*h+.38*pt[3];
      }
      band(line,-1.08,1.08,layer?main:deep);
      band(line,-.91,.91,layer?hot:main);
      band(line,-.52,.3,layer?gold:hot);
      if(i%4===0)band(line,-.33,.1,pale);
    }
    const flames=[];
    for(let i=0;i<(jet?16:column?14:10);i++){
      const side=i%2?1:-1;
      const age=wrap(tauFrame+i*.618+seed);
      const k=sin(PI*age)**.79;
      const u=tail+live*(.04+age*(jet?.92:column?.81:.73));
      const w=(12+24*rand())*heat*k*(column?.7:1);
      const reach=min(length*(1.05-u),93+rand()*86)*(jet?1:.88)*rise;
      const bend=(41+rand()*53)*(jet?.14+.89*u:column?.4:.95-.63*u)*k*heat;
      flames.push([i,side,u,reach,w,bend]);
      if(i%3!==1)tongue(i,side,u,reach,w,bend,false);
    }
    if(live>0){
      const line=curve(v=>{
        const u=tail+live*v;
        return position(u);
      },v=>{
        const u=tail+live*v;
        const shape=jet?sin(PI*v**4)**.38:column?sin(PI*v**1.36)**.47:sin(PI*v**.55)**.51;
        const flicker=1+.17*cos(22*u-3*t)+.14*sin(13*u-2*t+seed);
        const tear=er*grain(74*u,10*cos(t-u*7)+72);
        return (width(u)*shape+5*(1-v))*heat*(flicker-.26*tear);
      },86);
      for(const pt of line){pt[3]=hypot(pt[2],pt[3]);pt[2]*=.33}
      band(line,-1.13,1.13,deep);band(line,-1.03,1.03,main);
      band(line,-.86,.52,hot);band(line,-.7,.28,gold);
      band(line,-.27,.16,pale);
      for(const row of flames)if(row[0]%3===1)tongue(...row,true);
      // The jet rolls back along its hot leading edge as smaller wisps
      // detach. Each arc is born and dies at zero thickness.
      if(jet){
        for(let j=0;j<5;j++){
          const z=wrap(tauFrame+j/5),side=j%2?-1:1;
          const [x,y]=position(tail+live*(.64+.3*z));
          const curl=curve(v=>{
            const a=-1.37+v*(3.6+sin(t+j)),r=(54-37*v)*heat;
            return [x+r*cos(a),y+side*(45*heat+r*sin(a))];
          },v=>sin(PI*v)**.88*heat*19*sin(PI*z));
          band(curl,-1.13,1.13,main);band(curl,-.53,.82,hot);band(curl,-.4,.19,gold);
        }
      }
      const core=curve(v=>{
        const u=tail+v*live*.76,[x,y]=position(u);
        return [x,y+sin(11*v-t*2)*width(u)*.26*heat];
      },v=>(jet?12:33)*heat*sin(PI*v)**.78*(.74+.26*sin(9*v-2*t)));
      band(core,-1,1,pale);band(core,-.54,.53,white);
      if(column){
        for(let i=0;i<3;i++){
          const age=wrap(tauFrame+i/3),s=sin(PI*age);
          const spiral=curve(v=>[origin+length*(tail+live*(.64*age+.38*v)),
            heat*(97-38*age)*cos(v*4.7+seed+i*2)],v=>heat*s*14*sin(v*PI)**.67);
          band(spiral,-1,1,main);band(spiral,-.68,.74,hot);band(spiral,.36,.71,white);
        }
        for(const side of [-1,1]){
          const ring=curve(v=>[origin+heat*32*cos(PI*v),side*heat*132*sin(PI*v)],v=>heat*sin(PI*v)*8);
          band(ring,-1,1,main);band(ring,-.66,.4,gold);
        }
      }
      glow(...position(tail+live*.39),121*heat,main,.79);
      glow(...position(tail+live*.74),88*heat,hot,.49);
    }
    for(let i=0;i<56;i++){
      const u=tail+live*wrap(tauFrame+rand());
      const [x,y]=position(u);
      const side=i%2?1:-1;
      const Y=y+side*(width(u)+rand()*72)*(jet?.29+.83*u:1)*rise;
      const k=heat*sin(PI*u)**.68*clamp((235-hypot(x,Y))/34);
      const h=k*(4+rand()**3*21);
      spark(x,Y,.47*sin(u*8+seed+i),h,h*.26,i%3?hot:pale);
    }
    c.restore();
    for(let i=0;i<8;i++){
      const u=tail+live*(.24+i*.093),side=i%2?1:-1;
      const [x,y]=position(u),Y=y+side*width(u)*heat*1.14;
      emit(i,jet?x:Y,jet?Y:-x,angle+side*.97,heat*(50+16*cos(t+i)));
    }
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
