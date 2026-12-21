// Visual completion is separate from the earned allowance in pricing.mjs.
export function salonBars(value) {
  const cycles = Math.floor(value / 230000);
  const rest = value % 230000;
  const bars = [];
  if (cycles) bars.push({kind:'big', count:cycles, percent:100});
  const showSmall = cycles ? rest >= 80000 && rest <= 100000 : rest > 0 && rest < 160000;
  if (showSmall) {
    bars.push({kind:'small',count:0,percent:Math.min(100, Math.round(rest/100)/10)});
  }
  if (rest>100000) bars.push({kind:'big',count:0,percent:Math.round((rest-100000)/130)/10});
  return bars;
}
