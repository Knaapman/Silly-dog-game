import { useMemo, useEffect } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { activities, finales, byId } from './catalog';
import { useCampaign } from './state';

// The five medals and the seven smaller backstage souvenirs are part of
// the clubhouse wall. They never use up a child's furniture or trophy slots.
export function PartyAlbum(){
  const done=useCampaign(s=>s.done);
  const album=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=1024;
    canvas.height=256;
    const c=canvas.getContext('2d')!;
    c.beginPath();c.roundRect(4,4,1016,248,44);
    c.fillStyle='#283e68';c.fill();
    c.strokeStyle='#ffcf58';c.lineWidth=9;c.stroke();
    c.textAlign='center';
    c.textBaseline='middle';
    const medals=finales.map(id=>byId.get(id)!);
    const bonus=activities.filter(q=>q.kind==='extra');
    for(const [row,items] of [medals,bonus].entries()){
      items.forEach((q,i)=>{
        const earned=done.includes(q.id);
        const x=512+(i-(items.length-1)/2)*(row?134:184),y=row?191:79;
        c.fillStyle=earned?row?'#8cffdd':'#ffce48':'#567095';
        c.beginPath(); c.arc(x,y,row?44:62,0,Math.PI*2);c.fill();
        c.fillStyle='#b9cdf3';c.font=(row?57:81)+'px "Segoe UI Emoji", sans-serif';
        c.fillText(earned?q.icon:'✦',x,y+3);
      });
    }
    const tex=new CanvasTexture(canvas);tex.colorSpace=SRGBColorSpace;
    return tex;
  },[done]);
  useEffect(()=>()=>album.dispose(),[album]);
  return <mesh position={[0,3.04,-4.08]} name="Onze feestmedailles">
    <planeGeometry args={[5.85,1.46]}/>
    <meshBasicMaterial map={album} transparent toneMapped={false}/>
  </mesh>;
}
