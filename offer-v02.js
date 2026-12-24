(function(g){
 'use strict';
 function planSource(r){let u;try{u=new URL(r.plan)}catch{return null}
 if(!['myotrada.ru','www.myotrada.ru','nk-otrada.ru','www.nk-otrada.ru'].includes(u.hostname)||u.protocol!=='https:')return null;
 const match=u.pathname.match(/^\/sale\/(\d+)\/?$/);
 if(r.apt==='319'&&r.building==='9'&&r.floor===9&&r.area===32.2&&match?.[1]==='26635'&&u.hostname.replace(/^www\./,'')==='myotrada.ru')return {src:'assets/plan-319.svg',pdf:'https://myotrada.ru/sale/26635/pdf?save=1',crop:false};
 if(r.planImage)return {src:r.planImage,pdf:r.plan,crop:false};
 if(/\.(?:png|jpe?g|webp)$/i.test(u.pathname))return {src:u.href,pdf:r.plan,crop:false};
 return {src:null,pdf:match&&u.hostname.replace(/^www\./,'')==='myotrada.ru'?u.origin+'/sale/'+match[1]+'/pdf?save=1':null,crop:false};
 }
 function renderPlan(plan,r,el){const source=planSource(r);plan.classList.add('v02-plan');
 const fallback=el('a','btn btn-primary','Открыть карточку застройщика');fallback.href=r.plan;fallback.target='_blank';fallback.rel='noopener noreferrer';
 const note=el('p','plan-note',source?.src?'Планировка из материалов застройщика. Нажмите для увеличения.':'Прямое изображение не указано. Менеджер может добавить его в генератор.');
 if(source?.src){const image=el('img');image.alt='Планировка квартиры №'+r.apt;image.referrerPolicy='no-referrer';const link=el('a');link.href=source.src;link.target='_blank';link.rel='noopener noreferrer';if(source.crop){const crop=el('div','plan-crop');crop.append(image);link.append(crop)}else link.append(image);
 image.addEventListener('error',()=>{link.hidden=true;note.textContent='Не удалось загрузить изображение. Откройте оригинал застройщика.'});image.src=source.src;plan.append(link,note);
 }else plan.append(note);
 if(source?.pdf&&source.pdf!==r.plan){const pdf=el('a','v02-link','Планировка / PDF застройщика');pdf.href=source.pdf;pdf.target='_blank';pdf.rel='noopener noreferrer';plan.append(pdf)}
 plan.append(fallback);
 }
 function calcQuery(price,d,rte,years){const p=new URLSearchParams({currency:'RUB',calcType:'1',creditSum:String(price),startSum:String(Math.round(price*d/100)),startSumType:'1',period:String(years),periodType:'Y',percent:String(rte),paymentType:'1'});const raw=p.toString();return {defaults:Object.fromEntries(p),url:'https://calcus.ru/kalkulyator-ipoteki?input='+encodeURIComponent(btoa(raw))};}
 function amortization(price,down,rate,years,extra=0){
 const principal=price*(1-down/100),m=rate/1200,n=years*12;
 if(!Number.isFinite(principal)||principal<=0||!Number.isInteger(n)||n<1||n>600||!Number.isFinite(m)||m<0||!Number.isFinite(extra)||extra<0)throw Error('Некорректные параметры');
 const standard=m===0?principal/n:principal*m/(1-Math.pow(1+m,-n));let balance=principal,interest=0,total=0;const rows=[];
 for(let month=1;month<=n&&balance>.005;month++){const i=balance*m,paid=Math.min(balance+i,standard+extra),red=paid-i;balance=Math.max(0,balance-red);interest+=i;total+=paid;rows.push({month,paid,principal:red,interest:i,balance});}
 return {principal,standard,total,interest,months:rows.length,rows};
 }
 function addAdvanced(info,r,index,el,inputs){const adv=el('details','v02-advanced');adv.append(el('summary','','Подробный расчёт: график, Calcus'));const note=el('small','','Calcus — внешний сервис. Передаётся только цена квартиры и параметры расчёта; не вводите данные покупателя. Не является предложением банка.');const btn=el('button','btn','Загрузить калькулятор');btn.type='button';const link=el('a','v02-link','Открыть подробный расчёт на Calcus.ru');link.target='_blank';link.rel='noopener noreferrer';const outlet=el('div');let iframe=null;
 const local=el('div','local-amort');local.append(el('h3','','Расчёт на этой странице'));const label=el('label','','Дополнительный ежемесячный досрочный платёж, ₽');const extra=el('input');extra.type='number';extra.min='0';extra.max='1000000000';extra.step='1';extra.value='0';extra.setAttribute('aria-label','Дополнительный ежемесячный досрочный платёж');label.append(extra);const totals=el('p','amort-totals');const tableDetails=el('details');tableDetails.append(el('summary','','График по месяцам'));const scroll=el('div','amort-scroll');const table=el('table');const thead=el('thead'),tr=el('tr');for(const v of ['Месяц','Платёж','Основной долг','Проценты','Остаток'])tr.append(el('th','',v));thead.append(tr);const tbody=el('tbody');table.append(thead,tbody);scroll.append(table);tableDetails.append(scroll);local.append(label,totals,tableDetails,el('small','','Аннуитет, досрочные платежи уменьшают срок. Без комиссий, страховки и округления банка. Дополнительный платёж на внешнем сервисе задайте отдельно.'));
 const rub=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0});
 function updateLocal(){if(inputs.some(x=>x.value===''||!x.checkValidity())||extra.value===''||!extra.checkValidity()){totals.textContent='Уточните параметры.';tbody.replaceChildren();return;}const x=amortization(r.price,...inputs.map(x=>Number(x.value)),Number(extra.value));totals.textContent='Кредит '+rub.format(x.principal)+' ₽; обычный платёж '+rub.format(x.standard)+' ₽; переплата '+rub.format(x.interest)+' ₽; всего банку '+rub.format(x.total)+' ₽; '+x.months+' мес.';const fragment=document.createDocumentFragment();for(const row of x.rows){const t=el('tr');for(const v of [row.month,row.paid,row.principal,row.interest,row.balance])t.append(el('td','',rub.format(v)));fragment.append(t)}tbody.replaceChildren(fragment)}
 inputs.forEach(x=>x.addEventListener('input',updateLocal));extra.addEventListener('input',updateLocal);updateLocal();
 function params(){const values=inputs.map(x=>Number(x.value));if(inputs.some(x=>x.value===''||!x.checkValidity()))return null;return calcQuery(r.price,...values)}
 function refresh(){const cfg=params();link.href=cfg?cfg.url:'https://calcus.ru/kalkulyator-ipoteki';btn.disabled=!cfg; if(iframe){iframe.remove();iframe=null;btn.textContent='Обновить калькулятор';}}
 inputs.forEach(x=>x.addEventListener('input',refresh));refresh();
 btn.addEventListener('click',()=>{const cfg=params();if(!cfg)return; if(iframe)iframe.remove();iframe=el('iframe');iframe.title='Подробный ипотечный калькулятор Calcus для варианта '+(index+1);iframe.setAttribute('sandbox','allow-scripts allow-forms');iframe.referrerPolicy='no-referrer';const init=JSON.stringify({defaults:cfg.defaults}).replace(/</g,'\\u003c');
 iframe.srcdoc='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><style>body{margin:8px;font:14px system-ui}a{color:#234735}</style><script src="https://calcus.ru/dist/widget.js"><\/script></head><body><div id="calcus-container"></div><p style="text-align:center">Ипотечный калькулятор от <a href="https://calcus.ru/kalkulyator-ipoteki">calcus.ru</a></p><p id="fallback">Если виджет не открылся, используйте ссылку под ним.</p><script>try{CalcusWidget.show("Mortgage",'+init+');document.getElementById("fallback").hidden=true}catch(e){document.getElementById("fallback").textContent="Виджет не загрузился. Воспользуйтесь ссылкой вне блока."}<\/script></body></html>';
 outlet.append(iframe);btn.textContent='Перезагрузить калькулятор';});
 adv.append(local,note,btn,outlet,link);info.append(adv);}
 g.OtradaV02={planSource,calcQuery,renderPlan,addAdvanced,amortization};
})(globalThis);