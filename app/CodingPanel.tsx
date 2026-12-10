// "use client";
// import {useState} from 'react';
// export default function CodingPanel({api,token}:{api:string,token:string}){const [lang,setLang]=useState(71),[code,setCode]=useState('a,b=map(int,input().split())\nprint(a+b)'),[input,setInput]=useState('2 3'),[result,setResult]=useState(''),[busy,setBusy]=useState(false);async function run(submit:boolean){setBusy(true);try{const r=await fetch(api+'/api/v1/coding/run',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({code,language:lang,input,submit})});const d=await r.json();setResult(r.ok?(submit?`${d.passed}/${d.total} tests passed`:d.results[0].output):d.message);}catch{setResult('Backend unavailable');}finally{setBusy(false);}}async function history(){try{const r=await fetch(api+'/api/v1/coding/history',{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error();const d=await r.json();setResult(d.map((x:{createdAt:string,passed:number,total:number})=>`${new Date(x.createdAt).toLocaleString()}: ${x.passed}/${x.total}`).join('\n')||'No submissions yet');}catch{setResult('History unavailable');}}return <section className="mx-auto my-6 max-w-5xl rounded-xl border p-5"><h2 className="text-xl font-bold">Coding practice</h2><p className="my-3">Add two integers. Read two space-separated integers and print their sum. Example: 2 3 → 5.</p><select className="rounded border bg-slate-800 p-2 text-white" value={lang} onChange={e=>{setLang(Number(e.target.value));setCode('');}}>{[[71,'Python'],[50,'C'],[54,'C++'],[62,'Java'],[63,'JavaScript']].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><textarea aria-label="Source code" className="my-3 min-h-64 w-full rounded bg-slate-900 p-4 font-mono text-white" value={code} onChange={e=>setCode(e.target.value)}/><label>Custom input<textarea className="block w-full rounded border p-2" value={input} onChange={e=>setInput(e.target.value)}/></label><div className="my-3 flex gap-2">{['Run code','Submit','My history'].map((x,i)=><button key={x} disabled={busy} className="rounded bg-emerald-800 px-4 py-2 text-white disabled:opacity-50" onClick={()=>i===2?history():run(i===1)}>{x}</button>)}</div><pre className="whitespace-pre-wrap">{busy?'Running…':result}</pre></section>}

"use client";

import { useEffect, useState } from "react";

type Question = {
  title: string;
  description: string;
  example: [string, string];
};

type Assessment = {
  id: string;
  company: string;
  role: string;
  difficulty: string;
  deadline: string;
  finished: boolean;
  scores: number[];
  codes: string[];
  languages: number[];
  questions: Question[];
};

type HistoryItem = {
  id: string;
  createdAt: string;
  difficulty: string;
  passed: number;
  total: number;
  finished: boolean;
};

