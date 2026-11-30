const { priceCheckout } = require('../../services/pricing');

// Generador determinista: LCG para que la corrida sea reproducible.
function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const INPUTS = 200;

function generateInputs(count) {
  const rnd = makeRandom(20261130);
  return Array.from({ length: count }, (_, index) => {
    const quantity = 1 + Math.floor(rnd() * 5);
    const unitPrice = Math.round(rnd() * 10000) / 100;
    return {
      productId: index + 1,
      quantity,
      unitPrice,
      taxRate: 0,
    };
  });
}

describe('Propiedad del cobro sin cupón ni impuesto', () => {
  test('200 entradas generadas respetan umbral de envío y total', () => {
    const inputs = generateInputs(INPUTS);
    let violations = 0;

    for (const items of inputs.map((item) => [item])) {
      const result = priceCheckout(items, null);

      // Oráculo independiente, escrito desde la regla del README con centavos.
      const expectedSubtotalCents = items.reduce(
        (sum, item) => sum + Math.round(item.unitPrice * 100) * item.quantity,
        0,
      );
      const expectedShippingCents = expectedSubtotalCents >= 5000 ? 0 : 500;
      const expectedTotalCents = expectedSubtotalCents + expectedShippingCents;

      const ok = result.subtotalCents === expectedSubtotalCents
        && result.taxCents === 0
        && result.shippingCents === expectedShippingCents
        && result.totalCents === expectedTotalCents
        && result.lines.every((line) => line.lineTaxCents === 0);

      if (!ok) {
        violations += 1;
      }
    }

    console.log(
      `[fuzz] entradas=${INPUTS} primera=${JSON.stringify(inputs[0])} violaciones=${violations}`,
    );
    expect(violations).toBe(0);
  });
});
