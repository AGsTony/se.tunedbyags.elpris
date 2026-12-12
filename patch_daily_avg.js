const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const devPath = path.join('drivers', 'elmatare', 'device.js');
let devJs = fs.readFileSync(devPath, 'utf8');

if (!devJs.includes('dailyAvgSpot')) {
  const aggAnchor = 'const syncedDays = {};';
  if (!devJs.includes(aggAnchor)) {
    throw new Error('Hittade inte syncedDays i syncFromTibberApi()');
  }
  devJs = devJs.replace(
    aggAnchor,
    'const syncedDays = {};\n      const syncedDaySpots = {};'
  );

  const spotLine = 'const spotEstIncVat = Math.max(0, unitIncVatOre - (updatedCfg.retailVarExVatOre * updatedCfg.vatMult));';
  if (!devJs.includes(spotLine)) {
    throw new Error('Hittade inte spotEstIncVat i syncFromTibberApi()');
  }
  devJs = devJs.replace(
    spotLine,
    [
      spotLine,
      '        if (!syncedDaySpots[dayKey]) syncedDaySpots[dayKey] = { sum: 0, count: 0 };',
      '        syncedDaySpots[dayKey].sum += spotEstIncVat;',
      '        syncedDaySpots[dayKey].count += 1;'
    ].join('\n')
  );

  const monthWriteRe = /for \(const \[mKey, sMonth\] of Object\.entries\(syncedMonths\)\) \{[\s\S]*?\r?\n\s*\}\r?\n\s*for \(const \[yKey, sYear\] of Object\.entries\(syncedYears\)\) \{[\s\S]*?\r?\n\s*\}/;
  if (!monthWriteRe.test(devJs)) {
    throw new Error('Hittade inte syncedMonths/syncedYears-skrivningen');
  }

  const safeMonthYearWrite = [
    'if (!this.history.dailyAvgSpot) this.history.dailyAvgSpot = {};',
    '      for (const [dKey, sp] of Object.entries(syncedDaySpots)) {',
    '        if (sp.count > 0 && dKey < todayKey) {',
    '          this.history.dailyAvgSpot[dKey] = sp.sum / sp.count;',
    '        }',
    '      }',
    '      const forceOverwrite = tokenChanged || (Boolean(daysBackOverride) && daysToFetch > 100);',
    '      for (const [mKey, sMonth] of Object.entries(syncedMonths)) {',
    '        const localMonth = this.history.months[mKey];',
    '        if (forceOverwrite || !localMonth || Math.abs(sMonth.kwh - localMonth.kwh) > 0.5) {',
    '          this.history.months[mKey] = {',
    '            kwh: sMonth.kwh,',
    '            tibberKr: sMonth.tibberKr,',
    '            gridVarKr: sMonth.gridVarKr,',
    '            spotSumOre: localMonth ? localMonth.spotSumOre : 0,',
    '            spotCount: localMonth ? localMonth.spotCount : 0',
    '          };',
    '        }',
    '      }',
    '      for (const [yKey, sYear] of Object.entries(syncedYears)) {',
    '        const localYear = this.history.years[yKey];',
    '        if (forceOverwrite || !localYear || Math.abs(sYear.kwh - localYear.kwh) > 1) {',
    '          this.history.years[yKey] = {',
    '            kwh: sYear.kwh,',
    '            tibberKr: sYear.tibberKr,',
    '            gridVarKr: sYear.gridVarKr,',
    '            spotSumOre: localYear ? localYear.spotSumOre : 0,',
    '            spotCount: localYear ? localYear.spotCount : 0',
    '          };',
    '        }',
    '      }'
  ].join('\n');

  devJs = devJs.replace(monthWriteRe, safeMonthYearWrite);

  const avgAnchor = 'const mAvgSpotOre = mData.spotCount > 0 ? mData.spotSumOre / mData.spotCount : dayAvgSpotOre;';
  if (!devJs.includes(avgAnchor)) {
    throw new Error('Hittade inte mAvgSpotOre i recalculateCapabilities()');
  }

  const dailyAvgCalc = [
    'if (!this.history.dailyAvgSpot) this.history.dailyAvgSpot = {};',
    '    if (dayPrices.length > 0) this.history.dailyAvgSpot[dayKey] = dayAvgSpotOre;',
    '    const mDayVals = Object.entries(this.history.dailyAvgSpot).filter(([k]) => k.startsWith(monthKey)).map(([, v]) => v);',
    '    const mAvgSpotOre = mDayVals.length > 0 ? (mDayVals.reduce((a, b) => a + b, 0) / mDayVals.length) : (mData.spotCount > 0 ? mData.spotSumOre / mData.spotCount : dayAvgSpotOre);'
  ].join('\n    ');

  devJs = devJs.replace(avgAnchor, dailyAvgCalc);

  const yAvgAnchor = 'const yAvgSpotOre = yData.spotCount > 0 ? yData.spotSumOre / yData.spotCount : mAvgSpotOre;';
  if (!devJs.includes(yAvgAnchor)) {
    throw new Error('Hittade inte yAvgSpotOre i recalculateCapabilities()');
  }

  const yearlyAvgCalc = [
    'const yDayVals = Object.entries(this.history.dailyAvgSpot).filter(([k]) => k.startsWith(yearKey)).map(([, v]) => v);',
    '    const yAvgSpotOre = yDayVals.length > 0 ? (yDayVals.reduce((a, b) => a + b, 0) / yDayVals.length) : (yData.spotCount > 0 ? yData.spotSumOre / yData.spotCount : mAvgSpotOre);'
  ].join('\n    ');

  devJs = devJs.replace(yAvgAnchor, yearlyAvgCalc);
}

fs.writeFileSync(devPath, devJs, 'utf8');
execSync('node --check "' + devPath + '"', { stdio: 'inherit' });
console.log('KLART! dailyAvgSpot per datum + dubbelriktad månads-/årssynk (version orörd).');
