/* small helpers shared by every screen */
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function rp(n){n=Math.round(Number(n)||0);return (n<0?'−':'')+'Rp '+Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',')}
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
function today(){var d=new Date(),j=new Date(d.getTime()+(d.getTimezoneOffset()+420)*60000);return j.getFullYear()+'-'+p2(j.getMonth()+1)+'-'+p2(j.getDate())}
function p2(n){return (n<10?'0':'')+n}
function dShort(s){if(!s)return '';var m=+s.slice(5,7);return (+s.slice(8,10))+' '+MON[m-1]}
function dLong(s){if(!s)return '';return dShort(s)+' '+s.slice(0,4)}
function ymLabel(ym){return MONTH[+ym.slice(5,7)-1]+' '+ym.slice(0,4)}
function ymAdd(ym,k){var y=+ym.slice(0,4),m=+ym.slice(5,7)-1+k;y+=Math.floor(m/12);m=((m%12)+12)%12;return y+'-'+p2(m+1)}
function lastDay(ym){return ym+'-'+p2(new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate())}
function sum(a,f){return a.reduce(function(s,x){return s+(f?f(x):x)},0)}
function toast(t,ms){var o=$('.toast');if(o)o.remove();o=document.createElement('div');o.className='toast';o.setAttribute('role','status');o.textContent=t;document.body.appendChild(o);setTimeout(function(){o.remove()},ms||3200)}
function icon(n){var p={
 inbox:'<path d="M4 13h4l1.5 2.5h5L16 13h4M5.5 5h13L21 13v5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-5z"/>',
 ledger:'<path d="M5 4.5h14v15H5zM9 9h6M9 12.5h6M9 16h4"/>',
 owed:'<path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3"/>',
 close:'<path d="M4.5 5.5h15v14h-15zM8 3.5v4M16 3.5v4M8.5 13l2.5 2.5 4.5-5"/>',
 tax:'<path d="M6 3.5h9l3 3v14H6zM9 11h6M9 14.5h6M9 18h3"/>',
 gear:'<path d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 0 1-1.7 1L15 20.5h-4l-.4-2.1a7 7 0 0 1-1.7-1l-1.9.7-2-3.4 1.6-1.2a7 7 0 0 1 0-3l-1.6-1.2 2-3.4 1.9.7a7 7 0 0 1 1.7-1L11 3.5h4l.4 2.1a7 7 0 0 1 1.7 1l1.9-.7 2 3.4-1.6 1.2a7 7 0 0 1 0 3z"/>',
 left:'<path d="M14.5 6l-6 6 6 6"/>',right:'<path d="M9.5 6l6 6-6 6"/>'}[n]||'';
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
