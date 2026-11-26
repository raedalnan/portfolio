import {Component,useEffect,useState} from 'react';

export class StreetBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onFinish();}
  render(){return this.state.failed?<p className="message">The street could not load. You can still browse the portfolio.</p>:this.props.children;}
}

export default function Arrival({ready,percent,failed,onFinish}){
  const [dismissed,setDismissed]=useState(false);
  useEffect(()=>{
    if(!ready)return;
    const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:300;
    const timer=setTimeout(()=>setDismissed(true),delay);
    return ()=>clearTimeout(timer);
  },[ready]);
  if(dismissed)return null;
  return <div className="arrival" data-ready={ready} inert={ready}>
    <div className="arrivalTicket">
      <span className="location">Raed Alnen / Interactive portfolio</span>
      <h2>Arriving in Nacre.</h2>
      <div className="loadMeter">
        <label htmlFor="street-progress">Opening scene</label><strong>{ready&&!failed?100:percent}%</strong>
        <progress id="street-progress" max="100" value={ready&&!failed?100:percent}/>
      </div>
      <p role="status">{failed?'The 3D scene could not load.':ready?'Street ready':percent<48?'Loading the gateway and dragon…':percent<52?'Preparing textures and materials…':percent<94?'Assembling the visible street…':'Rendering lighting and effects…'}</p>
      {failed?<div><button onClick={()=>location.reload()}>Retry</button> <button onClick={onFinish}>Browse without 3D</button></div>:<details><summary>Loading details</summary><p>Gateway model and textures, visible street blocks, then lighting and particle effects. Later chapters stream as you approach.</p></details>}
    </div>
  </div>
}
