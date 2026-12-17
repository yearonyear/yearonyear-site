/* Year on Year: lifetime earnings box */
(function(){
var Y=window.Y;if(!Y)return;var num=Y.num,money=Y.money,rs=Y.rs,T=Y.T,esc=Y.esc,fmt=Y.fmt,R=Y.R,reduce=Y.reduce,onView=Y.onView,payBand=Y.payBand,ageBand=Y.ageBand,mk=Y.mk;
/* hero: lifetime earnings */
(function(){
  if(!document.getElementById('hAge'))return;var a=document.getElementById('hAge'),p=document.getElementById('hPay'),g=document.getElementById('hRaise'),o=document.getElementById('hOut'),l=document.getElementById('hLine'),say=document.getElementById('hSay'),tm=null,sends=0;
  var cur=null,raf=0;function glideTo(v){if(reduce||cur===null){cur=v;o.textContent=rs(v);return}var f=cur,t0=null;cur=v;cancelAnimationFrame(raf);(function st(t){raf=requestAnimationFrame(function(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/650),e=1-Math.pow(1-p,3);o.textContent=rs(f+(v-f)*e);if(p<1)st()})})()}
  function calc(){var age=num(a),pay=num(p),r=Math.min(30,Math.max(0,parseFloat(g.value)||0))/100;
    if(!age||!pay){if(bx)bx.innerHTML='';cur=null;o.textContent=R+'0';l.textContent='Type your age and pay.';say.innerHTML='';return}
    if(age<15||age>=60){if(bx)bx.innerHTML='';cur=null;o.textContent=R+'0';l.textContent=age>=60?'This adds up the years left until 60, so it is for people under 60.':'Please type an age of 15 or more.';say.innerHTML='';return}
    var yrs=60-age,tot=0,real=0;for(var t=0;t<yrs;t++){tot+=pay*12*Math.pow(1+r,t);real+=pay*12*Math.pow((1+r)/1.06,t)}
    glideTo(tot);bars(pay,r,yrs,age);
    l.textContent='That is every rupee your job will pay you in the next '+(yrs===1?'year':yrs+' years')+', until 60. It is the biggest sum of money you will ever handle, and almost nobody adds it up.';
    say.innerHTML='<li>In today\'s prices it is worth about <b>'+rs(real)+'</b>, because prices rise too.</li>'+
      '<li>Save just 10% of every pay and you put aside <b>'+rs(real*.1)+'</b> over your working life, also in today\'s prices.</li>'+
      '<li>A '+R+'200 a day habit, like snacks or cabs, adds up to <b>'+rs(200*365*yrs)+'</b> at today\'s prices.</li>';
  }
  var bx=document.getElementById('hBars');
  function bars(pay,r,yrs,age){if(!bx)return;var mx=pay*12*Math.pow(1+r,yrs-1),h='';
    bx.setAttribute('aria-label','Bar chart of your pay each year from age '+age+' to '+(age+yrs-1)+', rising from '+rs(pay*12)+' to '+rs(mx)+' a year. The top tenth of each bar is the 10% you could keep.');
    for(var t=0;t<yrs;t++){var v=pay*12*Math.pow(1+r,t),hh=Math.max(2,v/mx*100);h+='<i title="Age '+(age+t)+': '+rs(v)+'" style="height:'+hh.toFixed(1)+'%;transition-delay:'+(reduce?0:t*18)+'ms"><b style="height:10%"></b></i>'}
    var fresh=bx.children.length!==yrs;if(fresh){bx.innerHTML=h;if(!reduce){[].forEach.call(bx.children,function(c){c._h=c.style.height;c.style.height='0'});requestAnimationFrame(function(){requestAnimationFrame(function(){[].forEach.call(bx.children,function(c){c.style.height=c._h})})})}}
    else{var tmp=document.createElement('div');tmp.innerHTML=h;[].forEach.call(tmp.children,function(c,i){bx.children[i].style.height=c.style.height;bx.children[i].title=c.title})}}
  function user(){calc();clearTimeout(tm);tm=setTimeout(function(){if(sends<3&&num(a)&&num(p)){sends++;T('hero_calc',{age:num(a),pay:num(p),raise_pct:parseFloat(g.value)||0,pay_band:payBand(num(p))})}},2500)}
  a.addEventListener('input',function(){a.value=a.value.replace(/[^0-9]/g,'').slice(0,2);user()});money(p,user);
  g.addEventListener('input',function(){g.value=g.value.replace(/[^0-9.]/g,'').slice(0,4);if(parseFloat(g.value)>30)g.value='30';user()});calc();
})();

})();
