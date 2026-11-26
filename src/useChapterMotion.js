import {useEffect} from 'react';
import gsap from 'gsap';
import {ScrollToPlugin} from 'gsap/ScrollToPlugin';

export function useChapterMotion(ready){
  useEffect(()=>{
    if(!ready)return;
    gsap.registerPlugin(ScrollToPlugin);
    const media=gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      const stops=[...document.querySelectorAll('.story > section, #contact')];
      const root=document.documentElement;
      root.classList.add('guided-scroll');
      let tween, total=0, last=0, touchY=null;
      const nearest=()=>stops.reduce((best,node,i)=>Math.abs(node.getBoundingClientRect().top)<Math.abs(stops[best].getBoundingClientRect().top)?i:best,0);
      function go(index){
        const target=stops[Math.max(0,Math.min(index,stops.length-1))];
        tween?.kill();
        tween=gsap.to(window,{scrollTo:{y:target,autoKill:false},duration:1.65,ease:'sine.inOut',onComplete:()=>{tween=null;}});
      }
      function step(delta){
        if(!tween)go(nearest()+Math.sign(delta));
      }
      function wheel(e){
        if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.cancelable)return;
        e.preventDefault();
        const now=performance.now();
        const fresh=now-last>180||Math.sign(total)!==Math.sign(e.deltaY);
        if(fresh)total=0;
        last=now;
        if(!Number.isFinite(total))return;
        total+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
        if(Math.abs(total)>=40){step(total);total=Math.sign(total)*Infinity;}
      }
      function start(e){touchY=e.touches.length===1?e.touches[0].clientY:null;}
      function move(e){
        if(touchY===null||e.touches.length!==1||!e.cancelable)return;
        e.preventDefault();
        const delta=touchY-e.touches[0].clientY;
        if(Number.isFinite(touchY)&&Math.abs(delta)>42){step(delta);touchY=Infinity;}
      }
      function end(){touchY=null;}
      function anchor(e){
        const link=e.target.closest?.('a[href^="#"]');
        const i=stops.findIndex(node=>'#'+node.id===link?.hash);
        if(i<0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        e.preventDefault();history.pushState(null,'',link.hash);go(i);
      }
      window.addEventListener('wheel',wheel,{passive:false});
      window.addEventListener('touchstart',start,{passive:true});
      window.addEventListener('touchmove',move,{passive:false});
      window.addEventListener('touchend',end);
      document.addEventListener('click',anchor);
      return ()=>{
        tween?.kill();root.classList.remove('guided-scroll');
        window.removeEventListener('wheel',wheel);window.removeEventListener('touchstart',start);
        window.removeEventListener('touchmove',move);window.removeEventListener('touchend',end);
        document.removeEventListener('click',anchor);
      };
    });
    return ()=>media.revert();
  },[ready]);
}
