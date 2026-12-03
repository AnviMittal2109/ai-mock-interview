"use client";
import {useEffect,useRef,useState} from 'react';
export default function VideoPanel({question}:{question:string}) {
 const video=useRef<HTMLVideoElement>(null), stream=useRef<MediaStream|null>(null), mounted=useRef(true);
 const [enabled,setEnabled]=useState(false),[error,setError]=useState(''),[seconds,setSeconds]=useState(0);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stream.current?.getTracks().forEach(t=>t.stop());window.speechSynthesis?.cancel();}},[]);
 useEffect(()=>{if(!enabled)return;const id=setInterval(()=>setSeconds(s=>s+1),1000);return()=>clearInterval(id)},[enabled]);
 async function toggle(){if(stream.current){stream.current.getTracks().forEach(t=>t.stop());stream.current=null;setEnabled(false);return;}try{const s=await navigator.mediaDevices.getUserMedia({video:true,audio:false});if(!mounted.current){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;if(video.current)video.current.srcObject=s;setEnabled(true);setError('');}catch{setError('Camera unavailable. Check browser permissions.');}}
 return <section className="my-4 rounded-xl border border-emerald-700/30 p-4"><h3 className="font-bold">Video interview</h3><video ref={video} autoPlay muted playsInline className="my-3 aspect-video w-full rounded-lg bg-slate-900 object-contain"/><div className="flex flex-wrap gap-3"><button className="rounded bg-emerald-800 px-3 py-2 text-white" onClick={toggle}>{enabled?'Camera off':'Camera on'}</button><button className="rounded border px-3 py-2" onClick={()=>{if(!window.speechSynthesis)return setError('Speech playback unavailable');window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(question));}}>Read question aloud</button><span>{Math.floor(seconds/60)}m {seconds%60}s</span></div><p className="mt-2 text-sm">Use the existing voice input below to answer. Camera preview stays on this device; no video is recorded.</p>{error&&<p role="alert">{error}</p>}</section>
}
