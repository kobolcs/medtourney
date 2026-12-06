/**
 * Unit tests for utils/timeControl.formatTimeControl
 *
 * Inputs are real strings from tournaments_data.json - organisers type the
 * time control free-form in many languages and notations.
 */

const { loadProductionModule } = require('../../helpers/production');
const { formatTimeControl, classifySingleClock, normalizeClockCategory } = loadProductionModule('utils/timeControl.js');

let passed = 0;
let failed = 0;

function check(input, expected) {
    const actual = formatTimeControl(input);
    if (actual === expected) {
        console.log(`✅ ${JSON.stringify(input)} -> ${actual}`);
        passed++;
    } else {
        console.log(`❌ ${JSON.stringify(input)}: expected "${expected}", got "${actual}"`);
        failed++;
    }
}

console.log('\n🧪 formatTimeControl\n' + '='.repeat(60));

// Quote notation (incl. apostrophe look-alikes)
check("10'05''", '10+5');
check('90\'+30"', '90+30');
check('60\'30"', '60+30');
check("90'  + 30''", '90+30');
check('R20\' + 5"', '20+5');
check('90´+ 30´´', '90+30');
check('10`+5``', '10+5');
check("90'+30", '90+30');
check("10'", '10+0');
check("30' + 30 sec/move", '30+30');

// Bare notation
check('10+5', '10+5');
check('90 + 30', '90+30');
check('3+2sec', '3+2');
check('2x15+5', '15+5');
check('15 plus 5', '15+5');
check("10+5'", '10+5');

// Verbose, multiple languages
check('Rapid: 10min +5sec increment per move starting from move 1', '10+5');
check('Standard: 90 minutes with 30 second increment from move 1', '90+30');
check('12 minut + 3 sekundy za tah', '12+3');
check('110 Minuten plus 30 Sekunden pro Zug', '110+30');
check('60 minutos + 30 segundos por movimiento', '60+30');
check('10 мин. + 5 сек. на ход', '10+5');
check('10хв + 5сек', '10+5');
check('90 perc+30 mp/lépés', '90+30');
check('3 λεπτά + 2 δευτερόλεπτα / κίνηση', '3+2');
check('60 dəq+30 san', '60+30');
check('20 Minuten', '20+0');
check('2 x 20 minut + 5 sekund na tah', '20+5');
check('2 hours + 30 seconds', '120+30');
check('10.min.+ 5.sek.', '10+5');
check('2x15. min. / hráče', '15+0');
check('12 + 5 s/tah', '12+5');

// Multi-period -> first period + "…"
check('90 minutes for 40 moves + 15 minutes to the end with 30 seconds increment from move one', '90+30…');
check('2x 1,5 h/40 + 30 min + 30 s / move', '90+30…');
check('2 Std für 40 Züge + 1 Stunde für Rest', '120+0…');
check('90 мин. за 40 потеза + 30 мин. и  30 сек. додатка за сваки потез', '90+30…');

// Compact notations - each checked against the tournament's chess-results.com
// page (Rapid/Blitz/Standard label) or its announcement PDF
check('3/2', '3+2');
check('15/5', '15+5');
check('2x15', '15+0');
check('10-10', '10+0');
check('cinco minutos finish', '5+0');
check('seis minutos finish', '6+0');
check('siete minutos finish', '7+0');
check('Ocho minutos finish', '8+0');
check('Rapid: 10+0', '10+0');
check('15+10 / 3+2', '15+10 / 3+2');
check('Rapid: 15 min + 10 sec; Blitz: 3 min + 2 sec', 'Rapid: 15 min + 10 sec; Blitz: 3 min + 2 sec');
check('Rapid 15+10 Blitz 3+2', 'Rapid 15+10 Blitz 3+2');
check('Rapid (15-15/all)', '15+0');
check('90-90 min/All + 30 sec/move', '90+30');
check("15'' eklemesiz tempo", '15+0');
check('Game/20 + 5 seconds per move', '20+5');
check('all/0,25', '15+0');
check('all / 130', '130+0');
check('30 all + 30 sec/move', '30+30');
check('90 + 30 +30sec/Zug', '90+30…');
check('90/30/30 sec pro Move', '90+30…');          // Carinthian Winteropen PDF
check("90/40+30''  30+30''", '90+30…');            // Marburger Schachtage PDF
check('1:30/40 + 0:30', '90+0…');                  // Vršovice PDF: no increment
check('1:40/40 + 0:40', '100+0…');
check('40/90+30, 30+30', '90+30…');
check('40/1,5+ 30 sec/move  all/0,5 + 30 sec/mov', '90+30…');
check('40/1,5  All/0,5', '90+0…');
check('90/1,5  -/0,5', '90+0…');
check('40/90  -/30', '90+0…');
check('90/40 + 15 + 30 sec/incr.', '90+30…');

