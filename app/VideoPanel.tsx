"use client";
import {useEffect,useRef,useState} from 'react';
export default function VideoPanel({question}:{question:string}) {
 const video=useRef<HTMLVideoElement>(null), stream=useRef<MediaStream|null>(null), mounted=useRef(true);
 const [enabled,setEnabled]=useState(false),[error,setError]=useState(''),[seconds,setSeconds]=useState(0);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stream.current?.getTracks().forEach(t=>t.stop());window.speechSynthesis?.cancel();}},[]);
 useEffect(()=>{if(!enabled)return;const id=setInterval(()=>setSeconds(s=>s+1),1000);return()=>clearInterval(id)},[enabled]);
 async function toggle(){if(stream.current){stream.current.getTracks().forEach(t=>t.stop());stream.current=null;setEnabled(false);return;}try{const s=await navigator.mediaDevices.getUserMedia({video:true,audio:false});if(!mounted.current){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;if(video.current)video.current.srcObject=s;setEnabled(true);setError('');}catch{setError('Camera unavailable. Check browser permissions.');}}

return (
  <section className="my-6 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-5 text-white shadow-xl sm:p-6">

    {/* Interview Header */}

    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-xs font-bold tracking-widest text-indigo-400">
          INTERVIEWPREP AI
        </p>

        <h3 className="mt-2 text-2xl font-bold">
          AI Video Interview
        </h3>

        <p className="mt-1 text-sm text-slate-400">
          Your virtual interview workspace
        </p>
      </div>

      <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-5 py-3 font-mono text-xl font-bold text-indigo-300">
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:
        {String(seconds % 60).padStart(2, "0")}
      </div>
    </div>

    {/* Video Workspace */}

    <div className="grid gap-4 md:grid-cols-2">

      {/* Candidate Camera */}

      <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">

        <video
          ref={video}
          autoPlay
          muted
          playsInline
          className="aspect-video w-full object-contain"
        />

        {!enabled && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-800 text-3xl">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-8 w-8 text-slate-400"
              >
                <rect x="3" y="6" width="13" height="12" rx="2" />
                <path d="m16 10 5-3v10l-5-3M3 3l18 18" />
              </svg>
            </div>

            <p className="text-sm text-slate-400">
              Camera is off
            </p>
          </div>
        )}

        <div className="absolute bottom-3 left-3 rounded-lg bg-black/60 px-3 py-2 text-xs text-white">
          You · Candidate
        </div>

        {enabled && (
          <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
            Camera active
          </div>
        )}
      </div>

      {/* AI Interviewer */}

      <div className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-800">

        <div className="absolute left-4 top-4 flex items-center gap-2 text-xs text-indigo-200">
          <span className="h-2 w-2 rounded-full bg-green-400" />
          AI Interviewer
        </div>

        <div className="ai-preview flex h-24 w-24 items-center justify-center rounded-full border border-indigo-300/30 bg-indigo-500 shadow-xl shadow-indigo-500/30">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-12 w-12 text-white"
          >
            <rect x="3" y="6" width="18" height="14" rx="4" />
            <path d="M12 2v4M9 15h6" />
            <circle cx="8" cy="11" r="1" />
            <circle cx="16" cy="11" r="1" />
          </svg>

        </div>

        <div className="mt-5 flex h-8 items-center gap-1.5">
          {[10, 22, 14, 30, 18, 28, 12, 20].map(
            (height, index) => (
              <span
                key={index}
                className="w-1.5 rounded-full bg-indigo-300"
                style={{ height: `${height}px` }}
              />
            )
          )}
        </div>

        <p className="mt-3 text-xs text-indigo-200">
          Your virtual interviewer
        </p>

      </div>
    </div>

    {/* Current Question */}

    <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-900 p-5">

      <p className="mb-3 text-xs font-bold tracking-widest text-indigo-400">
        CURRENT QUESTION
      </p>

      <p className="text-lg font-medium leading-relaxed text-slate-100">
        {question}
      </p>

    </div>

    {/* Interview Controls */}

    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">

      <button
        type="button"
        onClick={toggle}
        className={`rounded-xl px-6 py-3 text-sm font-semibold text-white transition ${
          enabled
            ? "bg-red-600 hover:bg-red-700"
            : "bg-indigo-600 hover:bg-indigo-700"
        }`}
      >
        {enabled ? "Camera off" : "Camera on"}
      </button>

      <button
        type="button"
        className="rounded-xl border border-slate-600 bg-slate-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
        onClick={() => {
          if (!window.speechSynthesis) {
            return setError("Speech playback unavailable");
          }

          window.speechSynthesis.cancel();

          window.speechSynthesis.speak(
            new SpeechSynthesisUtterance(question)
          );
        }}
      >
        Read question aloud
      </button>

    </div>

    <p className="mt-5 text-center text-xs leading-6 text-slate-400">
      Use the existing voice input below to answer.
      Camera preview stays on this device.
      No video is recorded.
    </p>

    {error && (
      <p
        role="alert"
        className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
      >
        {error}
      </p>
    )}

  </section>
);
}
