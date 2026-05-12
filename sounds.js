// Sound Effects using Web Audio API
const SFX={
  ctx:null,
  init(){if(!this.ctx)this.ctx=new(window.AudioContext||window.webkitAudioContext)();},
  play(freq,dur,type='sine'){
    this.init();const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(0.3,this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01,this.ctx.currentTime+dur);
    o.connect(g);g.connect(this.ctx.destination);
    o.start();o.stop(this.ctx.currentTime+dur);
  },
  correct(){this.play(523,0.1);setTimeout(()=>this.play(659,0.1),100);setTimeout(()=>this.play(784,0.15),200);},
  wrong(){this.play(200,0.3,'square');},
  levelUp(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.play(f,0.2),i*150));},
  click(){this.play(440,0.05);}
};
