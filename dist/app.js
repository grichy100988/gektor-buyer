import {validate, snapshot} from './model.js';
const $ = selector => document.querySelector(selector);
const icons = {
  down:'M6 9l6 6 6-6',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  building:'M3 21h18M5 21V4h10v17M15 10h5v11M8 8h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  check:'M5 12l5 5L20 7',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'
};
const icon = name => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const rub = k => (k/100).toLocaleString('ru-RU',{useGrouping:true}) + ' ₽';
const stageSelect = $('#stage');
const search = $('input');
const steps = ['Принята','Подбор товаров','Предложение готово','Согласована'];
let order, stage, view, filter;
function init() {
  const p = order.payer;
  $('#number').textContent = order.number;
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
  $('#company').innerHTML = icon('building') + '<span>'+escape(p.name)+'</span>'+icon('down');
  const dialog = $('dialog');
  $('dl').innerHTML = Object.entries({'Организация':p.name,'ИНН':p.inn,'КПП':p.kpp,'Адрес':p.address,'Эл. почта':p.email})
    .map(([k,v])=>`<dt>${k}</dt><dd>${escape(v)}</dd>`).join('');
  $('#company').onclick = () => dialog.showModal();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  stageSelect.onchange = showStage;
  search.oninput = renderRows;
  $('#reset').onclick = () => {search.value=''; selectFilter(0);};
  $('#goods').hidden = false;
  showStage();
}
function showStage() {
  stage = stageSelect.selectedIndex;
  view = snapshot(order,stage);
  const {items,count,total} = view;
  const title = ['Заявка получена','Подбираем товары','Предложение готово','Предложение согласовано'][stage];
  const note = [
    'Проверяем список. Далее подберём товары поставщиков. От вас пока ничего не требуется.',
    'Уточняем цену и срок отгрузки последней позиции. Дождитесь готового предложения.',
    'Проверьте счёт на 9 позиций и согласуйте его с менеджером. Тройник DN160/110 пока недоступен.',
    'Подбор завершён. Вы согласовали 9 позиций без тройника DN160/110. В демо платить не нужно.'
  ][stage];
  const amount = ['Цена появится после подбора', 'За 9 позиций. После подбора сумма может измениться.', 'Итог по предложению','Согласованная сумма'][stage];
  $('#summary').innerHTML = `
    <section class="progress"><div class="intro"><h2>${title}</h2>
    <p>${note}</p>
    <strong>Подобрано ${count} из ${items.length}</strong>
    ${stage===1?'<button id="pending">Ожидает подбора · 1</button>':''}</div>
    <ol>${steps.map((s,i)=>`<li class="${i<stage?'done':i===stage?'now':''}" ${i===stage?'aria-current="step"':''}><b>${i<stage?icon('check'):i+1}</b>${s}</li>`).join('')}</ol></section>
    <section class="bill"><div class="billhead">${stage?'Счёт №'+escape(order.invoice.number):'Счёт готовится'}
    <span class="badge">${!stage?'Не выставлен':order.paymentStatus==='unpaid'?'Не оплачен':'Статус уточняется'}</span></div>
    <div class="money">${total===null?'Сумма уточняется':rub(total)}</div>
    <div>${amount}</div>
    ${stage?`<a href="./invoice-demo.pdf" download="invoice-demo.pdf">${icon('download')} Скачать счёт <span>PDF</span></a>`:'<div class="disabled">PDF пока недоступен</div>'}
    <small>Учебный счёт · Не для оплаты</small></section>`;
  if ($('#pending')) $('#pending').onclick = () => {
    search.value=''; selectFilter(2); $('#goods').scrollIntoView(); $('nav button:last-child').focus({preventScroll:true});
  };
  search.value='';
  selectFilter(0);
}
function selectFilter(index) {
  filter=index;
  const labels = ['Все','Подобраны',stage===1?'В подборе':'Вне счёта'];
  const sizes=[view.items.length,view.count,view.items.length-view.count];
  $('nav').innerHTML=labels.slice(0,stage?3:1).map((s,i)=>
    `<button aria-pressed="${i===index}">${s} <span>${sizes[i]}</span></button>`).join('');
  document.querySelectorAll('nav button').forEach((b,i)=> b.onclick=()=>{
    selectFilter(i); document.querySelectorAll('nav button')[i].focus();
  });
  renderRows();
}
function row(i) {
  const priced=i.status==='matched';
  const unavailable={pending:'Ожидает подбора',excluded:'Не входит в счёт',received:'Заявка принята'};
  const eta=i.shippingEta?.split(' после ')[0].replace('-','–');
  return `<tr><td>${i.id}</td><td data-label="Ваша заявка">${escape(i.clientName)}</td>
    <td data-label="Предложение поставщика">${priced?escape(i.supplierName)+'<small>'+escape(i.supplierSku)+'</small>':
    '<span class="waiting">'+icon('clock')+unavailable[i.status]+'</span>'}</td>
    <td data-label="Кол-во">${i.quantity} ${escape(i.unit)}</td>
    <td data-label="Цена за ед.">${priced?rub(i.unitPriceKopecks):'—'}</td>
    <td data-label="Сумма">${priced?rub(i.lineTotalKopecks):'—'}</td>
    <td data-label="Отгрузка">${eta?escape(eta)+'<small>после оплаты</small>':'—'}</td></tr>`;
}
function renderRows() {
  const q=search.value.trim().toLowerCase();
  const rows=view.items.filter(i=>(!filter || (filter===1)===(i.status==='matched')) &&
    [i.clientName,i.supplierName,i.supplierSku].join(' ').toLowerCase().includes(q));
  $('tbody').innerHTML=rows.map(row).join('');
  $('#empty').hidden=!!rows.length;
  $('#foot').textContent=`Показано ${rows.length} из ${view.items.length}`+
    (stage?` · Всего по счёту за ${view.count} позиций — ${rub(view.total)}`:'');
}
try {
  const response=await fetch('./order.json');
  if (!response.ok) throw Error('Нет данных');
  order=await response.json();
  validate(order);
  init();
} catch(error) {
  console.error(error);
  stageSelect.disabled=true;
  $('#summary').innerHTML='<p>Не удалось загрузить или проверить заявку. <button>Повторить</button></p>';
  $('#summary button').onclick=()=>location.reload();
}
