const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const html=fs.readFileSync(__dirname+'/../radio-ombra.html','utf8'),code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
let tests=0;
function storage(initial={}){return {data:{...initial},getItem(k){return this.data[k]??null},setItem(k,v){this.data[k]=v}}}
function harness(local=storage(),session=storage()){
 const handlers={}, elements={};
 const el=()=>({innerHTML:'',dataset:{},open:false,style:{setProperty(){}},classList:{add(){},remove(){}},parentElement:{clientHeight:960},scrollHeight:300,offsetHeight:300,addEventListener(k,f){handlers['el:'+k]=f},querySelector(){return null},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false;handlers['el:close']?.()},animate(){}});
 const document={getElementById(id){return elements[id]??=el()},querySelector(){return {...el(),offsetHeight:66}},addEventListener(k,f){handlers[k]=f},fonts:{ready:{then(){}}}};
 const window={addEventListener(){},scrollTo(){},visualViewport:{addEventListener(){},height:840,offsetTop:0}};
 const cx=vm.createContext({document,window,localStorage:local,sessionStorage:session,crypto:crypto.webcrypto,getComputedStyle:()=>({paddingTop:'0',paddingBottom:'0'}),matchMedia:()=>({matches:true}),requestAnimationFrame:()=>{},innerHeight:840});
 vm.runInContext(code,cx);
 const v=expr=>vm.runInContext(expr,cx);
 const click=a=>{const pat=new RegExp('<button[^>]*data-a="'+a+'"[^>]*>'),matches=elements.view.innerHTML.match(pat)||elements.nav.innerHTML.match(pat)||elements.modal.innerHTML.match(pat);assert(matches,'button absent: '+a+' / '+v('g.phase'));assert(!matches[0].includes('disabled'),'button disabled: '+a);handlers.click({detail:1,target:{closest:()=>({dataset:{a},disabled:false})}})};
 const eq=(actual,expected)=>{assert.deepEqual(JSON.parse(JSON.stringify(actual)),expected);tests++};
 return {v,click,eq,elements,local,session,input:(i,value)=>handlers.input({target:{dataset:{i},value}})}
}
const baseline=n=>{const m=n<=6?2:n<=9?3:4,u=n-m,a=Math.ceil(n/3),b=Math.min(u,Math.floor(n/2)),c=Math.min(u,b+1);return {short:[[a,1],[b,1],[b,1],[c,2],[c,1]],long:[[a,1],[b,2],[b,1],[c,2],[b,m===2?1:2],[c,2],[c,m===2?1:2]]}};
for(let n=5;n<=12;n++){const h=harness(storage({'mesa-prefs':JSON.stringify({num:n})}));h.eq(h.v('plan()'),baseline(n).long);h.click('short');h.eq(h.v('plan()'),baseline(n).short)}
const expected={13:[[3,1],[4,2],[5,2],[6,2],[6,3],[7,3],[7,3]],14:[[3,2],[4,2],[5,2],[6,3],[6,3],[6,3],[7,3]],15:[[4,2],[5,2],[5,2],[6,3],[6,3],[7,3],[7,3]]};
for(const n of [13,14,15]){
 for(const cards of [false,true])for(const mexicoWins of [false,true]){
 const h=harness(storage({'mesa-prefs':JSON.stringify({num:12,short:true,names:Array(12).fill('')})}));
 for(let i=12;i<n;i++)h.click('plus');
 h.eq(h.v('[N,M,U,Q,g.short,g.names.length]'),[n,n===13?4:5,n-(n===13?4:5),Math.floor(n/2)+1,false,15]);h.eq(h.v('plan()'),expected[n]);
 assert(h.elements.view.innerHTML.match(/data-a="short"[^>]*disabled/));tests++;
 if(n===15){assert(h.elements.view.innerHTML.match(/data-a="plus"[^>]*disabled/));tests++}
 h.click('names');assert(h.elements.modal.innerHTML.includes('data-i="'+(n-1)+'"'));tests++;
 for(let i=0;i<n;i++)h.input(i,'Player '+(i+1));h.click('close');
 h.click('help');assert(h.elements.modal.innerHTML.includes('Vince chi arriva a 4'));assert(h.elements.modal.innerHTML.includes('anche 2'));h.click('close');tests+=2;
 if(cards)h.click('cards');h.click('start');
 if(cards){h.eq(h.v('g.phase'),'prepare');h.click('ready')}
 else{h.eq(h.v('new Set(g.spies).size'),n===13?4:5);
 for(let i=0;i<n;i++){h.eq(h.v('g.cursor'),i);h.click('show');assert(h.elements.view.innerHTML.includes('Player '+(i+1)));h.click('hide')}
 }
 h.eq(h.v('g.phase'),'team');
 for(let i=0;i<7;i++){
 const [size,k]=expected[n][i],sabotaged=i===6?mexicoWins:i%2===1,count=sabotaged?k:k-1;
 const team=cards?Array.from({length:size},(_,j)=>j):h.v('g.spies.slice(0,'+count+').concat(ids.filter(j=>!g.spies.includes(j)).slice(0,'+(size-count)+')).sort((a,b)=>a-b)');
 h.eq(team.length,size);for(const j of team)h.click('pick'+j);
 h.click('propose');h.click('yes');
 if(cards){h.click('num'+count);h.click('record')}
 else{for(const j of team){h.click('show');if(h.v('g.spies.includes('+j+')'))h.click('jam');else {assert(h.elements.view.innerHTML.match(/data-a="jam"[^>]*disabled/));h.click('send')}}h.click('record')}
 h.eq(h.v('g.log.at(-1)'),{size,threshold:k,count,ok:!sabotaged});
 h.click('next');h.eq(h.v('g.phase'),i===6?'end':'team');
 }
 assert(h.elements.view.innerHTML.includes(mexicoWins?'Vincono i messicani':'Vincono gli americani'));tests++;
 const restored=harness(h.local,h.session);h.eq(restored.v('[g.phase,g.log.length,g.names[N-1]]'),['end',7,'Player '+n]);
 h.click('start');h.eq(h.v('g.log.length'),0);
 }
 const h=harness(storage({'mesa-prefs':JSON.stringify({num:n,cards:true})}));h.click('start');h.click('ready');for(let i=0;i<5;i++){for(let j=0;j<expected[n][0][0];j++)h.click('pick'+j);h.click('propose');h.click('no')}
 h.eq(h.v('[g.phase,g.reject]'),['end',5]);assert(h.elements.view.innerHTML.includes('Vincono i messicani'));tests++;
}

