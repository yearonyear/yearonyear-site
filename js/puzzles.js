/* Year on Year: three money puzzles, guess first then see */
(function(){
var Y=window.Y;if(!Y)return;var num=Y.num,money=Y.money,rs=Y.rs,T=Y.T,esc=Y.esc,fmt=Y.fmt,R=Y.R,reduce=Y.reduce,onView=Y.onView,payBand=Y.payBand,ageBand=Y.ageBand,mk=Y.mk;
/* puzzles */
(function(){
  function fv(P,r,n){return P*Math.pow(1+r/100,n)}
  function cardMonths(B,pm,r){r=r/100;if(B<=0)return 0;if(pm<=0)return Infinity;if(r<=0)return B/pm;if(pm<=B*r)return Infinity;return -Math.log(1-r*B/pm)/Math.log(1+r)}
  function sip(m,rate,months){var i=Math.pow(1+rate/100,1/12)-1;if(i<=0)return m*months;return m*((Math.pow(1+i,months)-1)/i)}
  var P=[
   {id:'rate',q:'A loan app says its rate is "only 2% a month". You borrow '+R+'10,000, pay nothing back for a year, and each month\'s interest is added to what you owe. How much do you owe after 12 months?',
    min:11000,max:16000,step:100,start:12000,ans:10000*Math.pow(1.02,12),show:function(v){return R+fmt.format(Math.round(v))},
    judge:function(g,a){var off=Math.abs(g-a);return off<=100?['good','Spot on',true]:off<=250?['mid','Close',true]:['far','Off by '+R+fmt.format(Math.round(off)),false]},
    answer:'₹12,682',why:'Not ₹12,400. Each month\'s 2% is charged on last month\'s interest too. "2% a month" sounds small, but it works out to about 27% a year once it builds up.',
    fact:'Since 1 October 2024, banks and NBFCs must give you a Key Facts Statement before you sign a personal, vehicle, home or other retail loan. It shows the yearly cost with all charges included, called the APR, so you can compare loans on one number (RBI circular, 15 April 2024). Credit cards are not covered.',
    own:[['You borrow',10000,'m'],['Rate a month (%)',2,'p'],['Months',12,'y']],ownCalc:function(v){if(v[0]<=0)return 'Type what you borrow.';var x=v[0]*Math.pow(1+v[1]/100,v[2]),yr=(Math.pow(1+v[1]/100,12)-1)*100;return 'After '+v[2]+(v[2]===1?' month':' months')+' you owe '+rs(x)+'. '+v[1]+'% a month works out to about '+(Math.round(yr*10)/10)+'% a year.'}},
   {id:'card',q:'You owe '+R+'50,000 on a credit card that charges 3.75% a month. You pay '+R+'2,500 every month and spend nothing more on it. How many months until it\'s cleared?',
    min:6,max:60,step:1,start:20,ans:cardMonths(50000,2500,3.75),show:function(v){return Math.round(v)+' months'},
    answer:'About 38 months, and about ₹44,000 extra in interest',why:'At 3.75% a month, ₹1,875 of your first ₹2,500 goes to interest. Only ₹625 reduces what you owe.',
    fact:'3.75% a month (45% a year) is the rate HDFC Bank publishes for most of its credit cards. GST at 18% is charged on the interest on top, so the real cost is higher.',
    own:[['You owe',50000,'m'],['You pay each month',2500,'m'],['Monthly charge (%)',3.75,'p']],ownCalc:function(v){var n=cardMonths(v[0],v[1],v[2]);if(v[0]<=0)return 'Type what you owe to see how long it takes to clear.';if(v[1]<=0)return 'Type what you pay each month.';if(!isFinite(n))return 'At this payment the interest is bigger than what you pay, so the balance never goes down.';var c=Math.max(1,Math.ceil(n));return 'Cleared in about '+c+(c===1?' month.':' months.')+' Extra paid in interest: about '+rs(n*v[1]-v[0])+'.'}},
   {id:'early',q:'Asha invests '+R+'5,000 a month from 25 to 35, then stops. Ravi starts at 35 and invests '+R+'5,000 a month until 60. Both earn the same 10% a year. Who has more at 60?',
    opts:['Asha','Ravi','About the same'],right:0,
    answer:'Asha, with about ₹1.08 crore against Ravi\'s ₹61.7 lakh',why:'Asha put in ₹6 lakh. Ravi put in ₹15 lakh. Asha\'s money simply had ten more years to grow. Starting early beats putting in more.',
    fact:'10% keeps the arithmetic simple. From 2000 to 2025, the Nifty 50 with dividends grew about 13% a year and bank FDs about 7%, before tax. Shares fell in 5 of those 26 years, once by 51%.',
    own:[['Monthly amount',5000,'m'],['Return a year (%)',10,'p']],ownCalc:function(v){var a=sip(v[0],v[1],120)*Math.pow(1+v[1]/100,25),b=sip(v[0],v[1],300);return 'Asha: '+rs(a)+' from '+rs(v[0]*120)+' put in. Ravi: '+rs(b)+' from '+rs(v[0]*300)+' put in.'}}
  ];
  P=[P[0],P[2],P[1]];
  if(!document.getElementById('pzBody'))return;var body=document.getElementById('pzBody'),nEl=document.getElementById('pzN'),dots=document.getElementById('pzDots'),k=0,res=[];
  dots.innerHTML=P.map(function(){return '<i></i>'}).join('');
  function paintDots(){[].forEach.call(dots.children,function(d,i){d.className=res[i]===true?'ok':res[i]===false?'miss':i===k?'on':''})}
  function ownHtml(p){return '<details class="own"><summary>Try your own numbers</summary><div class="fields">'+p.own.map(function(o,i){return '<div><label for="ow'+i+'">'+o[0]+'</label>'+(o[2]==='m'?'<div class="money"><span>₹</span><input class="nb" id="ow'+i+'" inputmode="numeric" value="'+fmt.format(o[1])+'"></div>':'<input class="nb" id="ow'+i+'" inputmode="decimal" value="'+o[1]+'">')+'</div>'}).join('')+'</div><div class="res" id="owRes"></div></details>'}
  function wireOwn(p){
    var ins=p.own.map(function(o,i){return document.getElementById('ow'+i)}),out=document.getElementById('owRes'),tm=null,sends=0;
    function go(){var v=ins.map(function(el,i){var x=p.own[i][2]==='m'?num(el):parseFloat(el.value)||0;if(!isFinite(x)||x<0)x=0;return p.own[i][2]==='p'?Math.min(x,100):p.own[i][2]==='y'?Math.max(1,Math.min(60,Math.round(x))):Math.min(x,99999999999)});out.textContent=p.ownCalc(v);
      clearTimeout(tm);tm=setTimeout(function(){if(sends<3){sends++;var pr={id:p.id};v.forEach(function(x,i){pr['v'+(i+1)]=x});T('puzzle_own',pr)}},2500)}
    ins.forEach(function(el,i){if(p.own[i][2]==='m')money(el,go);else el.addEventListener('input',go)});
    out.textContent=p.ownCalc(p.own.map(function(o){return o[1]}));
  }
  function top(){var el=document.getElementById('puz');if(el.getBoundingClientRect().top<0&&el.scrollIntoView)el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
  function verdict(g,a){var off=Math.abs(g-a)/a;return off<=.05?['good','Spot on',true]:off<=.15?['mid','Close',true]:['far','Off by '+Math.round(off*100)+'%',false]}
  function show(i){
    k=i;var p=P[i];nEl.textContent='Puzzle '+(i+1)+' of '+P.length;paintDots();
    var h='<div class="fade"><h3>'+esc(p.q)+'</h3>';
    if(p.opts){h+='<div class="opts">'+p.opts.map(function(o,j){return '<button type="button" data-j="'+j+'">'+esc(o)+'</button>'}).join('')+'</div>'}
    else{h+='<label for="pg">Your guess</label><div class="guessv" id="pgv">'+esc(p.show(p.start))+'</div><input type="range" id="pg" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+p.start+'"><div class="ends"><span>'+esc(p.show(p.min))+'</span><span>'+esc(p.show(p.max))+'</span></div><div class="actions"><button type="button" class="btn sm" id="lock">Lock in my guess</button></div>'}
    h+='<div id="rv"></div></div>';body.innerHTML=h;
    if(p.opts){body.querySelectorAll('.opts button').forEach(function(b){b.addEventListener('click',function(){if(body.querySelector('.opts button.pick'))return;b.classList.add('pick');var ok=+b.dataset.j===p.right;reveal(p,ok?['good','Right',true]:['far','Not quite',false],null)})})}
    else{var g=document.getElementById('pg');g.addEventListener('input',function(){document.getElementById('pgv').textContent=p.show(+g.value)});
      document.getElementById('lock').addEventListener('click',function(){g.disabled=true;this.remove();reveal(p,(p.judge||verdict)(+g.value,p.ans),+g.value)})}
  }
  function reveal(p,v,guess){
    res[k]=v[2];paintDots();T('puzzle_answer',{id:p.id,result:v[2]?'close':'far',verdict:v[1].replace(/[0-9]+%/,'x%'),guess:guess===null?String(v[1]):Math.round(guess)});
    var h='<div class="reveal-box fade"><span class="verdict '+v[0]+'">'+esc(v[1])+'</span><p class="answer">'+esc(p.answer)+'</p>';
    if(guess!==null){var mx=Math.max(guess,p.ans)*1.1;h+='<div class="cmp"><div class="row you"><span>Your guess</span><div class="track"><div class="fill" data-w="'+(guess/mx*100)+'"></div></div><b>'+esc(p.show(guess))+'</b></div><div class="row ans"><span>Answer</span><div class="track"><div class="fill" data-w="'+(p.ans/mx*100)+'"></div></div><b>'+esc(p.show(p.ans))+'</b></div></div>'}
    h+='<p class="why">'+esc(p.why)+'</p><p class="fact">'+esc(p.fact)+'</p>'+ownHtml(p);
    h+='<div class="actions">'+(k<P.length-1?'<button type="button" class="btn sm" id="nx">Next puzzle</button>':'<button type="button" class="btn sm" id="nx">See how you did</button>')+'</div></div>';
    var rv=document.getElementById('rv');rv.innerHTML=h;if(v[0]==='good'&&window.yoyFun)setTimeout(function(){yoyFun.burst(rv.querySelector('.verdict'))},250);
    setTimeout(function(){rv.querySelectorAll('.fill').forEach(function(f){f.style.width=f.dataset.w+'%'})},30);
    wireOwn(p);
    document.getElementById('nx').addEventListener('click',function(){if(k<P.length-1)show(k+1);else done();top()});
  }
  function done(){
    var c=res.filter(function(x){return x}).length;nEl.textContent='Your result';paintDots();T('puzzle_done',{score:c});try{document.dispatchEvent(new CustomEvent('yoy:pz',{detail:c}))}catch(e){}
    var line=c===3?'Three out of three. You already think the way money actually grows.':c===2?'Two of three close. The one most people miss is the credit card, or how much starting early matters.':'That\'s normal: these are exactly the ones most people get wrong, and now you know them.';
    body.innerHTML='<div class="fade"><div class="pzmarks" aria-hidden="true">'+res.map(function(x){return '<i class="'+(x?'ok':'')+'">'+(x?'✓':'·')+'</i>'}).join('')+'</div><div class="guessv">'+c+' of 3</div><p class="why">'+esc(line)+'</p><div class="actions"><a class="btn sm" href="../grow/index.html" data-track="pz_to_grow">Next: how money grows</a><button type="button" class="btn sm alt" id="again">Play again</button></div><div class="pzshare"></div></div>';
    if(window.yoyFun)setTimeout(function(){if(c>=2)yoyFun.burst(body.querySelector('.guessv'),c===3);yoyFun.badge('puzzles')},500);if(window.yoyShare)yoyShare.mount(body.querySelector('.pzshare'),{from:'puzzles',path:'/puzzles/',title:'Try them on a friend',why:'Most people get at least one of these wrong. They make a good question to throw at a friend or the family group.',result:'Include my score',text:function(r){return 'Three money puzzles most people get wrong. Guess first, then see the answer.'+(r?' I got '+c+' of 3.':'')}});
    document.getElementById('again').addEventListener('click',function(){res=[];show(0);top()});
  }
  show(0);
})();

})();
