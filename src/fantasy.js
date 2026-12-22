// Restrained pigment ramps for character studies. Each material
// uses the same chosen hue, with cooler shadows and a warm edge light.
const Fantasy=(()=>{
  const supports=type=>Number.isInteger(type)&&type>=0&&type<FX.names.length;
  function palette(hex,type){
    const [r,g,b]=hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255);
    const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
    const hue=!d?0:60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d);
    const warm=hue<78||hue>305,fire=type===10,blade=type===1;
    const chroma=Math.min(1,1.55*d);
    const tint=(shift,s,l)=>'hsl('+(hue+shift)+' '+s*chroma+'% '+(l+(hi+lo-1)*12)+'%)';
    const shade=warm?-1:1;
    if(type===19)return {
      ink:tint(-14,48,7),shadow:tint(-11,42,17),dark:tint(-5,44,29),
      body:tint(0,57,50),face:tint(10,70,72),light:tint(24,77,86),
      dusk:tint(38,59,59),gold:'#f4bc74',ivory:'#fff1d4'
    };
    if(type===20)return {
      ink:tint(35*shade,35,16),shadow:tint(24*shade,53,27),dark:tint(17*shade,77,44),
      body:tint(4*shade,94,56),face:tint(-9*shade,99,68),light:tint(-15*shade,96,83),
      ash:tint(23*shade,16,42),smoke:tint(7*shade,22,69),ivory:'#fff4d7'
    };
    if(type===21)return {
      ink:tint(38*shade,41,17),shadow:tint(29*shade,43,29),dark:tint(14*shade,51,43),
      body:tint(0,57,55),face:tint(-9*shade,72,74),light:tint(-17*shade,81,88),
      silk:tint(44*shade,57,72),gold:'#ffda91',ivory:'#fff6de'
    };
    if(type===16)return {
      ink:tint(29*shade,24,13),shadow:tint(19*shade,29,22),dark:tint(11*shade,35,34),
      body:tint(0,47,47),face:tint(-6*shade,57,66),light:tint(-11*shade,69,81),
      dust:tint(-3*shade,27,62),gold:'#ffc379',ivory:'#fff1cd'
    };
    if(type===17)return {
      ink:tint(41*shade,34,14),shadow:tint(29*shade,47,22),dark:tint(17*shade,53,32),
      body:tint(0,54,46),face:tint(-17*shade,64,65),light:tint(-29*shade,71,81),
      petal:tint(-111,77,68),blush:tint(-99,77,86),rose:tint(-125,58,41),
      gold:'#f9ce79',ivory:'#fff2d5'
    };
    if(type===18)return {
      ink:tint(46*shade,44,17),shadow:tint(37*shade,47,29),dark:tint(21*shade,53,42),
      body:tint(0,63,53),face:tint(-10*shade,68,69),light:tint(-23*shade,67,86),
      opal:tint(55*shade,66,78),gold:'#f8ca81',ivory:'#fff8dc'
    };
    if(type===13||type===15)return {
      ink:tint(24*shade,40,12),shadow:tint(16*shade,47,25),dark:tint(10*shade,53,37),
      body:tint(0,61,51),face:tint(-10*shade,66,68),light:tint(-19*shade,67,84),
      opal:tint(47*shade,62,75),gold:'#f1c47e',ivory:'#fff6da'
    };
    if(type===7)return {
      ink:tint(32*shade,35,17),shadow:tint(20*shade,48,27),dark:tint(12*shade,52,39),
      body:tint(0,56,56),face:tint(-8*shade,52,73),light:tint(-18*shade,39,84),
      ivory:'#ffedcf'
    };
    if(type===12)return {
      ink:tint(38*shade,47,15),shadow:tint(29*shade,61,24),dark:tint(17*shade,76,35),
      body:tint(0,85,50),face:tint(-12*shade,89,62),light:tint(-24*shade,85,79),
      gold:'#ffcb75',ivory:'#fff5d8'
    };
    if(type===4||type===5)return {
      ink:tint(42*shade,43,12),shadow:tint(29*shade,53,23),dark:tint(17*shade,62,33),
      body:tint(0,type===4?77:56,48),face:tint(-11*shade,63,63),light:tint(-24*shade,71,82),
      gold:'#ffd383',ivory:'#fff6dc'
    };
    if(type===0||type===2)return {
      ink:tint(36*shade,38,14),shadow:tint(26*shade,52,24),dark:tint(17*shade,63,36),
      body:tint(0,type===2?78:53,49),face:tint(-12*shade,72,65),
      light:tint(-22*shade,74,83),ivory:'#fff6d9',gold:'#ffcf80'
    };
    if(type===8)return {
      ink:tint(28*shade,58,21),shadow:tint(21*shade,60,34),
      body:tint(0,74,49),face:tint(-12*shade,63,66),light:tint(-7*shade,69,86),
      opal:tint(47*shade,55,74),ivory:'#fff9e7',gold:'#ffda95'
    };
    if(type===6)return {
      ink:tint(48*shade,22,13),soot:tint(47*shade,22,22),coal:tint(37*shade,24,33),
      ash:tint(20*shade,26,49),shadow:tint(22*shade,63,23),dark:tint(14*shade,79,37),
      body:tint(0,93,55),face:tint(-11*shade,94,61),gold:tint(-24*shade,97,71),
      light:tint(-27*shade,97,84),ivory:'#fff4cc'
    };
    if(type===9)return {
      ink:tint(42*shade,55,13),shadow:tint(36*shade,62,25),dark:tint(24*shade,68,36),
      body:tint(0,68,56),face:tint(11*shade,65,50),light:tint(-8*shade,65,82),
      opal:tint(64*shade,58,78),ivory:'#fff9e8',gold:'#efca8a'
    };
    if(type===3)return {
      ink:tint(14*shade,46,17),shadow:tint(10*shade,64,31),dark:tint(6*shade,72,45),
      body:tint(0,75,60),face:tint(-16*shade,79,73),light:tint(-22*shade,72,87),
      ivory:'#fff5d9',gold:'#ffcd7a'
    };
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
