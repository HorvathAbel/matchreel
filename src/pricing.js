const el=id=>document.getElementById(id);
const hu=document.body.dataset.lang==="hu";
const key="matchreel.interest.v1";
function show(){
 try{
 const d=JSON.parse(localStorage.getItem(key)||"null");
 if(d){el("interest-plan").value=d.plan;el("interest-feature").value=d.feature;el("interest-status").textContent=hu?"Az érdeklődésed ebben a böngészőben mentve. Nem küldtünk el adatot.":"Your interest is saved in this browser. No data was sent.";}
 else el("interest-status").textContent="";
 }catch{}
}
document.querySelectorAll("[data-plan]").forEach(a=>a.addEventListener("click",()=>{el("interest-plan").value=a.dataset.plan;}));
el("interest-form").addEventListener("submit",e=>{
 e.preventDefault();
 try{localStorage.setItem(key,JSON.stringify({plan:el("interest-plan").value,feature:el("interest-feature").value,savedAt:new Date().toISOString()}));show();}
 catch{el("interest-status").textContent=hu?"A böngésző nem engedélyezi a helyi mentést.":"This browser does not allow local saving.";}
});
el("interest-clear").addEventListener("click",()=>{
 try{localStorage.removeItem(key);}catch{}
 el("interest-status").textContent=hu?"A mentett érdeklődés törölve.":"Saved interest cleared.";
});
show();
