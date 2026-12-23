// Heuristic Monte Carlo model, not a prediction of real human win rates.
// random: random teams, all spies sabotage. light: captains select with noisy suspicion, spies coordinate. voting: additional noisy approval and fifth rejection loss.

function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function run(n,m,plan,mode,games=15000,seed=82023){
 const R=rng(seed), rand=(a,b)=>a+R()*(b-a),range=Array.from({length:n},(_,i)=>i);
 let wins=0,rejections=0,steps=0,reach=Array(7).fill(0),fail=Array(7).fill(0),forced=0;
 for(let game=0;game<games;game++){
 const spies=new Set(range.slice().sort(()=>0).map(j=>[R(),j]).sort((a,b)=>a[0]-b[0]).slice(0,m).map(x=>x[1]));let suspicion=range.map(()=>m/n),cap=Math.floor(R()*n),mx=0,us=0,played=0,ref=0;
 for(let i=0;i<plan.length;){
  const [size,k]=plan[i],evil=spies.has(cap),strength=mode==='random'?0:mode==='light'?.60:1.55;
  let rank=range.map(j=>[rand(0,1)+strength*suspicion[j],j]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  let team=mode==='random'?rank.slice(0,size):[cap,...rank.filter(j=>j!==cap).slice(0,size-1)];
  if(evil&&mode!=='random'){
   let need=k-team.filter(j=>spies.has(j)).length;for(let j of rank){if(need<=0)break;if(spies.has(j)&&!team.includes(j)){let idx=team.map((v,l)=>[suspicion[v],l,v]).filter(a=>!spies.has(a[2])).sort((a,b)=>b[0]-a[0])[0]?.[1];if(idx!==undefined){team[idx]=j;need--}}}
  }
  let sc=team.filter(j=>spies.has(j)).length, avg=team.reduce((s,j)=>s+suspicion[j],0)/size, global=suspicion.reduce((s,v)=>s+v,0)/n;
  if(mode==='voting'){
   let yes=0;
   for(let j of range){let prob=spies.has(j)?(sc>=k?.9:.24):Math.max(.15,Math.min(.95,.77+(global-avg)*2+(team.includes(j)?.12:0)-(ref===0?.08:0)+ref*.08));if(R()<prob)yes++}
   if(yes<=n/2){ref++;rejections++;cap=(cap+1)%n;if(ref===5){mx=4;break}continue}
  }
  ref=0;reach[i]++;let count=sc;
  if(mode!=='random') {count=Math.min(sc,k);if(sc>=k&&R()<.10&&i<2&&mx<2)count=k-1;else if(sc<k&&R()<.65)count=0}
  if(count>=k){mx++;fail[i]++}else us++;
  if(mode!=='random'){
    // A public count is evidence of at least count spies; success without sabotage is weaker evidence.
    for(let j of team){if(count>0)suspicion[j]=Math.min(.97,suspicion[j]+.5*(count/size-suspicion[j])+.1);else suspicion[j]*=.78}
    // Normalize to the known number of spies (soft rather than exact deduction).
    let sum=suspicion.reduce((s,v)=>s+v,0);suspicion=suspicion.map(v=>Math.max(.02,Math.min(.98,v*m/sum)));
  }
  i++;played++;cap=(cap+1)%n;if(mx===4||us===4)break;
 }
 wins+=mx===4;steps+=played;
 }return {mx:Math.round(wins/games*1000)/10,missions:Math.round(steps/games*100)/100,rejected:Math.round(rejections/games*100)/100,fail:fail.map((x,i)=>Math.round(100*x/reach[i]))}
}
const plans={
  "13": [
    [
      3,
      1
    ],
    [
      4,
      2
    ],
    [
      5,
      2
    ],
    [
      6,
      2
    ],
    [
      6,
      3
    ],
    [
      7,
      3
    ],
    [
      7,
      3
    ]
  ],
  "14": [
    [
      3,
      2
    ],
    [
      4,
      2
    ],
    [
      5,
      2
    ],
    [
      6,
      3
    ],
    [
      6,
      3
    ],
    [
      6,
      3
    ],
    [
      7,
      3
    ]
  ],
  "15": [
    [
      4,
      2
    ],
    [
      5,
      2
    ],
    [
      5,
      2
    ],
    [
      6,
      3
    ],
    [
      6,
      3
    ],
    [
      7,
      3
    ],
    [
      7,
      3
    ]
  ]
};
for(const n of [13,14,15]) for(const mode of ['random','light','voting']) console.log({n,mode,...run(n,n===13?4:5,plans[n],mode,10000,93021)});
