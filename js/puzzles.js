/* Year on Year: three money puzzles, guess first then see */
(function(){
var Y=window.Y;if(!Y)return;var num=Y.num,money=Y.money,rs=Y.rs,T=Y.T,esc=Y.esc,fmt=Y.fmt,R=Y.R,reduce=Y.reduce,onView=Y.onView,payBand=Y.payBand,ageBand=Y.ageBand,mk=Y.mk;
/* puzzles */
(function(){
  function fv(P,r,n){return P*Math.pow(1+r/100,n)}
  function cardMonths(B,pm,r){r=r/100;if(B<=0)return 0;if(pm<=0)return Infinity;if(r<=0)return B/pm;if(pm<=B*r)return Infinity;return -Math.log(1-r*B/pm)/Math.log(1+r)}
  function sip(m,rate,months){var i=Math.pow(1+rate/100,1/12)-1;if(i<=0)return m*months;return m*((Math.pow(1+i,months)-1)/i)}
  function lastAge(pot,mon,age){if(mon<=0)return Infinity;return age+pot/(mon*12)}
  var P=[
   {id:'cost',q:'You are 45 and your family spends '+R+'50,000 a month. If prices rise 6% a year, what will the same life cost each month when you are 60?',
    min:50000,max:160000,step:1000,start:75000,ans:50000*Math.pow(1.06,15),show:function(v){return R+fmt.format(Math.round(v/1000)*1000)},
    answer:'About ₹1.2 lakh a month',why:'At 6% a year, prices double in about 12 years. Fifteen years is a little more than double. The same groceries, fees and bills cost 2.4 times as much.',
    fact:'Prices in India rose about 6% a year on average from 2000 to 2025 (CPI for Industrial Workers, RBI). Plans made in today\'s rupees need this jump built in.',
    own:[['Monthly spending today',50000,'m'],['Prices rise a year (%)',6,'p'],['Years from now',15,'y']],ownCalc:function(v){var x=v[0]*Math.pow(1+v[1]/100,v[2]);return 'In '+v[2]+(v[2]===1?' year':' years')+', the same month costs about '+rs(x)+', or '+(x/Math.max(1,v[0])).toFixed(1)+' times today.'}},
   {id:'fd',q:'Your FD pays 7% a year. You pay 30% tax on the interest, and prices rise 6% a year. After one year, what is your '+R+'1 lakh really worth, in today\'s rupees?',
    min:95000,max:108000,step:100,start:104000,ans:100000*(1+0.07*0.7)/1.06,show:function(v){return R+fmt.format(Math.round(v))},
    judge:function(g,a){var off=Math.abs(g-a);return off<=300?['good','Spot on',true]:off<=800?['mid','Close',true]:['far','Off by '+R+fmt.format(Math.round(off/100)*100),false]},
    answer:'About ₹98,960: it shrinks by about ₹1,000',why:'7% less 30% tax leaves 4.9%. Prices rose 6%. The number in your account goes up, but it buys a little less than last year.',
    fact:'FD interest is added to your income and taxed at your slab rate (Income Tax Department). In the 30% slab, an FD has to pay more than about 8.6% a year just to keep up with 6% price rises.',
    own:[['FD rate a year (%)',7,'p'],['Your tax rate (%)',30,'p'],['Prices rise a year (%)',6,'p']],ownCalc:function(v){var r=(1+v[0]/100*(1-v[1]/100))/(1+v[2]/100)-1;return (r>=0?'Real growth: about ':'Real loss: about ')+Math.abs(r*100).toFixed(1)+'% a year. '+R+'1 lakh buys what '+rs(100000*(1+r))+' does today.'}},
   {id:'last',q:'You stop working at 60 with '+R+'1 crore and spend '+R+'50,000 a month. Your savings grow only as fast as prices, so your spending can rise with prices too. At what age does the money run out?',
    min:65,max:100,step:1,start:85,ans:lastAge(10000000,50000,60),show:function(v){return 'Age '+Math.floor(v)},
    judge:function(g,a){var off=Math.abs(g-a);return off<=1?['good','Spot on',true]:off<=3?['mid','Close',true]:['far','Off by '+Math.round(off)+' years',false]},
    answer:'At about 76',why:'₹50,000 a month is ₹6 lakh a year. ₹1 crore lasts about 16 to 17 years of that, because growth that only keeps up with prices adds nothing you can spend.',
    fact:'People in India who reach 60 live about 18.3 more years on average, and many live much longer (SRS Abridged Life Tables 2016-20, Registrar General of India). So savings often need to last into the late 80s.',
    own:[['Savings when you stop',10000000,'m'],['Monthly spending',50000,'m'],['Age you stop',60,'y']],ownCalc:function(v){if(v[1]<=0)return 'Type your monthly spending.';var a=lastAge(v[0],v[1],v[2]);return 'The money lasts about '+((a-v[2]).toFixed(1))+' years, until about age '+Math.floor(a)+'. To last until 90, monthly spending would need to be about '+rs(v[0]/Math.max(1,90-v[2])/12)+'.'}}
  ];
  if(!document.getElementById('pzBody'))return;var body=document.getElementById('pzBody'),nEl=document.getElementById('pzN'),dots=document.getElementById('pzDots'),k=0,res=[];
  dots.innerHTML=P.map(function(){return '<i></i>'}).join('');
  function paintDots(){[].forEach.call(dots.children,function(d,i){d.className=res[i]===true?'ok':res[i]===false?'miss':i===k?'on':''})}
  function ownHtml(p){return '<details class="own"><summary>Try your own numbers</summary><div class="fields">'+p.own.map(function(o,i){return '<div><label for="ow'+i+'">'+o[0]+'</label>'+(o[2]==='m'?'<div class="money"><span>₹</span><input class="nb" id="ow'+i+'" inputmode="numeric" value="'+fmt.format(o[1])+'"></div>':'<input class="nb" id="ow'+i+'" inputmode="decimal" value="'+o[1]+'">')+'</div>'}).join('')+'</div><div class="res" id="owRes"></div></details>'}
  function wireOwn(p){
    var ins=p.own.map(function(o,i){return document.getElementById('ow'+i)}),out=document.getElementById('owRes'),tm=null,sends=0;
    function go(){var v=ins.map(function(el,i){var x=p.own[i][2]==='m'?num(el):parseFloat(el.value)||0;if(!isFinite(x)||x<0)x=0;return p.own[i][2]==='p'?Math.min(x,100):p.own[i][2]==='y'?Math.max(1,Math.min(100,Math.round(x))):Math.min(x,99999999999)});out.textContent=p.ownCalc(v);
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
    var rv=document.getElementById('rv');rv.innerHTML=h;
    setTimeout(function(){rv.querySelectorAll('.fill').forEach(function(f){f.style.width=f.dataset.w+'%'})},30);
    wireOwn(p);
    document.getElementById('nx').addEventListener('click',function(){if(k<P.length-1)show(k+1);else done();top()});
  }
  function done(){
    var c=res.filter(function(x){return x}).length;nEl.textContent='Your result';paintDots();T('puzzle_done',{score:c});try{document.dispatchEvent(new CustomEvent('yoy:pz',{detail:c}))}catch(e){}
    var line=c===3?'Three out of three. You already think the way money actually grows.':c===2?'Two of three close. The one most people miss is how an FD can shrink after tax and rising prices.':'That\'s normal: these are exactly the ones most people get wrong, and now you know them.';
    body.innerHTML='<div class="fade"><div class="pzmarks" aria-hidden="true">'+res.map(function(x){return '<i class="'+(x?'ok':'')+'">'+(x?'✓':'·')+'</i>'}).join('')+'</div><div class="guessv">'+c+' of 3</div><p class="why">'+esc(line)+'</p><div class="actions"><a class="btn sm" href="../grow/index.html" data-track="pz_to_grow">Next: how money grows</a><button type="button" class="btn sm alt" id="again">Play again</button></div><div class="pzshare"></div></div>';
    if(window.yoyShare)yoyShare.mount(body.querySelector('.pzshare'),{from:'puzzles',path:'/puzzles/',title:'Try them on a friend',why:'Most people get at least one of these wrong. They make a good question to throw at a friend or the family group.',result:'Include my score',text:function(r){return 'Three money puzzles most people get wrong. Guess first, then see the answer.'+(r?' I got '+c+' of 3.':'')}});
    document.getElementById('again').addEventListener('click',function(){res=[];show(0);top()});
  }
  show(0);
})();

})();
