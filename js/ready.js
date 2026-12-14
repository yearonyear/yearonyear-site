/* Year on Year: what happens when life surprises you */
(function(){
var Y=window.Y;if(!Y)return;var num=Y.num,money=Y.money,rs=Y.rs,T=Y.T,esc=Y.esc,fmt=Y.fmt,R=Y.R,reduce=Y.reduce,onView=Y.onView,payBand=Y.payBand,ageBand=Y.ageBand,mk=Y.mk;
/* surprise simulator */
(function(){
  if(!document.getElementById('sPay'))return;var pay=document.getElementById('sPay'),ess=document.getElementById('sEss'),sav=document.getElementById('sSav'),cov=document.getElementById('sCov'),par=document.getElementById('sPar');
  var cel=document.getElementById('sCells'),pth=document.getElementById('sPath'),cush=document.getElementById('sCush'),tbl=document.getElementById('sTable');
  var stp=window.yoyStep?yoyStep.mount(document.getElementById('sStep'),{from:'ready',kind:'cushion',amt:5000}):null;
  function step(o){if(stp)yoyStep.set('ready',o)}
  var D=[
   {id:'hospital',tag:'Health',t:'Someone in your family needs five days in hospital',cost:300000,health:'self',note:'Health cover pays most of it, up to your cover amount. Some things, like consumables and room-rent limits, often aren\'t covered. We\'ve assumed 10% of the bill is yours to pay.'},
   {id:'parent',tag:'Family',t:'Your father needs heart surgery',cost:400000,health:'parent',note:'Many family policies don\'t include parents. If yours doesn\'t, the whole bill is yours.'},
   {id:'job',tag:'Work',t:'Your company lets you go. The next job takes four months.',job:4,note:'No pay for four months, but rent, EMIs and food don\'t stop.'},
   {id:'fraud',tag:'Scam',scam:true,cost:100000},
   {id:'wedding',tag:'Family',t:'A wedding in the family, and you\'re expected to help',cost:150000,note:'Family costs rarely come with a warning, and saying no has a cost of its own.'},
   {id:'vehicle',tag:'Out of nowhere',t:'An accident. Your share of the repair bill, after insurance:',cost:60000,note:'Insurance rarely pays the whole bill.'},
   {id:'stolen',tag:'Out of nowhere',t:'Your phone and laptop are stolen on the same day',cost:90000,note:'You need both for work by Monday.'},
   {id:'home',tag:'Home',t:'A major repair at home: wiring, plumbing and a leaking roof',cost:80000,note:'Old wiring and leaking roofs don\'t wait for payday.'}
  ];
  var SC=[
   {id:'digital_arrest',t:'A video call from someone in police uniform',say:'"This is the Cyber Crime branch. A parcel in your name with drugs and fake passports has been seized. You are under digital arrest. Stay on this call, tell no one, and move your savings to a safe account for checking. You will get it back in 24 hours."',
    opts:['Move the money to clear your name','Stay on the call and ask for their ID card','Hang up and call 1930'],safe:2,
    loss:function(b,have){return Math.min(5000000,Math.max(have*.9,Math.min(have,200000)))},
    lost:['You moved your savings. The "officer" stops answering.','They show an ID card and an arrest warrant on screen. Both are fake, and after three hours of pressure you pay.'],
    flags:['Police, CBI, ED and customs do not arrest anyone on a video call. The Indian Cyber Crime Coordination Centre says so plainly.','No agency moves your money to a "safe account" to check it.','"Stay on the call and tell no one" is how they stop you asking for help.']},
   {id:'kyc_link',t:'An SMS that looks like it is from your bank',say:'"Dear customer, your account will be BLOCKED today due to pending KYC. Update now: bit.ly/kyc-upd8"',
    opts:['Open the link and update your KYC','Reply to the SMS asking what is wrong','Call the number on the back of your bank card'],safe:2,
    loss:function(b,have){return Math.min(300000,Math.max(25000,have*.6))},
    lost:['The page looks exactly like your bank. You type your details and the OTP. Money leaves your account in minutes.','A "bank officer" calls back at once and talks you through it. You read out the OTP.'],
    flags:['Banks do not send KYC links by SMS or WhatsApp.','Never share an OTP. It is the key that lets money leave your account.','Check only in your bank\'s own app, at the branch, or on the number printed on your card.']},
   {id:'task_job',t:'A WhatsApp message offering a part-time job',say:'"Earn '+R+'3,000 a day liking YouTube videos from home!" They pay you '+R+'150, then '+R+'600. Then a "prepaid task" asks you to put in '+R+'10,000 to unlock '+R+'14,000.',
    opts:['Put in the '+R+'10,000. The payouts were real','Ask to withdraw what you have earned first','Leave the group and block the number'],safe:2,
    loss:function(b,have){return Math.min(100000,Math.max(have,10000))},
    lost:['The next task needs '+R+'25,000, then '+R+'65,000 to "release" everything. You never see any of it again.','Withdrawing needs a "tax" of '+R+'20,000 first. You pay, then they ask for more, until '+R+'1 lakh is gone.'],
    flags:['The small early payments are bait, paid from other people\'s money.','No real job asks you to pay before you are paid.','A fee or "tax" to withdraw means the money is already gone.']}
  ];
  var left=null,drawn=[],deck=[];
  function base(){return{pay:num(pay),ess:num(ess),sav:num(sav),cov:num(cov),par:par.checked}}
  function yourShare(c,b,costOverride){
    var cost=costOverride!=null?costOverride:(c.job?b.ess*c.job:c.cost);
    if(c.health==='self'){if(!b.cov)return cost;var paid=Math.min(b.cov,cost*.9);return cost-paid}
    if(c.health==='parent'){if(b.par&&b.cov)return cost-Math.min(b.cov,cost*.9);return cost}
    return cost}
  function mo(m){return m>=10?Math.round(m):m.toFixed(1)}
  function cushion(){var b=base(),m=b.ess?b.sav/b.ess:0,have=left===null?b.sav:left;
    cush.textContent=!b.ess?'Type your monthly essentials to see how long your savings would last.':left===null||have===b.sav?'Your savings would cover about '+mo(m)+' months of essentials.':have<=0?'Your savings are used up for this year. Before the surprises, they covered about '+mo(m)+' months.':'What is left would cover about '+mo(b.ess?have/b.ess:0)+' months of essentials, down from '+mo(m)+'.';var ml=b.ess?Math.max(0,have)/b.ess:0;cells(ml);path(b,Math.max(0,have))}
  /* six blocks, one per month of essentials; they fill and empty calmly */
  function cells(ml){if(!cel)return;var fresh=!cel.children.length;if(fresh){var h='';for(var i=0;i<6;i++)h+='<span><i></i></span>';cel.innerHTML=h+'<em></em>'}
    var col=ml>=3?'#2e7d52':ml>=1?'#c08a24':'#b4442f';function put(){[].forEach.call(cel.querySelectorAll('span i'),function(x,i){x.style.width=Math.max(0,Math.min(1,ml-i))*100+'%';x.style.background=col;x.style.transitionDelay=reduce?'0s':(i*90)+'ms'})}
    if(fresh&&!reduce)setTimeout(put,120);else put();
    cel.querySelector('em').textContent=ml>6?'+'+mo(ml-6)+' months more':''}
  /* the way to six months, in plain arithmetic: no growth assumed */
  function path(b,have){if(!pth)return;var need=b.ess*6-have,spare=b.pay-b.ess;
    if(!b.ess||!b.pay){pth.hidden=true;return}pth.hidden=false;
    if(need<=0){step({kind:'grow',amt:spare>0?Math.max(500,Math.round(spare/4/500)*500):1000});pth.innerHTML='<b>Six months covered.</b> That is a strong cushion, and it is what keeps a bad month from becoming a bad year.';return}
    if(spare<=0){step({kind:'cushion',amt:1000});pth.innerHTML='Your essentials take all of your pay right now. Even '+rs(1000)+' a month set aside starts the cushion.';return}
    var put=Math.max(500,Math.round(spare/2/500)*500),n=Math.ceil(need/put),t=new Date();t.setMonth(t.getMonth()+n);step({kind:'cushion',amt:put});
    pth.innerHTML='Setting aside <b>'+rs(put)+'</b> a month (about '+R+fmt.format(put/30<100?Math.max(5,Math.round(put/30/5)*5):Math.round(put/30/10)*10)+' a day), half of what is left after essentials, would fill all six blocks in about <b>'+(n===1?'1 month':n+' months')+'</b>, by '+esc(t.toLocaleString('en-IN',{month:'long',year:'numeric'}))+'.'}
  function shuffle(){deck=D.slice();for(var i=deck.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=deck[i];deck[i]=deck[j];deck[j]=t}}
  function start(){left=null;drawn=[];shuffle();cushion();
    tbl.innerHTML='<div class="deckbtn"><div class="stack"><i></i><i></i><i>?</i></div><p><b>Eight surprises in the deck.</b><br>Draw one and see how this year goes.</p><button type="button" class="btn sm" id="draw">Draw a surprise</button></div>';
    document.getElementById('draw').addEventListener('click',draw)}
  function coveredCount(b){return D.filter(function(c){return c.scam||yourShare(c,b)<=b.ess*6}).length}
  function draw(){
    if(!deck.length)shuffle();var c=deck.pop(),b=base();if(left===null)left=b.sav;drawn.push(c.id);
    T('sim_draw',{id:c.id,n:drawn.length,pay:b.pay,essentials:b.ess,savings:b.sav,cover:b.cov,parents:b.par?1:0,pay_band:payBand(b.pay)});
    var sc=c.scam?SC[Math.floor(Math.random()*SC.length)]:null,pickShare=null;
    var h='<div class="scard'+(sc?' scam':'')+'"><span class="tag">'+esc(c.tag)+(drawn.length>1?' &middot; surprise '+drawn.length+' this year':'')+'</span><h3>'+esc(sc?sc.t:c.t)+'</h3>';
    if(sc){h+='<p class="say">'+esc(sc.say)+'</p><p style="margin:0 0 8px;font-weight:600">What do you do?</p><div class="opts">'+sc.opts.map(function(o,j){return '<button type="button" data-j="'+j+'">'+esc(o)+'</button>'}).join('')+'</div><div id="sOut"></div><div id="sFlags"></div><div class="actions" id="sAct" hidden><button type="button" class="btn sm" id="again2">Draw another this year</button><button type="button" class="btn sm alt" id="reset">Start the year again</button></div></div>';
      tbl.innerHTML=h;var start1=left;
      tbl.querySelectorAll('.opts button').forEach(function(bt){bt.addEventListener('click',function(){
        if(tbl.querySelector('.opts button.pick'))return;bt.classList.add('pick');var j=+bt.dataset.j,safe=j===sc.safe;
        pickShare=safe?0:Math.round(sc.loss(base(),Math.max(0,start1))/1000)*1000;
        T('sim_scam',{variant:sc.id,choice:j,safe:safe?1:0});
        var after=out(pickShare,start1,safe);left=after;cushion();T('sim_result',{id:c.id,outcome:safe?'good':after>=0?'mid':'bad',n:drawn.length});
        var head=safe?'You kept your money. This is exactly the right move.':sc.lost[j===0?0:1];
        document.getElementById('sFlags').innerHTML='<div class="lesson"><b>'+esc(head)+'</b><ul class="flags">'+sc.flags.map(function(f){return '<li>'+esc(f)+'</li>'}).join('')+'</ul></div><p class="log">If it ever happens, call 1930 or report it at cybercrime.gov.in straight away. The sooner it is reported, the better the chance the money can be stopped. <a href="/safe/" data-track="ready_safe">Practise with five more messages</a>.</p>';
        document.getElementById('sAct').hidden=false;wireActs();
      })});
      return}
    if(!c.job)h+='<div class="cost"><label for="sc" style="margin:0">The bill</label><div class="money"><span>₹</span><input class="nb" id="sc" inputmode="numeric" value="'+fmt.format(c.cost)+'"></div><span class="log" style="margin:0">Change it to fit your city</span></div>';
    h+='<div id="sOut"></div><p class="log">'+esc(c.note)+'</p><div class="actions"><button type="button" class="btn sm" id="again2">Draw another this year</button><button type="button" class="btn sm alt" id="reset">Start the year again</button></div></div>';
    tbl.innerHTML=h;var start0=left,ci=document.getElementById('sc');
    function calc(){return out(yourShare(c,base(),ci?num(ci):null),start0)}
    var after=calc();left=after;cushion();T('sim_result',{id:c.id,outcome:after>=base().ess*3?'good':after>=0?'mid':'bad',n:drawn.length});
    if(ci)money(ci,function(){left=calc();cushion()});
    wireActs();
  }
  function wireActs(){
    var ag=document.getElementById('again2');
    if(drawn.length>=8){ag.remove();var e=document.createElement('p');e.className='log';e.textContent='That was all eight surprises in one year. Real years are rarely that bad, but two or three is common.';document.getElementById('sOut').after(e)}
    else ag.addEventListener('click',draw);
    document.getElementById('reset').addEventListener('click',start);
  }
  function out(share,start0,noLesson){
      var bb=base(),after=start0-share,surplus=Math.max(0,bb.pay-bb.ess);
      var short=Math.max(0,-after),months=bb.ess?Math.max(0,after)/bb.ess:0,st,cls,lesson;
      if(after===0&&share>0){st='Savings used up';cls='mid';lesson='This took everything you had saved. The next surprise this year would go on a card or a loan.'}
      else if(after>=bb.ess*3){st='Handled';cls='good';lesson='You\'d be fine. A safety fund is what makes a bad week stay a bad week.'}
      else if(after>=0){st='Handled, but tight';cls='mid';lesson='You\'d get through, with less than three months of essentials left. One more surprise this year would hurt.'}
      else{st='You\'d have to borrow';cls='bad';
        var r=.0375*1.18,n=Infinity,intr=null;if(surplus>short*r){var bal=short,paid=0;n=0;while(bal>0.5&&n<600){bal*=1+r;var p1=Math.min(surplus,bal);bal-=p1;paid+=p1;n++}intr=paid-short}
        lesson='You\'d be short by '+rs(short)+'. On a credit card at 45% a year plus GST, paying it back from your monthly surplus of '+rs(surplus)+(isFinite(n)?' takes about '+n+(n===1?' month':' months')+' and costs about '+rs(intr)+' in interest.':' wouldn\'t even cover the interest, so the debt would keep growing.')}
      var six=coveredCount(bb);
      document.getElementById('sOut').innerHTML='<div class="out3"><div><b>'+rs(share)+'</b><span>Your share of this</span></div><div><b>'+(after>=0?rs(after):R+'0')+'</b><span>Savings left</span></div><div><b class="status '+cls+'">'+st+'</b><span>'+(after<0?'Short by '+rs(short):after===0&&share>0?'Nothing left for essentials':!bb.ess?'Add your essentials to see months left':(months>=10?Math.round(months):months.toFixed(1))+' months of essentials left')+'</span></div></div>'+(noLesson?'':'<div class="lesson">'+esc(lesson)+(bb.ess>0?' With six months of essentials saved ('+rs(bb.ess*6)+'), you\'d handle '+six+' of these 8 surprises without borrowing.':'')+'</div>');
      return after}
  [pay,ess,sav,cov].forEach(function(el){money(el,function(){cushion()})});
  par.addEventListener('change',function(){});
  start();
})();

})();
