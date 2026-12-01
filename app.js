"use strict";
const $=id=>document.getElementById(id);
let reports=[];
function node(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function showView(name){const news=name==="news";$("news-view").hidden=!news;$("about-view").hidden=news;$("tab-news").classList.toggle("active",news);$("tab-about").classList.toggle("active",!news);$("tab-news").setAttribute("aria-pressed",String(news));$("tab-about").setAttribute("aria-pressed",String(!news))}
function render(){
const q=$("search").value.trim().toLocaleLowerCase("et"),cat=$("category").value,day=$("day").value,list=$("stories");list.replaceChildren();let count=0;
for(const report of reports){if(!q&&day!==report.date)continue;for(const s of report.stories){if(cat&&s.category!==cat)continue;if(q&&!JSON.stringify(s).toLocaleLowerCase("et").includes(q))continue;
const card=node("article","");card.append(node("div",s.category+" · "+report.date,"tag"));
const heading=node("h3",""),title=node("button",s.title);title.type="button";title.className="story-title";title.setAttribute("aria-expanded","false");heading.append(title);card.append(heading);
card.append(node("p",s.summary));
const why=node("section","");why.className="why";why.append(node("h4","Miks see oluline on?"),node("p",s.why));card.append(why);
if(typeof s.detail==="string"&&s.detail.trim()){const details=node("details",""),label=node("summary","Loe pikemat ülevaadet");details.append(label);for(const para of s.detail.split(/\n\s*\n/)){if(para.trim())details.append(node("p",para.trim()))}title.addEventListener("click",()=>{details.open=!details.open});details.addEventListener("toggle",()=>{title.setAttribute("aria-expanded",String(details.open));label.textContent=details.open?"Sulge pikem ülevaade":"Loe pikemat ülevaadet"});card.append(details)}else{title.disabled=true;title.title="Pikemat ülevaadet selle loo kohta veel ei ole."}
const sources=node("div","");sources.className="sources";sources.append(node("h4","Allikad"));for(const source of s.sources||[]){try{const url=new URL(source.url);if(url.protocol!=="https:"&&url.protocol!=="http:")continue;const link=node("a",source.name);link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";sources.append(link)}catch{}}card.append(sources);list.append(card);count++}}
$("status").textContent=reports.length?(count+" uudist"+(q?" arhiivist":"")):"Esimest uudisteülevaadet pole veel avaldatud.";if(reports.length&&!count)list.append(node("p","Sobivaid uudiseid ei leitud."));
}
async function init(){$("tab-news").addEventListener("click",()=>showView("news"));$("tab-about").addEventListener("click",()=>showView("about"));try{const response=await fetch("news/reports.json",{cache:"no-cache"});if(!response.ok)throw Error("HTTP "+response.status);const data=await response.json();if(!Array.isArray(data.reports))throw Error("Vigane andmefail");reports=data.reports.sort((a,b)=>b.date.localeCompare(a.date));for(const report of reports){const option=node("option",report.date);option.value=report.date;$("day").append(option)}for(const id of ["day","category","search"])$(id).addEventListener(id==="search"?"input":"change",render);render()}catch{$("status").textContent="Uudiste laadimine ebaõnnestus. Proovi hiljem uuesti."}}
init();