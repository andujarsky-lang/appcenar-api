const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const calculateOrderTotals = (items, itbisPercentage) => {
  const orderItems = items.map((item) => {
    const lineTotal = roundMoney(item.unitPrice * item.quantity);

    return {
      ...item,
      unitPrice: roundMoney(item.unitPrice),
      lineTotal,
    };
  });
  const subtotal = roundMoney(
    orderItems.reduce((total, item) => total + item.lineTotal, 0),
  );
  const itbisAmount = roundMoney(subtotal * (itbisPercentage / 100));

  return {
    items: orderItems,
    subtotal,
    itbisPercentage,
    itbisAmount,
    total: roundMoney(subtotal + itbisAmount),
  };
};

module.exports = {
  calculateOrderTotals,
  roundMoney,
};
