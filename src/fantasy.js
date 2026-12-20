// Restrained pigment ramps for the four character studies. Each material
// uses the same chosen hue, with cooler shadows and a warm edge light.
const Fantasy=(()=>{
  const supports=type=>[1,10,11,14].includes(type);
  function palette(hex,type){
    const [r,g,b]=hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255);
    const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
    const hue=!d?0:60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d);
    const warm=hue<78||hue>305,fire=type===10,blade=type===1;
    const chroma=Math.min(1,1.55*d);
    const tint=(shift,s,l)=>'hsl('+(hue+shift)+' '+s*chroma+'% '+(l+(hi+lo-1)*12)+'%)';
    const shade=warm?-1:1;
    return {
      ink:tint(17*shade,34,15),shadow:tint(15*shade,46,27),
      dark:tint(9*shade,fire?72:49,fire?36:37),
      body:tint(0,fire?83:blade?68:56,fire?54:blade?39:49),
      face:tint((fire?14:8)*-shade,fire?87:blade?70:53,fire?61:blade?56:65),
      light:tint((fire?27:17)*-shade,fire?91:52,fire?76:79),
      ivory:'#fff2ce',gold:'#e5ba76'
    };
  }

  // Stable fine tooth plus a broad wash. Source-atop preserves the exact
  // coverage of each transparent edge and never fills the blank end frame.
  let paper;
  function finish(c,size){
    if(!paper){
      paper=document.createElement('canvas');paper.width=paper.height=160;
      const g=paper.getContext('2d'),img=g.createImageData(160,160);
      let seed=631;
      for(let i=0;i<img.data.length;i+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const light=seed>>>31;
        img.data.set(light?[255,240,197,seed>>>27]:[52,23,39,seed>>>27],i);
      }
      g.putImageData(img,0,0);
    }
    c.save();c.globalCompositeOperation='source-atop';
    const wash=c.createLinearGradient(0,0,size*.47,size);
    wash.addColorStop(0,'#ffd99638');wash.addColorStop(.55,'#ffdea000');wash.addColorStop(1,'#361d4140');
    c.fillStyle=wash;c.fillRect(0,0,size,size);
    c.scale(size/512,size/512);
    c.fillStyle=c.createPattern(paper,'repeat');c.fillRect(0,0,512,512);c.restore();
  }
  return {supports,palette,finish};
})();
