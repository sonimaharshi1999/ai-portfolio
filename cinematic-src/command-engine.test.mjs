import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {answerQuery} from "./command-engine.ts";
const p=JSON.parse(readFileSync(new URL("../docs/cinematic/profile.json",import.meta.url),"utf8"));
const cases=[
["stats",a=>a.text.includes("66 projects")&&a.text.includes("278")],
["Tell me about InterviewGuruji",a=>a.projects.length===1&&a.projects[0].title==="InterviewGuruji"],
["Show RAG projects",a=>a.projects.length>0&&a.projects.length<=5],
["PwC experience",a=>a.link==="career"&&a.text.includes("PwC")&&!a.text.includes("Pramukh")],
["List skills",a=>a.text.includes("Python")&&a.link==="professional"],
["Resume",a=>a.link==="resume"],
["zzzxxy nonexistent",a=>a.projects.length===0&&a.text.includes("could not find")],
["",a=>a.text.includes("Enter")],
["all projects",a=>a.link==="catalog"],
["hello",a=>a.text.includes("local portfolio navigator")],
["research publications",a=>a.text.includes("6 research")],
["show graph-based QA agent",a=>a.projects[0]?.title==="Graph-based QA Agent"]
];
for(const [q,check] of cases){const a=answerQuery(p,q);assert(check(a),"Failed: "+q+" "+JSON.stringify(a));console.log("PASS",q)}
console.log("PASS_COUNT",cases.length);
