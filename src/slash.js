// The blade sweeps a stationary circle. u is the fraction of the entire
// path traversed, v is depth in pixels measured inwards from its cutting edge.
function drawSlash(ctx, p, frame, {random, noise, clamp, element:el,paint:colors}) {
  const {sin,cos,PI,pow}=Math;
  const rng=random(23173*p.seed+13);
  const chipRng=random(p.seed*653+218);
  const power=p.force/100, warp=p.warp/100, breakUp=p.erosion/100;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const ramp=(a,b,x)=>smooth((x-a)/(b-a));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const seedPhase=rng()*PI*2;
  const start=[-1.65,-2.35,-2.83][p.shape]+(rng()-.5)*.25;
  const sweep=[3.56,5.26,6.15][p.shape];
  const radius=188+power*24;
  const width=(colors ? .58 : 1)*([82,140,117][p.shape])*(.7+.42*power)*(.89+.18*rng());
  // The sweep accelerates for three drawings, then settles. The trailing
  // edge has its own timing; the arc never spins after the stroke lands.
  const end=[.126,.272,.462,.731,.928,.992,1][frame]??1;
  const decay=ramp(6,17,frame);
  const tail=[0,0,0,0,0,.004,.017,.047,.116,.208,.315,.406,.483,.575,.649,.722,.805,.879,.946][frame];
  const angle=u=>start+sweep*u;
  const point=(u,v)=>{
    const r=radius-v;
    return [cos(angle(u))*r,sin(angle(u))*r];
  };
  ctx.save();
  ctx.rotate(p.angle*PI/180);
  if(p.reverse){
    // Reflect across the bisector so both cuts share exactly the same orbit.
    ctx.rotate(2*start+sweep);
    ctx.scale(1,-1);
  }

  // Hue-shift the shadow towards indigo and the lit edge towards ice.
  const [r,g,b]=p.color.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
  const hi=Math.max(r,g,b),d=hi-Math.min(r,g,b);
  const hue=d===0?0:60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d);
  const H=(offset,l)=>'hsl('+(hue+(hue<72&&hue>-65?-offset*.58:offset))+', '+Math.min(100,d*200)+'%, '+l+'%)';
  const ink=colors?.ink??H(48,12),night=colors?.shadow??H(43,25),blue=colors?.dark??H(31,51);
  const cyan=colors?.face??H(-8,66),ice=colors?.light??H(-12,88),glint=colors?.ivory??'#fff';
  function gradient(stops){
    const g=ctx.createLinearGradient(0,-radius,0,radius);
    stops.forEach(([t,c])=>g.addColorStop(t,c));return g;
  }
  const lit=frame<9;
  const body=colors?.body??p.color;
  const shade=gradient([[0,night],[.32,blue],[.76,body],[1,cyan]]);
  const bright=gradient([[0,blue],[.25,body],[.6,cyan],[1,ice]]);
  const steel=gradient([[0,ink],[.39,night],[.8,blue],[1,body]]);
  const face=el?gradient([[0,el.edge],[.28,body],[.72,el.hot],[1,el.pale]]):bright;
  const paint=frame<2?steel:lit?face:frame<12?shade:steel;
  const rim=frame===0?blue:frame<8?glint:frame<11?gradient([[0,blue],[.66,ice],[1,glint]]):frame<14?shade:night;

  // Vary only the inner edge. The same point on the blade keeps its own
  // texture coordinates and birth time as the leading tip passes it.
  function profile(u){
    const envelope=pow(Math.max(0,sin(PI*u)),1.18)*(.98+.09*cos(PI*u));
    const pickup=frame<2?sin(PI*u/end)**2*(frame===0?.052:.098):0;
    const cap=1-pow(1-clamp((end-u)/(.33*(1-end)+.015)),1.6);
    const trailing=clamp((u-tail)/(.24+.08*decay));
    const dissolve=noise(p.texture?'36R':'34R',u*235+seedPhase*31,52+31*sin(u*7));
    const wobble=.065*sin(u*13+seedPhase)+.08*(noise('17_NR',u*102,seedPhase*20)-.5);
    const thinning=clamp(1-(.85+breakUp*.54*dissolve)*ramp(4+u*5,13+u*5,frame));
    const relief=el?(el.volt ? .52 : el.fire ? .71 : .67)+el.edgeWave(angle(u))*(.26+.39*warp):1;
    return width*relief*(envelope*cap*(1-(1-trailing)**2)*(1+warp*wobble)*thinning+pickup);
  }
  function fill(color,outline=0){
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
    if(outline){ctx.lineWidth=outline;ctx.strokeStyle=ink;ctx.lineJoin='round';ctx.stroke()}
  }
  // Two contours share a tapered tip. Internal flecks can be much sharper
  // than the arc without causing a sawtooth on the outer silhouette.
  function band(from,to,outer,inner,color,outline=0){
    if(to<=from)return;
    const n=Math.ceil(340*(to-from))+2;
    ctx.beginPath();
    for(let i=0;i<=n;i++){
      const t=i/n,u=lerp(from,to,t);
      ctx.lineTo(...point(u,outer(u,t)));
    }
    for(let i=n;i>=0;i--){
      const t=i/n,u=lerp(from,to,t);
      ctx.lineTo(...point(u,inner(u,t)));
    }
    fill(color,outline);
  }
  function streak(from,to,v0,v1,h,color){
    const a=Math.max(from,tail),z=Math.min(to,end);
    if(z<=a)return;
    const depth=u=>lerp(v0,v1,(u-from)/(to-from));
    band(a,z,depth,(u,t)=>depth(u)+h*sin(t*PI)*(.35+t),color);
  }

  // Paint long, asymmetric facets that peel away from the inside of the
  // arc. Their anchors are fixed in stroke space, never random per frame.
  const chips=[
    [.103,.037,38,14],[.229,.103,43,25],[.331,.044,-64,11],
    [.395,.14,-40,20],[.525,.091,-118,18],[.635,.155,-20,26],
    [.71,.041,-99,11],[.832,.079,33,11],[.894,.03,-30,7]
  ];
  function shard(u,len,v,h,index){
    const at=index*.77+3.2+u*2;
    const born=ramp(at-1.5,at+.7,frame);
    const release=ramp(at,at+6,frame);
    const left=1-ramp(at+3,Math.min(19,at+9),frame);
    if(p.ink&&index%3===1)return;
    if(born*left<.09||u>=end||!breakUp)return;
    const s=pow(breakUp,.72)*1.22*left*born;
    const widthFactor=width/140;
    const x=u+release*(.052+.042*sin(index+seedPhase));
    const y=v+release*(index%2?9:-25)*widthFactor;
    const du=len*s*(p.shape===0?1.2:1),dv=h*s*widthFactor;
    const anchor=point(x,y);
    const vertex=(a,b)=>point(x+a*du,y+b*dv);
    ctx.save();ctx.translate(...anchor);
    ctx.rotate(.41*release*cos(index));
    ctx.translate(-anchor[0],-anchor[1]);
    function facet(k,color){
      const V=(a,b)=>vertex(a*k,b*k);
      ctx.beginPath();
      if(index%2){
        ctx.moveTo(...V(-1.17,-1.18));
        ctx.bezierCurveTo(...V(-.5,-.54),...V(.06,-1.35),...V(.65,-.71));
        ctx.lineTo(...V(.27,-.46));
        ctx.quadraticCurveTo(...V(.42,.37),...V(.95,.84));
        ctx.lineTo(...V(-.23,.61));
        ctx.quadraticCurveTo(...V(-.57,-.37),...V(-1.17,-1.18));
      }else{
        ctx.moveTo(...V(-1.18,-.27));
        ctx.bezierCurveTo(...V(-.56,-.41),...V(-.1,-.88),...V(.25,-.78));
        ctx.lineTo(...V(.95,-.22));
        ctx.bezierCurveTo(...V(.44,-.05),...V(.17,.47),...V(-.24,1.05));
        ctx.quadraticCurveTo(...V(-.46,.21),...V(-1.18,-.27));
      }
      fill(color,k===1?1.35*left:0);
    }
    facet(1,release>.61?ink:night);
    facet(.77,release>.81?night:blue);
    if(release<.87)facet(.52,release>.45?body:cyan);
    ctx.restore();
  }
  function fragments(){
    chips.forEach(([u,l,y,h],i)=>{
      const x=u+(chipRng()-.5)*.04;
      const v=width*(pow(sin(PI*x),1.22)*.91+y*.45/140);
      shard(x,l*(.8+.32*chipRng()),v,h,i);
    });
  }
  const base=tail, front=end;
  const darkLine=frame<14?1.3:.65;
  const tip=frame<5?1-ramp(1,5,frame):0;
  const feather=(u,t)=>sin(PI*t)*(sin(u*17+seedPhase)*1.5+tip*1.7);
  if(el){
    // Lay the outer flares behind the cutting line, leaving the sharp
    // continuous leading edge readable when the flame tips sweep over it.
    const rand=random(p.seed*147+93);
    for(let i=0;i<11;i++){
      const u=(i+.1+rand()*.7)/11;
      const k=ramp(u,u+.11,end)*(1-ramp(u-.08,u+.1,tail));
      const release=ramp(6+5*u,13+4*u,frame);
      const a=angle(u)+release*.39;
      const size=(21+rand()*39)*k*(1-release);
      const r=radius-7+release*21;
      el.emit(i+100,r*cos(a),r*sin(a),a-1.48,size,.11);
    }
  }
  band(base,front,feather,(u,t)=>feather(u,t)+profile(u),frame<2?night:frame<10?shade:steel,darkLine);
  // A moving luminous face travels from the spine towards the edge.
  const edgeStart=base+.04*(1-decay);
  const tone=frame<2 ? .48 : frame<7 ? (p.ink?.82:.93) : lerp(.86,.3,ramp(7,13,frame));
  band(edgeStart,front,feather,(u,t)=>feather(u,t)+profile(u)*tone*
    (1-pow(1-clamp(t*4.1),2))*(.97+.03*cos(28*u)),paint);
  if(p.ink&&frame>=2){
    // Preserve the cutting edge. Long tapered folds lie inside the
    // advancing front, then come apart with the rest of the blade.
    const facets=[[.08,.41,.95,.49],[.19,.47,.93,.64],[.34,.72,.88,.53],[.59,.94,.95,.61]];
    const back=gradient([[0,night],[.4,blue],[1,body]]);
    for(const [i,[start,finish,lo,hi]] of facets.entries()){
      const a=Math.max(start,tail),b=Math.min(end,finish);
      const depth=u=>profile(u)*lerp(lo,hi,(u-start)/(finish-start));
      const w=i%2?.075:.17;
      band(a,b,depth,(u,t)=>depth(u)-profile(u)*w*sin(t*PI)**.72,
        i%2?(lit?ice:shade):back);
    }
  }
  const whiteStart=base+(front-base)*[.49,.18,.12,.13,.11,.16,.18,.2,.22,.27,.31,.44,.51,.68][Math.min(13,frame)];
  const flash=(colors ? .46 : 1)*([.34,.25,.38,.52,.59,.37,.32,.29,.24,.19,.15,.12,.085,.03,0][frame]||0);
  if(flash){
    band(whiteStart,front,()=>0,(u,t)=>profile(u)*flash*
      (1-(1-clamp(t*3.6))**2)*(1+.15*sin(9*u)-.14*cos(17*u)),rim);
  }

  // Local contours use Bézier handles in the strip, sampled before bending.
  // A tip can point backwards while its long edge still follows the swing.
  function mark(origin,length,track,depth,segments,color){
    const from=segments[0];
    const map=([x,y])=>{
      const u=origin+x*length;
      return point(u,track(u)+y*depth(u));
    };
    ctx.beginPath();ctx.moveTo(...map(from));
    let current=from;
    for(const s of segments.slice(1)){
      const [x,y]=current;
      const [a,b,c,d,e,f]=s.length===2?[x,y,...s,...s]:s;
      const n=2+Math.ceil(240*Math.abs(length)*(Math.abs(x-a)+Math.abs(c-a)+Math.abs(e-c)));
      for(let j=1;j<=n;j++){
        const t=j/n,q=1-t;
        ctx.lineTo(...map([q*q*q*x+3*q*q*t*a+3*q*t*t*c+t*t*t*e,
                           q*q*q*y+3*q*q*t*b+3*q*t*t*d+t*t*t*f]));
      }
      current=[e,f];
    }
    fill(color);
  }
  const bite=[
    [0,1.32],[.28,.97,.36,.12,.51,.1],[.69,.075,.8,.4,1,.28],
    [.82,.56,.58,.48,.52,.7],[.48,.92,.54,1,.65,1.32],[0,1.32]
  ];
  const split=[
    [0,1.03],[.18,.38,.37,.23,.54,.16],[.51,.28,.46,.38,.37,.47],
    [.64,.32,.82,.34,1,.12],[.91,.51,.42,.63,.35,1.25],[0,1.03]
  ];
  const nick=[
    [0,0],[.32,.5,.46,.72,.7,.88],[.59,.46],
    [.75,.39,.92,.18,1,0],[.74,.18,.52,.16,0,0]
  ];
  const holes=[
    [.014,.245,.88,2.0], [.156,.305,.82,3.5], [.306,.264,1.1,4.6],
    [.47,.30,1.03,6.4], [.663,.17,1.18,6.8], [.775,.16,1.4,7.3]
  ];
  for(const [i,[u,len,strength,at]] of holes.entries()){
    const irregular=noise(p.texture?'36R':'34R',u*186,seedPhase*12);
    const a=u+(rng()-.5)*.023;
    const length=len*(.75+.25*rng());
    if(!breakUp||frame<=at||a+length>end||a+length<tail)continue;
    const amount=ramp(at,at+5.1,frame)*strength*breakUp*(1.36+irregular*.55);
    const inner=x=>profile(x)*(1-amount);
    const depth=x=>profile(x)*amount;
    const shape=i%2?split:bite;
    mark(a,length,x=>inner(x)-Math.min(1.2,profile(x)*.1),depth,shape,night);
    ctx.save();ctx.globalCompositeOperation='destination-out';
    mark(a,length,inner,depth,shape,'white');ctx.restore();
  }
  if(el?.fire){
    // Flame sheets share their root with the body. Bend the tongues in
    // stroke space, so that even long wisps follow the cutting circle.
    const flame=[[0,0],[.26,.27,.43,.17,.69,.71],[.76,.84,.95,.92,1,1],
      [.74,.94,.67,.62,.49,.61],[.55,.71,.56,.78,.58,.88],
      [.41,.54,.18,.62,0,0]];
    for(let i=0;i<11;i++){
      const a=.06+i*.088;
      const pull=.47+.46*sin(frame*.61+i*9+seedPhase);
      const k=ramp(a,a+.11,end)*(1-ramp(a-.05,a+.06,tail));
      if(!k)continue;
      const reach=Math.min(a,.128+.09*pull);
      const length=-(reach*k);
      const h=(41+38*pull)*k*(1-decay);
      for(const [scale,col] of [[1,el.edge],[.87,body],[.67,el.hot],[.41,el.pale]]){
        mark(a,length*scale,u=>profile(u)*.46,u=>(h+.44*profile(u))*scale,flame,col);
      }
    }
  }
  if(el?.ice){
    // Diagonal fracture lines run through the bright face as the ice sets.
    for(let i=0;i<12;i++){
      const u=i/12+.014;
      if(u<=tail||u+.077>end)continue;
      const path=[[0,.96],[.5,.13],[.42,.46],[1,0],[.28,.71]];
      mark(u,.077,()=>0,x=>profile(x)*.96,path,i%2?el.pale:el.hot);
    }
  }
  if(el?.volt){
    // Connect the discharge across adjacent patches of ionised air.
    for(const sign of [-1,1]){
      const path=[];
      for(let i=0;i<=48;i++){
        const u=i/48;
        if(u<base||u>front)continue;
        const y=sign===1?profile(u)*.86:-9;
        path.push(point(u,y+54*el.edgeWave(angle(u))*(1-decay)));
      }
      for(const [width,col] of [[3.8,el.hot],[1.85,'white']]){
        ctx.beginPath();
        for(const v of path)ctx.lineTo(...v);
        ctx.lineWidth=width*(1-decay)+.01;ctx.strokeStyle=col;ctx.stroke();
      }
    }
  }
  // Narrow splits in the cutting edge and a second, dry brush pass.
  const sheen=1-ramp(8,15,frame);
  if(sheen&&!p.ink){
    const rips=[[.042,.26,13],[.313,.17,7],[.566,.257,14],[.741,.16,8]];
    ctx.save();ctx.globalCompositeOperation='destination-out';
    for(const [a,len,d] of rips){
      if(a+len>end||a<tail)continue;
      mark(a,len,()=>-2,()=>d*(.52+warp)*sheen+3,nick,'white');
    }
    ctx.restore();
    streak(.123,.413,3,-11,-4.1*sheen,rim);
    streak(.46,.591,2,-6,-1.7*sheen,rim);
    streak(.58,.776,-3,-18,-6*sheen,rim);
    streak(.747,.9,-6,3,-2.4*sheen,rim);
    if(frame>=2&&frame<11){
      for(let j=0;j<25;j++){
        const a=whiteStart+.018+rng()*.18,b=a+.008+rng()*.158;
        const v0=profile(a)*flash*(.3+rng()*1.18);
        streak(a,b,v0,profile(b)*flash*(.44+rng()*.27),(.4+rng()*1.54),j%4?paint:rim);
      }
      streak(.57,.815,7,14,1.4,ice);
    }
  }
  if(p.ink&&sheen){
    // A few separated fibres only catch light on the back of the cut.
    const k=sheen*ramp(0,3,frame);
    for(const [lo,hi,row] of artData.ink){
      if(Math.abs(row)<.24||hi-lo<.07)continue;
      const u=.06+.42*lo;
      const v=.06+.42*hi;
      const d=x=>profile(x)*(.87+row*.43);
      streak(u,v,d(u),d(v),k*(.55+Math.abs(row)),row<0?ice:blue);
    }
    streak(.24,.52,0,-10,-3.8*k,rim);
    streak(.56,.89,-10,1,-4.4*k,rim);
    streak(.53,.74,-13,-21,-1.8*k,ice);
    const u=end*(.62+.24*ramp(3,9,frame));
    const strength=k*(1-ramp(5,10,frame));
    const [x,y]=point(u,-3);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle(u)+.28);
    const h=strength*(23+9*power);
    ctx.beginPath();ctx.moveTo(-h,0);
    for(let i=0;i<4;i++){
      ctx.quadraticCurveTo(-h*.145,-h*.14,0,-h*(i%2?1:1.56));
      ctx.rotate(PI/2);
    }
    fill(glint);ctx.restore();
  }
  if(!el)fragments();
  else{
    // Attach to the ink already laid down by the blade. Advance the
    // separation front from hilt to tip, with an independent release per chip.
    const rand=random(p.seed*271+19);
    const count=Math.round(sweep*(el.volt?2.65:3.45));
    for(let i=0;i<count;i++){
      const u=(i+.34+rand()*.36)/count;
      const s=(i%3===1?1:.48+rand()*.32);
      const k=ramp(u,u+.14,end)*(1-ramp(u-.09,u+.09,tail));
      const release=ramp(4+u*6,11+u*6,frame)*breakUp;
      if(!k)continue;
      const depth=profile(u);
      const life=1-ramp(9+u*6,15+u*4,frame);
      const size=(el.ice?104:el.volt?118:73)*s*k*(.56+.44*sin(PI*u))*life;
      const a=angle(u)+release*.23;
      const d=radius-depth*.78-release*(el.ice?72:45);
      const lean=el.fire ? .68 : el.ice ? .35 : .91;
      const tilt=.24*sin(seedPhase+i*12.9);
      const heat=el.fire&&i%3!==1?ramp(.12,.48,release):1;
      el.emit(i,d*cos(a),d*sin(a),a+PI+lean+tilt+release*(el.ice?1.6:.3),size*heat,.21);
    }
  }
  ctx.restore();
}