export default function CodingPanel({
  api,
  token,
}: {
  api: string;
  token: string;
}) {
  const [assessment, setAssessment] =
    useState<Assessment | null>(null);

  const [difficulty, setDifficulty] = useState("Easy");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [index, setIndex] = useState(0);
  const [flagged, setFlagged] = useState<number[]>([]);
  const [codes, setCodes] = useState<string[]>(["", "", ""]);
  const [languages, setLanguages] = useState<number[]>([71, 71, 71]);
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  async function request(path: string, body?: object) {
    const response = await fetch(
      `${api}/api/v1/coding${path}`,
      {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }
    );

    const text = await response.text();
    let data;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Backend response: HTTP ${response.status}`);
    }

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  }

  function loadAssessment(data: Assessment) {
    setAssessment(data);
    setIndex(0);
    setFlagged([]);

    setCodes(
      data.questions.map((_, i) => data.codes?.[i] || "")
    );

    setLanguages(
      data.questions.map((_, i) => data.languages?.[i] || 71)
    );

    setInput(data.questions[0]?.example?.[0] || "");
    setRemaining(
      Math.max(
        0,
        Math.ceil((new Date(data.deadline).getTime() - Date.now()) / 1000)
      )
    );
    setResult("");
    setShowHistory(false);
  }

  async function startAssessment() {
    setBusy(true);
    setResult("");

    try {
      const data = await request("/assessment", {
        company,
        role,
        difficulty,
      });

      loadAssessment(data);
    } catch (error) {
      setResult(String(error));
    } finally {
      setBusy(false);
    }
  }

  async function resumeAssessment(id: string) {
    setBusy(true);

    try {
      loadAssessment(await request(`/assessment/${id}`));
    } catch (error) {
      setResult(String(error));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!assessment || assessment.finished) return;

    const update = () => {
      setRemaining(
        Math.max(
          0,
          Math.ceil(
            (new Date(assessment.deadline).getTime() - Date.now()) / 1000
          )
        )
      );
    };

    update();

    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [assessment]);

  const ended = Boolean(
    assessment && (assessment.finished || remaining === 0)
  );

  function changeQuestion(i: number) {
    setIndex(i);
    setInput(assessment?.questions[i]?.example?.[0] || "");
    setResult("");
  }

  async function runCode(submit: boolean) {
    if (!assessment || ended || busy) return;

    if (!codes[index]?.trim()) {
      setResult("Please write your code first.");
      return;
    }

    setBusy(true);
    setResult("");

    try {
      const data = await request(
        `/assessment/${assessment.id}/run`,
        {
          index,
          code: codes[index],
          language: languages[index],
          input,
          submit,
        }
      );

      if (submit) {
        setResult(
          `${data.passed}/${data.total} test cases passed`
        );

        setAssessment((previous) => {
          if (!previous) return previous;

          const scores = [...previous.scores];
          scores[index] = data.passed;

          return { ...previous, scores };
        });
      } else {
        setResult(
          data.results?.[0]?.output ?? "No output"
        );
      }
    } catch (error) {
      setResult(String(error));
    } finally {
      setBusy(false);
    }
  }

  async function finishAssessment() {
    if (!assessment || busy) return;

    if (!ended && !window.confirm("Finish this assessment?")) {
      return;
    }

    setBusy(true);

    try {
      const data = await request(
        `/assessment/${assessment.id}/finish`,
        {}
      );

      setAssessment(data);
      setResult("Assessment completed!");
    } catch (error) {
      setResult(String(error));
    } finally {
      setBusy(false);
    }
  }

  async function loadHistory() {
    setBusy(true);

    try {
      setHistory(await request("/history"));
      setShowHistory(true);
    } catch (error) {
      setResult(String(error));
    } finally {
      setBusy(false);
    }
  }

  const button =
  "rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50";
  const field =
  "w-full rounded-xl border border-slate-300 bg-transparent p-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700";
  const score =
    assessment?.scores?.reduce((a, b) => a + b, 0) || 0;

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <section className="mx-auto my-8 max-w-7xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-950">
      <h2 className="mb-4 text-2xl font-bold">
        Online Coding Assessment
      </h2>

      {!assessment && (
        <div className="space-y-4">
          <p>
            Practice placement-style coding questions
            in a timed assessment.
          </p>

          <input
            className={field}
            placeholder="Company (e.g. Amazon, TCS)"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />

          <input
            className={field}
            placeholder="Job role (e.g. Software Engineer)"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />

          <label>Difficulty</label>

          <select
            className="block w-full rounded-lg border bg-slate-800 p-3 text-white"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>

          <div className="rounded-lg border p-4">
            <p>Questions: 3</p>
            <p>Duration: 45 minutes</p>
            <p>Total test cases: 9</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              className={button}
              disabled={busy}
              onClick={startAssessment}
            >
              Start Assessment
            </button>

            <button
              className={button}
              disabled={busy}
              onClick={loadHistory}
            >
              My History
            </button>
          </div>
        </div>
      )}

      {assessment && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-lg">
            <div>
              <h3 className="font-bold">
                {assessment.difficulty} Assessment
              </h3>
              <p>{assessment.company || "General Coding Test"}</p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 px-6 py-3 font-mono text-3xl font-bold tabular-nums text-amber-300">
              {ended
                ? "Test ended"
                : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`}
            </div>
          </div>

          <div className="mb-5 flex flex-wrap gap-3">
            {assessment.questions.map((_, i) => (
              <button
                key={i}
                disabled={busy}
                onClick={() => changeQuestion(i)}
                className={`rounded-xl border px-4 py-3 font-semibold transition ${
  flagged.includes(i)
    ? "border-amber-500 bg-amber-400 text-black"
    : index === i
    ? "bg-indigo-600 text-white shadow-md"
    : "border-slate-500 hover:border-indigo-500"
}`}
              >
               {flagged.includes(i) && "⚑ "}
Q{i + 1} ({assessment.scores?.[i] || 0}/3)
              </button>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-900">
              <h3 className="mb-3 text-xl font-bold">
                {index + 1}. {assessment.questions[index].title}
              </h3>

              <p className="whitespace-pre-wrap">
                {assessment.questions[index].description}
              </p>

              <h4 className="mt-5 font-bold">Sample Input</h4>

              <pre className="my-2 whitespace-pre-wrap rounded bg-slate-900 p-3 text-white">
                {assessment.questions[index].example?.[0]}
              </pre>

              <h4 className="mt-4 font-bold">Expected Output</h4>

              <pre className="my-2 whitespace-pre-wrap rounded bg-slate-900 p-3 text-white">
                {assessment.questions[index].example?.[1]}
              </pre>
            </div>

            <div>
              <select
                disabled={ended || busy}
                className="mb-3 rounded-lg bg-slate-800 p-3 text-white"
                value={languages[index]}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setLanguages((old) =>
                    old.map((x, i) => i === index ? value : x)
                  );
                }}
              >
                <option value={71}>Python</option>
                <option value={50}>C</option>
                <option value={54}>C++</option>
                <option value={62}>Java</option>
                <option value={63}>JavaScript</option>
              </select>

              <textarea
                aria-label="Source code"
                disabled={ended || busy}
                spellCheck={false}
                placeholder="Write your solution here..."
                className="min-h-[380px] w-full rounded-2xl border border-slate-700 bg-[#0d1117] p-5 font-mono text-sm leading-7 text-slate-100 outline-none focus:border-indigo-500"
                value={codes[index] || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  setCodes((old) =>
                    old.map((x, i) => i === index ? value : x)
                  );
                }}
              />

              <label className="mt-3 block">Custom Input</label>

              <textarea
                className={field}
                disabled={ended || busy}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />

              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  className={button}
                  disabled={ended || busy}
                  onClick={() => runCode(false)}
                >
                  Run Code
                </button>

                <button
                  className="rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  disabled={ended || busy}
                  onClick={() => runCode(true)}
                >
                  Submit Solution
                </button>
              </div>
            </div>
          </div>

          <div className="my-5 flex flex-wrap gap-3">
            <button
              className={button}
              disabled={index === 0 || busy}
              onClick={() => changeQuestion(index - 1)}
            >
              Previous
            </button>

            <button
              className={button}
              disabled={index === assessment.questions.length - 1 || busy}
              onClick={() => changeQuestion(index + 1)}
            >
              Next Question
            </button>
            <button
  type="button"
  disabled={ended || busy || index === assessment.questions.length - 1}
  onClick={() => changeQuestion(index + 1)}
  className="rounded-xl border border-indigo-500 px-5 py-3 font-semibold text-indigo-500 transition hover:bg-indigo-500/10 disabled:opacity-50"
>
  Skip Question →
</button>
            <button
  type="button"
  disabled={ended || busy}
  aria-pressed={flagged.includes(index)}
  onClick={() =>
    setFlagged((old) =>
      old.includes(index)
        ? old.filter((i) => i !== index)
        : [...old, index]
    )
  }
  className={`rounded-xl border px-5 py-3 font-semibold transition disabled:opacity-50 ${
    flagged.includes(index)
      ? "border-amber-500 bg-amber-500 text-black"
      : "border-amber-500 text-amber-500 hover:bg-amber-500/10"
  }`}
>
  {flagged.includes(index)
    ? "⚑ Remove Flag"
    : "⚐ Flag for Review"}
</button>

            {!assessment.finished && (
              <button
                className={button}
                disabled={busy}
                onClick={finishAssessment}
              >
                Finish Assessment
              </button>
            )}
          </div>

          {ended && (
  <div className="my-6 rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-100 p-8 shadow-lg dark:border-indigo-800 dark:from-slate-900 dark:to-indigo-950">
    <h3 className="text-xl font-bold">
      Assessment Result
    </h3>

              <p className="my-5 text-6xl font-extrabold tracking-tight text-indigo-600 dark:text-indigo-400">
                {Math.round((score / 9) * 100)}%
              </p>

              <p>Test cases passed: {score}/9</p>

              {assessment.questions.map((q, i) => (
                <p key={i} className="mt-2">
                  {q.title}: {assessment.scores?.[i] || 0}/3
                </p>
              ))}

              <div className="mt-4 flex gap-3">
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => {
                    setAssessment(null);
                    setResult("");
                  }}
                >
                  New Assessment
                </button>

                <button
                  className={button}
                  disabled={busy}
                  onClick={loadHistory}
                >
                  My History
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <div className="my-6 overflow-hidden rounded-2xl border border-slate-700 bg-[#0d1117]">
  <div className="flex items-center gap-2 border-b border-slate-700 bg-slate-900 px-5 py-3">
    <span className="h-3 w-3 rounded-full bg-red-500" />
    <span className="h-3 w-3 rounded-full bg-yellow-500" />
    <span className="h-3 w-3 rounded-full bg-green-500" />

    <span className="ml-3 text-sm font-semibold text-slate-300">
      Execution Console
    </span>
  </div>

  <pre className="min-h-24 overflow-auto whitespace-pre-wrap p-5 font-mono text-sm text-slate-200">
    {busy ? "Processing..." : result || "Output will appear here."}
  </pre>
</div>

      {showHistory && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h3 className="mb-3 text-xl font-bold">
            My Assessment History
          </h3>

          {history.length === 0 && <p>No assessments yet.</p>}

          {history.map((item) => (
            <div
              key={item.id}
              className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div>
                <p className="font-bold">{item.difficulty}</p>
                <p>{new Date(item.createdAt).toLocaleString()}</p>
                <p>Score: {item.passed}/{item.total}</p>
                <p>{item.finished ? "Completed" : "In progress"}</p>
              </div>

              <button
                className={button}
                disabled={busy}
                onClick={() => resumeAssessment(item.id)}
              >
                {item.finished ? "View Result" : "Resume"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
