// Nightly price for the whole apartment, by number of guests. Sample values: set your own.
const GUEST_RATES = { 1: 40, 2: 50, 3: 60, 4: 70, 5: 80, 6: 90 };
const MAX_GUESTS = 6;

function nightlyRate(guests) {
  const rate = GUEST_RATES[Number(guests)];
  if (!rate) return null;
  return rate;
}

const rateList = () => Object.entries(GUEST_RATES).map(([guests, price]) => ({ guests: Number(guests), price }));

module.exports = { GUEST_RATES, MAX_GUESTS, nightlyRate, rateList };