// Not a time control -> "" (badge hidden)
check('TIME CONTROL', '');
check('Standard', '');
check('8:30 - 14:00', '');

// Unreadable -> unchanged
check('10', '10');
check('Fischer Kurz', 'Fischer Kurz');
check('', '');

for (const [input, expected] of [
    ['10-10', 'Blitz'], ['Rapid: 5+3', 'Blitz'], ['Rapid: 10+0', 'Blitz'],
    ['10+1', 'Rapid'], ['59+0', 'Rapid'], ['60+0', 'Classical'],
    ['cinco minutos finish', 'Blitz'], ['', null], ['10', null], ['Standard', null],
    ['15+10 / 3+2', null], ['40/90+30, 30+30', null],
    ['10 minutes', 'Blitz'], ['10 minutes + 5 seconds', 'Rapid'], ['0+5', 'Blitz'],
    ['!0 minutes', null], ['0+0', null],
]) {
    const actual = classifySingleClock(input);
    if (actual === expected) passed++;
    else {
        console.log(`❌ Category ${JSON.stringify(input)}: expected ${expected}, got ${actual}`);
        failed++;
    }
}

console.log('='.repeat(60));
for (const [source, expected] of [
    [{ name: 'Open', category: 'Open, Rapid', timeControl: '10-10' }, 'Open, Blitz'],
    [{ name: 'Open Rapid', category: 'Open, Rapid', timeControl: 'Rapid: 5+3' }, 'Open, Blitz'],
    [{ name: 'Open', category: 'Open, Classical', timeControl: 'cinco minutos finish' }, 'Open, Blitz'],
    [{ name: 'Senior Open', category: 'S50+, Open, Classical, Unknown', timeControl: '15+10' }, 'S50+, Open, Rapid'],
    [{ name: 'Open', category: 'Open, Classical' }, 'Open, Unknown'],
    [{ name: 'Open', category: 'Open, Classical', timeControl: '10' }, 'Open, Unknown'],
    [{ name: 'Open', category: 'Open, Classical', timeControl: 'Fischer Kurz' }, 'Open, Unknown'],
    [{ name: 'Open RapidPlay', category: 'Open, Classical' }, 'Open, Rapid'],
    [{ name: 'Çesk Jubani Rapid Open 2026 Youths - U8, U10, U14, U16',
        category: 'Blitz, Open, Youth, U8, U10, U14, U16', timeControl: '!0 minutes' },
    'Open, Youth, U8, U10, U14, U16, Rapid'],
    [{ name: 'Open Blitz', category: 'Open, Unknown', timeControl: '10' }, 'Open, Blitz'],
    [{ name: 'Open Classical', category: 'Open, Classical' }, 'Open, Classical'],
    [{ name: 'Women Open', category: 'Women, Open, Classical', timeControl: 'Rapid' }, 'Women, Open, Rapid'],
    [{ name: 'Festival', category: 'Open, Blitz', timeControl: 'Rapid: 15+10; Blitz: 3+2' }, 'Open, Blitz, Rapid'],
    [{ name: 'Open Blitz', category: 'Open, Classical', timeControl: '40/90+30, 30+30' }, 'Open, Classical'],
    [{ name: 'Open', category: 'Open, Rapid', timeControl: '90 min; 30 min' }, 'Open, Rapid'],
]) {
    const actual = normalizeClockCategory(source);
    if (actual === expected) passed++;
    else {
        console.log(`❌ Normalize ${JSON.stringify(source)}: expected ${expected}, got ${actual}`);
        failed++;
    }
}

console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed out of ${passed + failed} total`);
process.exit(failed > 0 ? 1 : 0);
