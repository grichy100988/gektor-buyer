import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {snapshot,validate} from './dist/model.js';
const order=JSON.parse(readFileSync('dist/order.json','utf8'));

test('Суммы и исходные позиции',()=>{
  validate(order);
  const view=snapshot(order,1);
  assert.equal(view.items.length,10);
  assert.equal(view.count,9);
  assert.equal(view.total,13178600);
  assert.equal(view.items[9].status,'pending');
  assert.equal(view.items[9].lineTotalKopecks,null);
});
test('Этапы не меняют исходную заявку',()=>{
  assert.equal(snapshot(order,0).total,null);
  for(const stage of [2,3]){
    const view=snapshot(order,stage);
    assert.equal(view.items[9].status,'excluded');
    assert.equal(view.total,order.totalKopecks);
  }
  assert.equal(order.items[9].status,'pending');
});
test('Ошибка суммы и подмена неизвестной цены нулём',()=>{
  const copy=structuredClone(order);
  copy.items[9].unitPriceKopecks=0;
  assert.throws(()=>validate(copy));
  assert.throws(()=>validate({...order,totalKopecks:0}));
});
test('Файл учебного счёта',()=>{
  assert.equal(readFileSync('dist/'+order.invoice.filename).subarray(0,5).toString(),'%PDF-');
});
