import {calcular} from '../extension/conta.js';
let falhas = 0;
function conta(entrada, esperado, pt = true) {
    const obtido = calcular(entrada, pt)?.texto ?? null;
    if (obtido !== esperado) falhas++;
    print(obtido === esperado ? `ok    ${entrada} -> ${esperado}` : `FALHA ${entrada}: obtido ${obtido}, esperado ${esperado}`);
}
conta('2+2*3', '8');
conta('(2+2)*3', '12');
conta('2x3', '6');
conta('2 × 3 ÷ 4', '1,5');
conta('2,5*4', '10');
conta('2.5*4', '10');
conta('1.250,50 + 100', '1.350,5');
conta('1.000*2', '2.000');
conta('0.125*8', '1');
conta('0,1+0,2', '0,3');
conta('-5+2', '-3');
conta('2^3^2', '512');
conta('-2^2', '-4');
conta('2^-1', '0,5');
conta('15% de 200', '30');
conta('200+10%', '220');
conta('200-10%', '180');
conta('200*10%', '20');
conta('raiz(16)+1', '5');
conta('sqrt(16)', '4');
conta('=2+2', '4');
conta('10 km em m', '10.000 m');
conta('10km em milhas', '6,21371192237 milhas');
conta('10 KM para MI', '6,21371192237 mi');
conta('30 °C em °F', '86 °F');
conta('86 f em c', '30 °C');
conta('0 c em k', '273,15 K');
conta('5 pés em metros', '1,524 metros');
conta('10 in in cm', '25,4 cm');
conta('1,5 kg em g', '1.500 g');
conta('2 h em min', '120 min');
conta('100 km/h em m/s', '27,7777777778 m/s');
conta('1 gb em mb', '1.000 MB');
conta('2 m2 em cm2', '20.000 cm²');
conta('2+3 km em m', '5.000 m');
// Em inglês, a vírgula separa os milhares.
const ingles = (entrada, esperado) => conta(entrada, esperado, false);
ingles('1,234.5 + 1', '1,235.5');
ingles('1,000*2', '2,000');
ingles('1.234*1000', '1,234');
ingles('2.5*4', '10');
ingles('3/2', '1.5');
ingles('15% of 200', '30');
ingles('5 miles to km', '8.04672 km');
ingles('2 pounds in grams', '907.18474 grams');
ingles('3 hours to minutes', '180 minutes');
conta('10 km em kg', null);
for (const nada of ['', '2024', '-5', '10%', '(2)', 'chrome', '3d', 'x', 'e', '2+', '2+a', '1/0', '(2+3', '2 3+1', '27/12/2026',
    '1,2,3+1', '10 km em', '10 km', 'constructor(2)', '2 constructor em m', '('.repeat(5000) + '1+1', '9^9^9^9'])
    conta(nada, null);
print(`falhas: ${falhas}`);
imports.system.exit(falhas ? 1 : 0);
