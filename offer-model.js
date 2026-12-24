/* Static offer format v1. No server, no customer data. */
(function(g){
'use strict';
const allowed=new Set(['myotrada.ru','www.myotrada.ru','nk-otrada.ru','www.nk-otrada.ru']);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const fail=s=>{throw Error(s)};
const label=(s,n,title)=>{if(typeof s!=='string')fail(title);s=s.trim();if(!s||s.length>n||!/^[\p{L}\p{N} №./–—_-]+$/u.test(s))fail(title);return s};
const positive=(x,min,max,title)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail(title);return x};
function plan(p,a,b){
 if(p==='example-131'){if(a!=='131'||b!=='9')fail('Пример планировки только для квартиры 131 корпуса 9');return p}
 if(typeof p!=='string'||p.length>350)fail('Ссылка на планировку обязательна (HTTPS, разрешённый домен)');
 let u;try{u=new URL(p)}catch{fail('Некорректная ссылка на планировку')}
 if(u.protocol!=='https:'||!allowed.has(u.hostname)||u.username||u.password||u.port||u.search||u.hash||u.pathname==='/'||u.pathname.length>300)fail('Только HTTPS myotrada.ru или nk-otrada.ru, без параметров, логина или фрагмента');
 return u.href
}
function validate(data) {
 if(!data||typeof data!=='object'||Array.isArray(data)||data.v!==1||Object.keys(data).some(k=>!['v','flats'].includes(k))||!Array.isArray(data.flats)||data.flats.length<1||data.flats.length>3)fail('Нужно от одной до трёх квартир');
 const keys=new Set();
 const flats=data.flats.map(r=>{
 if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['apt','building','area','floor','price','plan','comment','planImage'].includes(k)))fail('Неизвестные поля');
 const apt=label(r.apt,20,'Укажите номер квартиры (до 20 символов)');
 const building=label(r.building,20,'Укажите корпус/очередь (до 20 символов)');
 const key=building+'|'+apt;if(keys.has(key))fail('Квартиры не должны повторяться');keys.add(key);
 const area=positive(r.area,5,1000,'Площадь: 5–1000 м²');if(Math.round(area*100)/100!==area)fail('Площадь: не более двух знаков после запятой');
 const floor=positive(r.floor,1,150,'Этаж: 1–150');if(!Number.isInteger(floor))fail('Этаж должен быть целым');
 const price=positive(r.price,1,10000000000,'Цена в рублях: больше нуля');if(!Number.isSafeInteger(price))fail('Цена должна быть целым числом рублей');
 const comment=own(r,'comment')?r.comment:'';
 if(typeof comment!=='string'||comment.length>120||/[\x00-\x1F\x7F<>]/.test(comment)||/@|https?:|(?:\+?\d[\s().-]*){10,}/i.test(comment))fail('Комментарий до 120 символов, без контактов, ссылок и HTML');
 const record={apt,building,area,floor,price,plan:plan(r.plan,apt,building),comment:comment.trim()};
 if(own(r,'planImage')&&r.planImage!==''){const image=plan(r.planImage,apt,building);if(image==='example-131'||!/\.(?:png|jpe?g|webp)$/i.test(new URL(image).pathname))fail('Для изображения нужна прямая HTTPS-ссылка на PNG, JPG или WebP с разрешённого домена');record.planImage=image}
 return record
 });
 return {v:1,flats}
}
function encode(d){const bytes=new TextEncoder().encode(JSON.stringify(validate(d)));const s=Array.from(bytes,b=>String.fromCharCode(b)).join('');const tag=btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');if(tag.length>3500)fail('Слишком длинная ссылка');return '#v1='+tag}
function decode(hash){if(typeof hash!=='string'||!/^#v1=[A-Za-z0-9_-]{1,3500}$/.test(hash))fail('Ссылка неполная или не поддерживается');try{const s=hash.slice(4).replace(/-/g,'+').replace(/_/g,'/');const bytes=Uint8Array.from(atob(s),x=>x.charCodeAt(0));return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)))}catch(e){fail('Не удалось прочитать предложение: '+e.message)}}
function fingerprint(s){let x=2166136261;for(const c of s){x^=c.charCodeAt(0);x=Math.imul(x,16777619)}return (x>>>0).toString(16)}
g.OtradaOffer={validate,encode,decode,fingerprint};
})(globalThis);
