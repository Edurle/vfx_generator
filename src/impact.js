// Shared drawing tools for angular cel effects. The two choreographies below
// use different clocks and independent, seeded tracks for each piece of ink.
function drawImpact(ctx, p, f, {random,noise,clamp,polar,element:el}) {
  const {PI,cos,sin,abs,pow}=Math, tau=2*PI;
  const ramp=(a,b,x=f)=>clamp((x-a)/(b-a));
  const smooth=(a,b,x=f)=>{const t=ramp(a,b,x);return t*t*(3-2*t)};
  const strength=p.force/100, warp=p.warp/100, erosion=p.erosion/100;
  const seed=p.seed*17497+p.type*431;
  const stream=id=>random(seed+id*104729);
  const phase=stream(0)()*tau;
  const texture=(u,v)=>clamp(noise(p.texture?'36R':'34R',u+phase*25,v)*(p.texture?1.18:1.57));
  const scatter=(u,v)=>warp*(noise('17_NR',u+phase*35,v)-.5);

  const [r,g,b]=p.color.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
  const hi=Math.max(r,g,b),delta=hi-Math.min(r,g,b);
  const hue=delta===0?0:60*(hi===r?(g-b)/delta:hi===g?2+(b-r)/delta:4+(r-g)/delta);
  const sign=hue>140&&hue<230?-1:1;
  const tint=(offset,l)=>'hsl('+(hue+sign*offset)+', '+Math.min(100,delta*200)+'%, '+l+'%)';
  const ink=tint(-25,14),dark=tint(-21,32),edge=tint(-14,50),main=p.color;
  const hot=tint(20,66),pale=tint(24,88),white='#fff';
  const gradient=(brush,colors)=>{
    colors.forEach((color,i)=>brush.addColorStop(i/(colors.length-1),color));return brush;
  };
  const line=(x,y,X,Y,...colors)=>gradient(ctx.createLinearGradient(x,y,X,Y),colors);
  function glow(x,y,r,color,amount){
    if(!p.glow||r<=0||amount<=0)return;
    const brush=ctx.createRadialGradient(x,y,0,x,y,r);
    brush.addColorStop(0,color);brush.addColorStop(.22,color);brush.addColorStop(1,'transparent');
    ctx.save();ctx.globalAlpha*=clamp(amount*p.glow/100);ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=brush;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  function fill(color){
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  function polygon(pts,color){
    ctx.beginPath();for(const pt of pts)ctx.lineTo(...pt);fill(color);
  }
  function disc(r,color){
    if(r<=0)return;
    ctx.beginPath();ctx.arc(0,0,r,0,tau);fill(color);
  }
  function circle(r,width,color){
    if(r<=0||width<.1)return;
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  // A shard pulled lengthwise, with one barbed edge and a second facet.
  function flake(x,y,a,length,h,color,facet){
    if(length<=.15||h<.08)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(length,h);
    ctx.beginPath();ctx.moveTo(-.61,.13);
    ctx.quadraticCurveTo(-.23,-.17,-.04,-1);
    ctx.lineTo(.065,-.56);ctx.lineTo(.57,0);
    ctx.quadraticCurveTo(.2,-.025,-.12,.96);
    ctx.lineTo(-.1,.46);fill(color);
    if(facet)polygon([[-.31,.08],[-.036,-.52],[.41,-.05],[-.096,.39]],facet);
    ctx.restore();
  }
  function glint(x,y,a,r,color){
    if(r<.5)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(1,0);
    ctx.bezierCurveTo(.085,.026,.04,.06,0,.68);
    ctx.bezierCurveTo(-.03,.06,-.08,.02,-.94,0);
    ctx.bezierCurveTo(-.08,-.02,-.03,-.06,0,-.68);
    ctx.bezierCurveTo(.04,-.06,.085,-.026,1,0);
    fill(color);ctx.restore();
  }

  // HIT. The radial pressure lines arrive first. The silhouette is built
  // from individual cusps; the cross-axis collapses before the main axis.
  function hit(){
    const cross=p.shape===0,heavy=p.shape===2;
    const rnd=stream(1);
    const heading=(cross?-.76:heavy?-.16:-.36)+(rnd()-.5)*.26;
    ctx.rotate(heading);
    const reach=.74+.26*strength;
    const punch=[.20,.12,.48,.98,1,.97,.92,.83,.65,.41,.24,.09,0][f]||0;
    const bulk=[.24,.14,.38,.78,1,.88,.46,.22,.116,.054,.02][f]||0;
    const after=1-smooth(5,12);
    const burst=clamp((f-1)/3),hotFrame=f===4;
    const shock=[28,16,32,53,73,91,108,125,142,156,166,173][f]||0;
    const radius=shock*(heavy?1.16:1)*reach;
    const center=(heavy?53:cross?41:48)*bulk*reach;
    const sparkle=smooth(1,3)*(1-smooth(5,10));
    glow(0,0,(64+148*burst)*reach,edge,1.16*after);
    glow(0,0,(54+82*burst)*reach,main,.74*after);
    if(sparkle>0){
      const intensity=(hotFrame?1:.87)*sparkle;
      ctx.save();ctx.globalAlpha*=intensity;
      circle(radius,hotFrame?6:3.2,f<=5?pale:main);
      circle(radius*.77,1.2,hot);
      circle(radius*1.36,.85,main);
      const ticks=stream(3);
      for(let j=0;j<14;j++){
        const a=tau*(j+ticks()*.46)/14+phase;
        const x=radius*(.54+.58*ramp(4,8));
        const length=radius*(1.15+ticks()*.98);
        ctx.save();ctx.rotate(a);
        polygon([[x,0],[radius,-1.7*intensity],[length,0],[radius,1.7*intensity]],j%3?hot:white);
        ctx.restore();
        if(j%3===0)glint(...polar(a,radius),a,26*intensity,white);
      }
      ctx.restore();
    }
    // The secondary blast follows the actual hit axes. Crystals hang
    // briefly then fall, heat rises and electrical forks die out first.
    if(el){
      const tracks=stream(95);
      for(let j=0;j<17;j++){
        const a=(heavy?tau*j/17:cross?j*PI/2:j*PI)+(tracks()-.5)*(heavy?.26:1.32);
        const t=ramp(1.8+tracks()*2,el.volt?11:17);
        const flash=smooth(0,.21,t)*(1-smooth(el.ice ? .49 : .28,1,t));
        const len=flash*(59+tracks()*77);
        const dist=(19+152*(1-(1-t)**2)*(.58+tracks()*.48))*reach;
        const [x,y]=polar(a,dist);
        const drift=t*t*(el.ice?88:el.fire?-91:0);
        el.emit(j,x+sin(heading)*drift,y+cos(heading)*drift,a+(el.ice?2.4*t*t:.17*sin(t*PI)),len);
      }
    }
    // Off-axis extensions carry momentum after the centre has snapped shut.
    const jets=stream(4);
    for(let j=0;j<(el?0:heavy?7:9);j++){
      const a=heavy?tau*(j+.52*jets())/7:(j%2?PI:0)+(j%3-1)*.46+(jets()-.5)*.21;
      const launch=jets()*1.45+2.45;
      const t=ramp(launch,launch+9);
      const len=(heavy?134:85)*(.62+jets()*.52)*reach*
        smooth(0,.15,t)*(1-smooth(.32,1,t));
      const h=len*(heavy?.22:.083)*(.66+.6*jets());
      const d=(57+(120+32*jets())*(1-(1-t)**2))*reach;
      const angle=a+scatter(j*23,51)*.74;
      if(t<=0||t>=1)continue;
      ctx.save();ctx.rotate(angle);ctx.translate(d,0);
      const split=erosion*ramp(.1,.78,t)*(1+texture(j*25,90));
      for(const [k,col] of [[1,ink],[.94,edge],[.78,main],[.58,f<7?hot:edge],[.34,f<6?white:main]]){
        ctx.save();ctx.scale(len*k,h*k);
        ctx.beginPath();ctx.moveTo(-.72,-.15);
        ctx.quadraticCurveTo(-.22,-.27,-.07,-.93);
        ctx.lineTo(-.02,-.68);ctx.lineTo(.24,-.91);ctx.lineTo(.135,-.53);
        ctx.lineTo(.69,-.12);ctx.lineTo(.28,.04);ctx.lineTo(.42,.32);
        ctx.quadraticCurveTo(.08,.27,-.14,.97);
        ctx.quadraticCurveTo(-.32,.29,-.66,.35);
        ctx.lineTo(-.23+split*.43,.035);fill(col);ctx.restore();
      }
      ctx.restore();
    }
    if(punch>0 && bulk>0){
      const side=cross?PI/2:PI-.78+(rnd()-.5)*.28;
      // Each pair of facing points belongs to a different drawing layer:
      // the pressure diamond, ink spurs, then the light spilling over them.
      const axes=heavy?[0,.96,2.28,3.14,4.28,5.56]:[0,side,PI,side+PI];
      const secondary=1-smooth(4.7,cross?8.5:7.1);
      const tips=axes.map((a,j)=>{
        const axis=j%2===0;
        const angle=a+(axis&&!heavy?0:scatter(52*j,30)*.48);
        const max=heavy?[209,127,166,151,146,106][j]:axis?229:cross?214:161;
        const len=max*reach*punch*(.91+.09*rnd())*(axis?1:secondary);
        return {a:angle,len:Math.max(len,center*1.15)};
      });
      const star=(body,span,color)=>{
        ctx.beginPath();
        const L=tip=>tip.len*span;
        const shoulder=tip=>Math.min(L(tip)*.56,body*center*(cross?.65:heavy?.74:.81));
        ctx.moveTo(...polar(tips[0].a,L(tips[0])));
        for(let j=0;j<tips.length;j++){
          const t=tips[j],next=tips[(j+1)%tips.length];
          ctx.bezierCurveTo(...polar(t.a,shoulder(t)),
            ...polar(next.a,shoulder(next)),...polar(next.a,L(next)));
        }
        fill(color);
      };
      // A split nib makes parallel teeth along each ray. Their position is
      // attached to the point, not to a newly sampled particle emitter.
      function nib(mult,color){
        tips.forEach(({a,len},i)=>{
          ctx.save();ctx.rotate(a);
          const w=center*(heavy?.40:.32)*mult;
          for(const side of [-1,1]){
            const h=w*side*(side<0?.83:1);
            const l=len*(.66+.23*sin(phase+i*9+side*.85))*mult;
            ctx.beginPath();ctx.moveTo(l,h*.73);
            ctx.quadraticCurveTo(.25*l,h*.82,.11*l,h*1.62);
            ctx.lineTo(.17*l,0);fill(color);
            flake(l*.81,h*.39,.018*side,l*.67,abs(h)*.094,color);
          }
          ctx.restore();
        });
      }
      star(1.65,1.035,ink);
      if(f===1){
        star(1.4,1,edge);
      }else if(f===6){
        star(1.44,.99,dark);
        nib(.98,ink);
      }else{
        nib(1.04,edge);
        star(1.48,1,edge);
        star(1.28,.96,main);
        nib(.88,hot);
        star(1.16,.92,hot);
        if(f>=2){
          star(1.02,.89,white);
          glow(0,0,center*2.42,hot,.89);
          for(const tip of tips){
            const [x,y]=polar(tip.a,tip.len*.69);
            glow(x,y,center*.88,main,.49);
          }
          disc(center*.54,white);
        }
      }
    }
    // A cutting streak remains when the broad flare has collapsed.
    if(!heavy&&f>=6&&f<14){
      const L=reach*[234,233,231,221,205,176,127,82][f-6];
      const h=[12,7,4.8,3,1.8,.95,.53,.27][f-6]*reach;
      for(const a of cross?[0,PI/2]:[0]){
        ctx.save();ctx.rotate(a);
        for(const [k,col] of [[1.75,edge],[1.3,main],[1,hot],[.74,f<=8?white:hot]]){
          const w=h*k;
          ctx.beginPath();ctx.moveTo(-L,0);
          ctx.lineTo(-.24*L,-.8*w);ctx.lineTo(-.41*L,-w);
          ctx.quadraticCurveTo(.21*L,-1.36*w,L,0);
          ctx.lineTo(.16*L,.7*w);ctx.lineTo(.45*L,.88*w);
          ctx.lineTo(-.13*L,w);fill(col);
        }
        for(const sign of [-1,1]){
          flake(sign*L*.41,sign*(h*.83+3),-.014,L*.87,h*.13+.2,hot);
          flake(-sign*L*.51,sign*(h*.76+6),-.032,L*.59,h*.067+.14,f<8?pale:main);
        }

        ctx.restore();
      }
    }
    // Splinters coast along the strike axis after the flash. The long-lived
    // fragments are kept on the same tracks even when fewer are drawn.
    const embers=stream(19);
    for(let j=0;j<8;j++){
      const a=(heavy?j*tau/8:cross?j*PI/2:j*PI)+(embers()-.5)*.59;
      const t=ramp(5+embers()*3,19);
      const size=erosion*smooth(0,.23,t)*(1-t**2)*(.8+texture(14*j,52));
      const distance=(64+(119+36*embers())*(1-(1-t)**2))*reach;
      const angle=a+t*(embers()-.5)*.27;
      flake(...polar(angle,distance),angle+.22*t,(46+52*embers())*size,
        (4+6*embers())*size,t<.55?edge:dark,t<.38?pale:main);
    }
    const bits=stream(7);
    for(let j=0;j<48;j++){
      const a=heavy?tau*bits():(cross?j%4*PI/2:j%2*PI)+(bits()-.5)*1.72;
      const t=ramp(3+bits()*2.4,10+bits()*9);
      const k=erosion*(.69+texture(211*j,17))*(1-t)*smooth(0,.13,t);
      const d=(47+(93+bits()*94)*(1-(1-t)**2))*reach;
      const len=bits()**2*94+12;
      const h=bits()*8+2;
      flake(...polar(a,d),a+.15*t,len*k,h*k,t<.42?main:edge,t<.5?pale:main);
    }
  }

  // RING. The leading edge decelerates. Each section has its own cut time
  // and an inner lip that catches up to it, leaving transparent breaks.
  function ring(){
    const crown=p.shape===0,orbit=p.shape===1;
    const count=crown?7:5;
    const size=.77+.23*strength;
    const radius=[38,18,26,53,91,123,146,161,174,184,192,198,203,207,210,212,214,216,217][f]*size;
    const width=[3,5,12,30,47,42,36,32,28,26,23,19,16,11,8,6,4,2,1][f]*
      (crown?1.23:orbit?.88:.63)*size;
    const travel=ramp(2,17);
    const flare=1-smooth(3,7);
    const reveal=smooth(1,4);
    const tail=1-smooth(5,11);
    const pressure=(1-smooth(5,10))*reveal;
    const spec=f<7?white:f<10?pale:hot;
    const lift=f<7?hot:f<11?main:edge;
    const tilt=-.34+(stream(9)()-.5)*.26;
    const bandColor=line(0,-radius,0,radius,edge,main,hot,main,edge);

    // A curved strip in local coordinates. Arc endpoints taper separately
    // and can split before the whole stroke has disappeared.
    function ribbon(a,span,rx,ry,h,color,bend=0){
      if(h<.13||span<=0)return;
      const front=[],back=[],N=Math.ceil(span*49);
      for(let i=0;i<=N;i++){
        const t=i/N,ang=a+t*span;
        const w=h*pow(Math.max(0,sin(PI*t)),.75)*(.31+1.16*t);
        const d=bend*sin(PI*t);
        front.push([(rx+d)*cos(ang),(ry+d)*sin(ang)]);
        back.push([(rx+d-w)*cos(ang),(ry+d-w)*sin(ang)]);
      }
      polygon(front.concat(back.reverse()),color);
    }
    // Front and rear halves of each oblique stroke pass on opposite
    // sides of the shock front. Their tails shed narrow speed lines.
    function orbitStroke(front){
      // Follow a moving brush around a tilted ellipse. The two halves share
      // the same parameterization, leaving a pointed head and a dry tail.
      const end=smooth(4,11),k=smooth(1,4)*(1-end);
      if(!k)return;
      for(let i=0;i<2;i++){
        const x=Math.min(230,radius+111*reveal)*(1-i*.065),y=x*(i?.155:.285);
        const head=(i?4.69:2.33)+travel*4.95;
        const length=(i?4.35:5.45)*(.37+.63*reveal)*(1-.64*end);
        const w=(i?22:32)*k;
        ctx.save();ctx.rotate(i?.58-.33*travel:tilt-.29*travel);
        const brush=line(-x,0,x,0,main,pale,main,edge,hot);
        function swash(from,to,h,offset,color){
          const outside=[],inside=[];
          for(let j=0;j<=200;j++){
            const t=from+(to-from)*j/200,theta=head-(1-t)*length;
            const A=sin(theta),B=cos(theta);
            const narrow=pow(Math.max(0,sin(PI*j/200)),.78)*(.18+1.48*t);
            const tooth=clamp((t-.53)*4.2)*(1-smooth(.77,.8,t));
            const notch=pow(Math.max(0,sin(29*t+phase)),9)*.36*warp+.34*tooth;
            const breadth=h*narrow*(1-notch);
            const taper=(1-t)*.68;
            const r=offset+7*sin(theta*2+phase);
            const d=(front?1:-1)*A;
            if(d<-.027){
              if(outside.length>1)polygon(outside.concat(inside.reverse()),color);
              outside.length=inside.length=0;
              continue;
            }
            outside.push([(x+r)*B,(y+r)*A]);
            inside.push([(x+r-breadth)*B,(y+r-breadth*(1-taper))*A]);
          }
          if(outside.length>1)polygon(outside.concat(inside.reverse()),color);
        }
        swash(0,1,w*1.15,0,dark);
        swash(.04,1,w,0,brush);
        swash(.13,1,w*.61,0,f<8?spec:lift);
        swash(.49,.91,w*.107,6,spec);
        swash(.2,.68,w*.09,-8,main);
        ctx.restore();
      }
    }
    if(orbit)orbitStroke(false);
    // These brief radial lines tie the pressure front to the point of origin.
    if(f>=2&&f<9){
      const jets=stream(22);
      for(let i=0;i<12;i++){
        const a=phase+tau*(i+.55*jets())/12;
        const r=radius+width*.3, length=(36+jets()*102)*pressure;
        const scale=orbit||crown?1:.64;
        ctx.save();ctx.scale(1,scale);ctx.rotate(a);
        const v=pressure*(1+jets()*2.3);
        polygon([[r-length*.64,0],[r,-v],[r+length*.71,0],[r,v]],i%2?lift:spec);
        ctx.restore();
      }
    }
    ctx.save();
    if(!orbit&&!crown)ctx.scale(1.07,.63);
    if(f<5){
      glow(0,0,58+radius,main,1.32*flare);
      disc(radius*(f<2?.26:f<4?.96:.39),f===0?main:white);
      glint(0,0,.19+phase,(f<2?53:132)*flare,spec);
    }
    const rng=stream(12);
    const step=tau/count;
    const angles=Array.from({length:count},(_,i)=>phase+step*(i+warp*.52*(rng()-.5)));
    const peaks=angles.map((a,i)=>{
      const density=texture(98*cos(a),98*sin(a));
      const height=(crown?1.48:orbit?.72:.36)*(.52+.64*rng());
      return {a,density,height,twist:scatter(i*75,80)};
    });
    if(!orbit&&!crown){
      for(const [ratio,w] of [[.46,.47],[.73,.32],[1.14,.115]]){
        for(let i=0;i<3;i++){
          const a=phase+2*i*PI/3+ratio*2.1;
          const r=radius*ratio,span=(2.2-.8*travel)*(1-.30*erosion);
          ribbon(a,span,r,r,width*w,bandColor);
          ribbon(a,span,r,r,width*w*.5,spec);
        }
      }
    }
    for(let i=0;i<count;i++){
      const {a,height,twist,density}=peaks[i];
      const b=i===count-1?angles[0]+tau:angles[i+1];
      const mid=(a+b)*.5;
      const grow=clamp(1-erosion*smooth(5,11)*(1+density));
      const r=radius+width*(.56+.24*density);
      glow(...polar(a,radius),width*2.58,main,.72*pressure);
      ribbon(a-.22,(b-a+.24)*grow,r,r,3.8*tail,lift,twist*13);
      ribbon(mid,(b-a)*.83*grow,r+6,r+6,1.8*tail,spec);
      if(f>=3){
        const t=ramp(4,15);
        const tip=radius+width*height;
        const k=pressure*(.56+height*.55);
        const L=clamp((244-tip)/52)*62*k;
        flake(...polar(a,tip+L*.17),a+twist,L*1.14,width*.15*k,lift,spec);
        if(orbit||i%2===0)glint(...polar(a,radius+2),a,45*k,spec);
        for(let j=0;j<(i%3);j++){
          const phi=mid+j*.13+twist*.3;
          const d=radius+width*.24+22*sin(t*PI)+6*j;
          flake(...polar(phi,d),phi+PI*.45+twist,30*erosion*grow,(4-j)*tail,lift,spec);
        }
      }
    }
    if(el){
      const k=smooth(1,5)*(1-smooth(6,el.volt?11:16));
      el.rim(radius-width*.14,el.ice?17:14,Math.min(103*k,244-radius));
    }
    // A smooth concave join narrows to a long, hard cusp. Sample the same
    // material point every frame, so a cut grows without crawling.
    const samples=[];
    for(let i=0;i<count;i++){
      const {a,height,density,twist}=peaks[i],next=peaks[(i+1)%count];
      const end=next.a+(i===count-1?tau:0);
      const open=smooth(3.8+2*density,9+3*density);
      const spike=x=>pow(1-Math.sqrt(x),4.5);
      for(let j=0;j<80;j++){
        const t=j/80,theta=a+(end-a)*t;
        const tooth=height*spike(t)+next.height*spike(1-t);
        const ripple=warp*(.097*sin(3*theta+phase)+.07*cos(7*theta));
        const u=cos(theta)*89,v=sin(theta)*89;
        const n=texture(u,v);
        const tear=erosion*open*(.86+n*1.8+density*.6);
        const notch=pow(Math.max(0,sin(PI*t)),.65);
        const fold=warp*.23*sin(PI*t)*sin(PI*t*3+twist*7);
        const spread=(crown?.91:orbit?.58:.79)+fold+.18*n+.53*tooth;
        const outside=radius+width*(tooth+ripple+.035*n+(el?el.edgeWave(theta)*.88:0));
        const gouge=pow(Math.max(0,sin(t*5.22+.45+twist)),4);
        const thickness=width*(spread-tear*notch-.51*gouge*erosion);

        samples.push({theta,outside,thickness});
      }
    }
    samples.push(samples[0]);
    for(const [ratio,color,inset] of [[1.13,ink,.03],[1.05,edge,.022],[.94,bandColor,0],[.67,lift,.012],[.42,spec,.028]]){
      let outer=[],inner=[];
      function flush(){
        if(outer.length>1)polygon(outer.concat(inner.reverse()),color);
        outer=[];inner=[];
      }
      for(const {theta,outside,thickness} of samples){
        const h=ratio*thickness-inset*width;
        if(h<=.06){flush();continue}
        const r=outside+width*(ratio-1)*.11;
        outer.push(polar(theta,r));inner.push(polar(theta,r-h));
      }
      flush();
    }
    for(const {a,density,height} of peaks){
      const d=radius-.18*width;
      glint(...polar(a,d),a,pressure*(25+height*24),spec);
      const inner=radius-width*(1.09+.27*density);
      if(inner>5){
        ribbon(a+.06,step*.82,inner,inner,width*.22*tail,bandColor,width*.48);
        ribbon(a+.18,step*.53,inner+5,inner+5,width*.08*tail,hot,width*.31);
      }
    }
    ctx.restore();
    if(orbit)orbitStroke(true);
    const pieces=stream(16);
    for(let i=0;i<34;i++){
      const a=tau*pieces(),birth=4+pieces()*6;
      const t=ramp(birth,13+pieces()*6);
      const d=(.76+.34*pieces())*radius+13*t;
      const amount=erosion*(.7+texture(i*23,9))*smooth(0,.23,t)*(1-t);
      const phi=a+t*(pieces()-.5)*.48;
      const x=d*cos(phi),y=d*sin(phi)*(orbit||crown?1:.64);
      flake(x,y,phi+1.16+pieces()*.45,(20+40*pieces())*amount,
        (4+8*pieces())*amount,t<.5?edge:dark,t<.45?spec:main);
    }
  }

  ctx.save();
  ctx.rotate(p.angle*PI/180);
  if(p.type===2)hit();else ring();
  ctx.restore();
}