/* Public history: group proposals by mission, keep secret choices hidden until reveal. */
for(const cards of [true,false]){
 const h=harness(storage({'mesa-prefs':JSON.stringify({num:15,cards,names:['<A>', 'B']})}));
 function has(s){assert(h.elements.modal.innerHTML.includes(s),s);tests++}
 function lacks(s){assert(!h.elements.modal.innerHTML.includes(s),s);tests++}
 function publicHistory(){assert(h.elements.nav.innerHTML.includes('data-a="history"'));tests++}
 function hiddenHistory(){assert(!h.elements.nav.innerHTML.includes('data-a="history"'));tests++}
 hiddenHistory();h.click('start');hiddenHistory();
 if(cards)h.click('ready');else for(let j=0;j<15;j++){hiddenHistory();h.click('show');hiddenHistory();h.click('hide')}
 publicHistory();h.click('history');has('Nessuna missione o proposta');h.click('close');
 for(let j=0;j<4;j++)h.click('pick'+j);h.click('propose');h.click('no');
 h.click('history');has('1 proposta respinta');has('&lt;A&gt;');lacks('<A>');h.click('close');
 for(let j=0;j<4;j++)h.click('pick'+j);h.click('propose');h.click('yes');
 if(cards){publicHistory();h.click('num2');h.click('history');has('IN CORSO');has('esito non ancora rivelato');lacks('PUNTO MESSICO');lacks('2 / 2');h.click('close');h.click('record')}
 else{for(const j of [0,1,2,3]){hiddenHistory();h.click('show');hiddenHistory();h.click('send')}publicHistory();h.click('history');has('IN CORSO');lacks('PUNTO USA');h.click('close');h.click('record')}
 publicHistory();h.click('history');has(cards?'PUNTO MESSICO':'PUNTO USA');has(cards?'2 / 2':'0 / 2');has('1 proposta respinta');has('Missione 1');h.click('close');h.click('next');
 for(let j=0;j<5;j++)h.click('pick'+j);h.click('propose');h.click('no');
 h.click('history');has('Missione 2');assert(h.elements.modal.innerHTML.indexOf('Missione 2')<h.elements.modal.innerHTML.indexOf('Missione 1'));tests++;h.click('close');
}
console.log('PASS '+tests+' assertions: legacy plans, 13–15 full phone/card games, both winners, 5 rejects, migration, names, resume, rematch and public history privacy.');
