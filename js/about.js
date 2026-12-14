/* Year on Year: the financial literacy chart */
(function(){
var Y=window.Y;if(!Y)return;var num=Y.num,money=Y.money,rs=Y.rs,T=Y.T,esc=Y.esc,fmt=Y.fmt,R=Y.R,reduce=Y.reduce,onView=Y.onView,payBand=Y.payBand,ageBand=Y.ageBand,mk=Y.mk;
/* chart */
function barPath(x,y,w,h){var r=Math.min(4,w/2,h/2);if(w<=0)return '';return 'M'+x+','+y+'h'+(w-r)+'a'+r+','+r+' 0 0 1 '+r+','+r+'v'+(h-2*r)+'a'+r+','+r+' 0 0 1 '+(-r)+','+r+'h'+(-(w-r))+'z'}
(function(){
  var box=document.getElementById('chartWhy');if(!box)return;var svg=box.querySelector('svg'),tip=box.querySelector('.tip');
  var cats=['Risk and return','Inflation','Diversification','Simple interest','Time value of money','Compound interest'],vals=[84,81,61,58,46,6];
  var W=520,L=150,Rm=40,bh=20,gap=12,H=vals.length*(bh+gap)+26,pw=W-L-Rm,x=function(v){return L+v/100*pw};
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  [0,25,50,75,100].forEach(function(t){mk('line',{x1:x(t),x2:x(t),y1:0,y2:H-20,stroke:'#ece6d4','stroke-width':1},svg);var tx=mk('text',{x:x(t),y:H-4,'text-anchor':'middle','font-size':11,fill:'#56645d'},svg);tx.textContent=t+'%'});
  var bars=[];
  cats.forEach(function(c,i){var y=i*(bh+gap)+4,v=vals[i],col=i===5?'#b4442f':'#2e7d52';
    var lab=mk('text',{x:L-10,y:y+bh/2+4,'text-anchor':'end','font-size':13,fill:'#1d2a24','font-weight':i===5?700:400},svg);lab.textContent=c;
    var p=mk('path',{d:barPath(L,y,x(v)-L,bh),fill:col},svg);p.style.transformBox='fill-box';p.style.transformOrigin='left center';
    if(!reduce){p.style.transform='scaleX(0)';p.style.transition='transform .9s cubic-bezier(.2,.7,.2,1) '+(i*110)+'ms'}
    var t=mk('text',{x:x(v)+6,y:y+bh/2+4,'font-size':12,'font-weight':600,fill:'#1d2a24'},svg);t.textContent=v+'%';bars.push(p)});
  onView(box,function(){bars.forEach(function(b){b.style.transform='scaleX(1)'})});
})();
})();
