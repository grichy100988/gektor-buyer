export function validate(order) {
  const {items, totalCount, processedCount, totalKopecks} = order;
  const priced = items.filter(i => i.status === 'matched');
  if (items.length !== totalCount || priced.length !== processedCount ||
      priced.some(i => !Number.isSafeInteger(i.unitPriceKopecks) ||
        i.quantity * i.unitPriceKopecks !== i.lineTotalKopecks) ||
      items.some(i => i.status !== 'matched' && (i.status !== 'pending' ||
        i.lineTotalKopecks !== null || i.unitPriceKopecks !== null)) ||
      priced.reduce((s,i) => s + i.lineTotalKopecks, 0) !== totalKopecks)
    throw Error('Проверьте данные заявки');
}

export function snapshot(order, stage) {
  const items = order.items.map(i => {
    if (stage === 0) return {id:i.id, clientName:i.clientName, quantity:i.quantity, unit:i.unit, status:'received'};
    if (stage >= 2 && i.status === 'pending') return {...i, status:'excluded'};
    return i;
  });
  const matched = items.filter(i => i.status === 'matched');
  return {items, count:matched.length, total: matched.length ?
    matched.reduce((sum,i) => sum + i.lineTotalKopecks, 0) : null};
}
