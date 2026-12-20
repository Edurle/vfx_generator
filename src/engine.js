// Each call is a complete frame. All random choices depend on the recipe,
// never playback order, canvas resolution or the wall clock.
const FX = (() => {
  const frames=20, peak=5, {cos,sin}=Math;
  const names=['环爆','月斩','打击','雷击','能量球','旋涡','爆炸','烟雾','液体','冰','火焰','风','飞弹','传送','法阵','护盾','岩石','自然','治疗','暗影','枪火','拖尾'];
  const defaultColors=['#a15aff','#31caff','#ff6739','#447aff','#29e8b3','#ff599c','#ff832b','#afbed8','#179cff','#82f5ff','#ff5126','#5af4ca','#ffb931','#c357ff','#ffce64','#35edff','#ed9547','#92e542','#45ffc0','#9051ff','#ff9425','#41baff'];
  const initial={type:0, color:defaultColors[0], shape:1, seed:3, force:72, warp:38,
    erosion:56, glow:64, texture:1, angle:0, fps:24};
  const clamp=x=>Math.min(1,Math.max(0,x));
  const polar=(a,r)=>[cos(a)*r,sin(a)*r];
  function random(seed){
    let n=seed;
    return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  }
  const maps=Object.fromEntries(Object.entries(window.localTextures||{}).map(
    ([name,str])=>[name,Uint8Array.from(atob(str),c=>c.charCodeAt(0))]));
  function noise(name,x,y){
    const map=maps[name];
    if(!map)return .5+.24*sin(x*.09+y*.16)+.25*cos(y*.05-x*.12);
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const sample=(a,b)=>map[(b&255)*256+(a&255)];
    return ((1-v)*((1-u)*sample(i,j)+u*sample(i+1,j))+
      v*((1-u)*sample(i,j+1)+u*sample(i+1,j+1)))/255;
  }
  const supportsLoop=type=>[4,5,7,8,10,11,13,14,15,17,18,19,21].includes(type);
  const loopsByDefault=type=>supportsLoop(type)&&![8,13,15,17,21].includes(type);
  const shieldActions={spawn:'生成',idle:'常驻',hit:'受击',break:'碎裂'};
  const holdsShield=p=>p.type===15&&['spawn','hit'].includes(p.shieldAction);
  function draw(canvas,p,frame){
    const c=canvas.getContext('2d'),size=canvas.width;
    const action=p.type===15&&p.shieldAction;
    const sustain=action?action==='idle':supportsLoop(p.type)&&p.sustain===true;
    // Use one canonical pose (including element clocks) on both sides
    // of every join. The 20-frame idle itself has no repeated end frame.
    if((frame===0&&(action==='hit'||action==='break'))||
       (frame===frames-1&&holdsShield(p))){
      return draw(canvas,{...p,shieldAction:'idle'},0);
    }
    if(sustain)frame=((frame%frames)+frames)%frames;
    c.resetTransform();c.clearRect(0,0,size,size);
    if((!sustain&&frame===frames-1)||(action==='spawn'&&frame===0))return;
    c.save();c.scale(size/512,size/512);c.translate(256,256);
    const out=clamp((frame-peak)/(frames-1-peak));
    c.globalAlpha=sustain||holdsShield(p)?1:clamp((1-out)*3.3);
    const tools={random,noise,clamp,polar,frames,peak,sustain};
    if(p.fantasy&&Fantasy.supports(p.type)){
      tools.paint=Fantasy.palette(p.color,p.type);
      p={...p,glow:p.glow*.46};
    }
    if(p.element)tools.element=Elements.create(c,p,frame,tools);
    if(p.type===1)drawSlash(c,p,frame,tools);
    else if(p.type===0||p.type===2)drawImpact(c,p,frame,tools);
    else if(p.type===8)drawWater(c,p,frame,tools);
    else if(p.type===9)drawIce(c,p,frame,tools);
    else if(p.type>=19)drawStreaks(c,p,frame,tools);
    else if(p.type>=16)drawEarth(c,p,frame,tools);
    else if(p.type>=13)drawMagic(c,p,frame,tools);
    else if(p.type>=10)drawMotion(c,p,frame,tools);
    else if(p.type>=6)drawFluids(c,p,frame,tools);
    else drawEnergy(c,p,frame,tools);
    c.restore();
    // Bloom is computed from the alpha-bearing source, never the preview background.
    if(p.glow>0){
      const bloom=[.68,.21,.68,.68,.33,.68,.25,.14,.22,.39,.5,.34,.57,.54,.56,.44,.23,.34,.48,.32,.46,.51][p.type];
      c.save();c.globalAlpha=bloom*p.glow/100;c.globalCompositeOperation='lighter';
      c.filter='blur('+Math.max(.6,size*.018)+'px)';c.drawImage(canvas,0,0);c.restore();
    }
    if(tools.paint)Fantasy.finish(c,size);
    // Leave a transparent safety margin when rotating long strokes.
    const edge=c.createRadialGradient(size/2,size/2,size*.457,size/2,size/2,size*.497);
    edge.addColorStop(0,'white');edge.addColorStop(1,'transparent');
    c.save();c.globalCompositeOperation='destination-in';c.fillStyle=edge;c.fillRect(0,0,size,size);c.restore();
  }
  return {draw,frames,peak,shieldActions,holdsShield,supportsLoop,loopsByDefault,initial,names,defaultColors,hasMaps:Object.keys(maps).length===4};
})();
