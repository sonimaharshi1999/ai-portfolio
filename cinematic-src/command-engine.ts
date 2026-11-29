export interface Project {title:string; category?:string; description:string; difficulty?:string; tech_stack?:string[]; repo_url?:string; pypi_url?:string}
export interface Career {title:string; company:string; period?:string; highlights?:string[]}
export interface Profile {source_date?:string;name:string; title:string; summary:string; counts:Record<string,number>; projects:Project[]; experience:Career[]; skills?:Record<string,string[]>}
export interface Answer {text:string;projects:Project[];link?:"resume"|"career"|"catalog"|"professional"}
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9+#]+/g," ").trim();
const stop=new Set("a an the is are was were do does did can could would should tell me about show find search list please what which how many much of for to in on with and or his your my he you has have had all any some projects project experience work skills skill use uses using know knows built build".split(" "));
const words=(s:string)=>normalize(s).split(/\s+/).filter(x=>x&&!stop.has(x));
const match=(hay:string,term:string)=>(" "+normalize(hay)+" ").includes(" "+term+" ");
export function answerQuery(profile:Profile,query:string):Answer{
 const q=normalize(query),terms=words(q);
 const result=(text:string,projects:Project[]=[],link?:Answer["link"]):Answer=>({text,projects,link});
 if(!q)return result("Enter a project, skill or career question.");
 if(/^(hi|hello|hey|help|commands|menu)$/.test(q))return result("I am the local portfolio navigator. Ask about projects, technologies, experience, credentials or the resume. I search the published profile; I do not use an external language model.");
 if(/\b(resume|cv|curriculum vitae)\b/.test(q))return result("Open the full printable resume for detailed experience, skills and credentials.",[],"resume");
 if(/\b(how many|total|count|statistics|stats|metrics)\b/.test(q)){
  const c=profile.counts;return result("Profile snapshot: "+c.projects+" projects, "+c.technologies+" indexed technologies, "+c.credentials+" credentials and "+c.publications+" research publication entries. These are portfolio-record counts, not independently audited metrics.",[],"professional");
 }
 if(/^(who is|about|introduce|summary|profile|overview)\b/.test(q)&&(!terms.length||/\b(maharshi|soni|him|yourself|owner|profile|summary|overview)\b/.test(q)))return result(profile.summary,[],"professional");
 if(/\b(certifications?|credentials?|publications?|research papers?)\b/.test(q)&&!terms.some(t=>!["certifications","certification","credentials","credential","publications","publication","research","papers","paper"].includes(t)))return result("The profile records "+profile.counts.credentials+" credentials and "+profile.counts.publications+" research publication entries. Consult the professional profile for the detailed records.",[],"professional");
 const exact=profile.projects.filter(p=>normalize(p.title)===q||(" "+q+" ").includes(" "+normalize(p.title)+" "));
 if(exact.length===1)return result(exact[0].title+": "+exact[0].description,exact);
 if(/\b(experience|career|employers?|employment|pwc|guidewire|cto|pramukh|worked|roles?)\b/.test(q)&&!/\b(projects?|repository|repos?|tools?)\b/.test(q)){
  const matched=profile.experience.filter(x=>terms.some(t=>match(x.title+" "+x.company,t)));
  const rows=matched.length?matched:profile.experience;
  return result(rows.map(x=>x.title+" — "+x.company+" ("+(x.period||"Period not listed")+")"+(matched.length===1&&x.highlights?.length?"\n"+x.highlights.slice(0,3).join("\n"):"")).join("\n\n"),[],"career");
 }
 if(/\b(skills?|technologies|tech stack)\b/.test(q)&&terms.length===0||/^(skills|technologies|tech stack|list skills|show skills)$/.test(q)){
  return result(Object.entries(profile.skills||{}).map(([k,v])=>k+": "+v.slice(0,9).join(", ")+(v.length>9?" …":"")).join("\n\n"),[],"professional");
 }
 const ranked=profile.projects.map(p=>{const title=normalize(p.title),cat=normalize(p.category||""),stack=(p.tech_stack||[]).map(normalize),desc=normalize(p.description);let score=0,hits=0;for(const t of terms){const weight=match(title,t)?8:stack.some(x=>match(x,t))?5:match(cat,t)?4:match(desc,t)?1:0;if(weight){score+=weight;hits++}}return {p,score,hits}}).filter(x=>x.hits>0&&x.hits>=Math.ceil(terms.length/2)).sort((a,b)=>b.score-a.score||a.p.title.localeCompare(b.p.title));
 if(ranked.length){const top=ranked.slice(0,5).map(x=>x.p);return result("Found "+ranked.length+" matching portfolio project"+(ranked.length===1?"":"s")+". "+(ranked.length===1?top[0].description:"Open a case file for the description and technology stack."),top,"catalog")}
 const skillMatches=Object.entries(profile.skills||{}).flatMap(([k,v])=>v.filter(s=>terms.some(t=>match(s,t))).map(s=>s+" ("+k+")"));
 if(skillMatches.length)return result("Listed skill matches: "+skillMatches.slice(0,12).join(", ")+". Listed familiarity is not proof of production deployment.",[],"professional");
 if(/^(projects|show projects|list projects|all projects)$/.test(q))return result("Explore all "+profile.projects.length+" project records in the archive.",[],"catalog");
 return result("I could not find a matching record in the published profile. Try a specific technology, project title, employer or ask for portfolio statistics.");
}
