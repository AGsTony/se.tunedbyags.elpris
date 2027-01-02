'use strict';
const crypto = require('crypto');
const Homey = require('homey');
const https = require('https');
class ElmatareDevice extends Homey.Device {
async onInit() {
this.log('Initierar Elpris TunedByAGs enhet...');
this.sourceDeviceId = this.getStoreValue('sourceDeviceId');
this.priceCache = this.getStoreValue('priceCache') || {};
this.history = this.getStoreValue('history') || {
lastMeterKwh: null,
lastQuarterKey: null,
days: {},
months: {},
years: {},
hours: {},
dailyAvgSpot: {},
openQuartersToday: {},
openQuartersTodayDate: null,
todayClosedUntilMs: 0,
todayClosedBase: { kwh: 0, tibberKr: 0, gridVarKr: 0 }
};
this.liveTariffs = this.getStoreValue('liveTariffs') || null;
this.registerFlowCards();
if (!this.history.reorderedCapsV205) {
const orderedV205 = new Array(
'meter_cost_saved_day', 'meter_cost_saved_month', 'meter_cost_saved_year',
'measure_power', 'measure_peak_kw_month',
'meter_cost_tibber_day', 'meter_cost_tibber_month', 'meter_cost_tibber_year',
'meter_kwh_day', 'meter_kwh_month', 'meter_kwh_year',
'measure_price_min_rem', 'measure_price_avg_day', 'measure_price_avg_month', 'measure_price_avg_year',
'measure_price_my_day', 'measure_price_my_month', 'measure_price_my_year',
'measure_price_level', 'meter_cost_est_month', 'measure_price_now',
'meter_cost_total_day', 'meter_cost_total_month', 'meter_cost_total_year'
);
for (const cid of orderedV205) {
if (this.hasCapability(cid)) {
await this.removeCapability(cid).catch(() => {});
}
}
for (const cid of orderedV205) {
if (!this.hasCapability(cid)) {
await this.addCapability(cid).catch((err) => this.error('addCapability', cid, err.message));
}
}
this.history.reorderedCapsV205 = true;
await this.setStoreValue('history', this.history);
}
const requiredCaps = new Array(
'measure_power', 'measure_peak_kw_month', 'measure_price_avg_month',
'measure_price_avg_year', 'meter_cost_est_month', 'measure_price_level',
'measure_price_min_rem'
);
for (const cid of requiredCaps) {
if (!this.hasCapability(cid)) {
await this.addCapability(cid).catch((err) => this.error('addCapability', cid, err.message));
}
}
await this.refreshRemoteTariffs();
this.tariffInterval = this.homey.setInterval(() => this.refreshRemoteTariffs(), 12 * 60 * 60 * 1000);
await this.ensurePricesLoaded();
await this.syncFromTibberApi();
this.tibberSyncInterval = this.homey.setInterval(() => this.syncFromTibberApi(), 60 * 60 * 1000);
const msNow = Date.now();
const nextTwentyPast = (Math.floor(msNow / 3600000) * 3600000) + (20 * 60 * 1000);
const delayToTwentyPast = nextTwentyPast > msNow ? (nextTwentyPast - msNow) : (nextTwentyPast + 3600000 - msNow);
this.tibberHourlyTimeout = this.homey.setTimeout(() => {
this.syncFromTibberApi();
this.tibberHourlyInterval = this.homey.setInterval(() => this.syncFromTibberApi(), 60 * 60 * 1000);
}, delayToTwentyPast);
await this.readSourceMeterKwh();
this.startQuarterScheduler();
this.liveWattInterval = this.homey.setInterval(async () => {
await this.readSourceMeterKwh();
}, 5000);
}
getActiveTariffConfig() {
const settings = this.getSettings();
const base = this.liveTariffs || require('../../tariffs.json');
const vatMult = 1.25;
const includeRetail = settings.include_retail_markup !== false;
const detectedRetailExVatOre = typeof this.history.detectedTibberAddExVatOre === 'number'
? this.history.detectedTibberAddExVatOre
: (base.defaultRetailMarkupExVatOre || 12.70);
const retailVarExVatOre = includeRetail ? detectedRetailExVatOre : 0;
const retailFixedExVatKr = includeRetail ? (base.defaultRetailFixedExVatKr || 39.20) : 0;
const includeGrid = settings.include_grid_fees !== false;
if (!includeGrid) {
return {
vatMult,
retailVarExVatOre,
retailFixedExVatKr,
gridTransferExVatOre: 0,
energyTaxExVatOre: 0,
gridFixedExVatKr: 0,
powerTariffEnabled: false,
powerKrPerKwExVat: 0,
topDays: 3,
nightDiscount: false
};
}
const opKey = settings.grid_operator || 'eon';
const fuse = settings.fuse_size || '20A';
const energyTaxExVatOre = base.energyTaxExVatOre || 36.00;
if (opKey === 'custom') {
return {
vatMult,
retailVarExVatOre,
retailFixedExVatKr,
gridTransferExVatOre: Number(settings.custom_grid_transfer || 0),
energyTaxExVatOre,
gridFixedExVatKr: Number(settings.custom_grid_monthly || 0),
powerTariffEnabled: Boolean(settings.custom_power_tariff_enabled),
powerKrPerKwExVat: Number(settings.custom_power_kr_per_kw || 0),
topDays: 3,
nightDiscount: false
};
}
const op = (base.gridOperators && base.gridOperators[opKey]) || base.gridOperators.eon;
const fixedByFuse = (op.fixedMonthlyExVatKr && op.fixedMonthlyExVatKr[fuse]) || 668;
return {
vatMult,
retailVarExVatOre,
retailFixedExVatKr,
gridTransferExVatOre: op.transferExVatOre,
energyTaxExVatOre,
gridFixedExVatKr: fixedByFuse,
powerTariffEnabled: Boolean(op.powerTariffEnabled),
powerKrPerKwExVat: Number(op.powerKrPerKwExVat || 0),
topDays: Number(op.topDays || 3),
nightDiscount: Boolean(op.nightDiscount)
};
}
async refreshRemoteTariffs() {
try {
const url = new Array('https://' + 'raw.' + 'githubusercontent.com', 'AGsTony', 'se.tunedbyags.elpris', 'main', 'tariffs.json').join('/');
const data = await this.fetchJsonWithRedirect(url);
if (data && data.gridOperators && data.gridOperators.eon) {
this.liveTariffs = data;
await this.setStoreValue('liveTariffs', data);
this.log('Uppdaterade elnätstariffer från molnet (daterad ' + (data.updated || 'okänd') + ')');
}
} catch (e) {}
}
getHourAvgSpotOreExVat(hrPrefix) {
let sum = 0;
let cnt = 0;
const dateStr = hrPrefix.slice(0, 10);
const list = this.priceCache[dateStr];
if (Array.isArray(list)) {
for (const m of new Array('00', '15', '30', '45')) {
const found = list.find(x => x.key === hrPrefix + ':' + m);
if (found && typeof found.ore === 'number') {
sum += found.ore;
cnt++;
}
}
}
if (cnt > 0) return sum / cnt;
return this.getSpotOreForQuarter(hrPrefix + ':00');
}
async syncFromTibberApi(daysBackOverride, tokenOverride) {
const settings = this.getSettings();
const appToken = this.homey.settings.get('tibber_token') || '';
const rawTok = tokenOverride || appToken || settings.tibber_token || '';
const token = String(rawTok).replace(/^Bearer\s+/i, '').replace(/\s+/g, '').trim();
if (!token) return { ok: false, error: 'Ingen Tibber-token angiven.' };
if (this._isSyncingTibber) return { ok: false, error: 'Synk pågår redan, vänta några sekunder.' };
this._isSyncingTibber = true;
const postGql = (gqlQuery) => new Promise((resolve) => {
const body = JSON.stringify({ query: gqlQuery });
const req = https.request({
hostname: new Array('api', 'tibber', 'com').join('.'),
path: '/v1-beta/gql',
method: 'POST',
headers: {
'Authorization': 'Bearer ' + token,
'Content-Type': 'application/json',
'User-Agent': 'Elpris-TunedByAGs/2.1.8',
'Content-Length': Buffer.byteLength(body)
}
}, (res) => {
let raw = '';
res.on('data', c => raw += c);
res.on('end', () => {
try { resolve(JSON.parse(raw)); } catch { resolve(null); }
});
});
req.on('error', () => resolve(null));
req.write(body);
req.end();
});
try {
const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 16);
const tokenChanged = this.history.lastTokenHash !== tokenHash;
const explicitFullSync = Number(daysBackOverride || 0) >= 100;
const cfg = this.getActiveTariffConfig();
const todayKey = this.getLocalDateStr(new Date());
const needFull=Object.keys(this.history.months||{}).length<2;const daysToFetch=(tokenChanged||needFull)?366:Number(daysBackOverride||7);
const effectiveDays = daysToFetch >= 365 ? Math.max(daysToFetch, 370) : daysToFetch;
const jan1CutoffStr = todayKey.slice(0, 4) + '-01-01';
const rollingCutoffStr = this.getLocalDateStr(new Date(Date.now() - (effectiveDays * 24 * 3600 * 1000)));
const cutoffDateStr = daysToFetch >= 365
? (jan1CutoffStr < rollingCutoffStr ? jan1CutoffStr : rollingCutoffStr)
: rollingCutoffStr;
const nowMs = Date.now();
const seenFrom = new Set();
const syncedDays = {};
const syncedDaySpots = {};
const syncedMonths = {};
const syncedYears = {};
const syncedHours = {};
let totalValidCount = 0;
let markupOreKwhSum = 0;
let markupKwhSum = 0;
let oldestDate = null;
let todayClosedUntilMs = 0;
let selectedHomeTag = '';
let currPrice = null;
let monthlyNodes = new Array();
let dailyNodes = new Array();
const processBatch = (batch, activeCfg, tag = "H") => {
for (const n of batch) {
if (typeof n.consumption !== 'number' || n.consumption < 0 || !n.from) continue;
const ts = Date.parse(n.from);
if (Number.isNaN(ts)) continue;
const qKey = this.getLocalQuarterKey(new Date(ts));
const dayKey = qKey.slice(0, 10);
if (dayKey < cutoffDateStr) continue;
if (seenFrom.has(tag + n.from)) continue;
seenFrom.add(tag + n.from);
totalValidCount++;
const hrPrefix = qKey.slice(0, 13);
const mKey = qKey.slice(0, 7);
const yKey = qKey.slice(0, 4);
const kwh = n.consumption;
if (!oldestDate || dayKey < oldestDate) oldestDate = dayKey;
if (dayKey === todayKey) {
const endMs = n.to ? Date.parse(n.to) : (ts + 3600000);
if (!Number.isNaN(endMs) && endMs > todayClosedUntilMs) todayClosedUntilMs = endMs;
}
if (tag === "H" && kwh < 25 && nowMs - ts <= 45 * 24 * 3600 * 1000) {
syncedHours[hrPrefix] = kwh;
}
const hrAvgSpotExVat = this.getHourAvgSpotOreExVat(hrPrefix);
const fallbackUnitIncVatOre = (hrAvgSpotExVat + activeCfg.retailVarExVatOre) * cfg.vatMult;
const unitIncVatOre = (typeof n.unitPrice === 'number' && n.unitPrice > 0.05)
? (n.unitPrice * 100)
: fallbackUnitIncVatOre;
const hasValidCost = typeof n.cost === 'number' && n.cost > 0.01;
const tibberKr = hasValidCost
? n.cost
: (kwh * unitIncVatOre) / 100;
const gridVarKr = (kwh * (cfg.gridTransferExVatOre + cfg.energyTaxExVatOre) * cfg.vatMult) / 100;
const spotEstIncVat = Math.max(0, unitIncVatOre - (activeCfg.retailVarExVatOre * cfg.vatMult));
if (hasValidCost && kwh >= 1.0 && (nowMs - ts) <= 48 * 3600 * 1000) {
const hrSpotIncVat = hrAvgSpotExVat * cfg.vatMult;
const actualIncVatOre = (n.cost / kwh) * 100;
const impliedAddExVat = (actualIncVatOre - hrSpotIncVat) / cfg.vatMult;
if (impliedAddExVat >= 0 && impliedAddExVat <= 25) {
markupOreKwhSum += impliedAddExVat * kwh;
markupKwhSum += kwh;
}
}
if (!syncedDays[dayKey]) syncedDays[dayKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
syncedDays[dayKey].kwh += kwh;
syncedDays[dayKey].tibberKr += tibberKr;
syncedDays[dayKey].gridVarKr += gridVarKr;
if (!syncedDaySpots[dayKey]) syncedDaySpots[dayKey] = { sum: 0, count: 0 };
syncedDaySpots[dayKey].sum += spotEstIncVat;
syncedDaySpots[dayKey].count += 1;
if (dayKey < todayKey) {
if (!syncedMonths[mKey]) syncedMonths[mKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
syncedMonths[mKey].kwh += kwh;
syncedMonths[mKey].tibberKr += tibberKr;
syncedMonths[mKey].gridVarKr += gridVarKr;
if (!syncedYears[yKey]) syncedYears[yKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
syncedYears[yKey].kwh += kwh;
syncedYears[yKey].tibberKr += tibberKr;
syncedYears[yKey].gridVarKr += gridVarKr;
}
}
};
const applyMeta = async (metaObj) => {
if (metaObj && typeof metaObj.total === 'number' && typeof metaObj.energy === 'number') {
const diffIncVatKr = metaObj.total - metaObj.energy;
const diffExVatOre = Math.round(((diffIncVatKr / cfg.vatMult) * 100) * 100) / 100;
if (diffExVatOre >= 0 && diffExVatOre <= 25) {
this.history.detectedTibberAddExVatOre = diffExVatOre;
}
}
};
if (daysToFetch > 100) {
let cursor = null;
let lockedHomeId = null;
for (let page = 0; page < 75; page++) {
const beforeArg = cursor ? ', before: ' + JSON.stringify(cursor) : '';
const metaField = page === 0 ? 'currentSubscription { priceInfo { current { total energy tax } } } monthlyCons: consumption(resolution: MONTHLY, last: 36) { nodes { from cost consumption } } dailyCons: consumption(resolution: DAILY, last: 35) { nodes { from cost consumption } }' : '';
const q = '{ viewer { homes { ' + metaField + ' id consumption(resolution: HOURLY, last: 500' + beforeArg + ') { pageInfo { hasPreviousPage startCursor } nodes { from to cost unitPrice consumption } } } } }';
const resp = await postGql(q);
if (resp && resp.errors && resp.errors.length) {
return { ok: false, error: 'Tibber nekade token: ' + resp.errors.at(0).message };
}
const homes = (resp && resp.data && resp.data.viewer && resp.data.viewer.homes) || new Array();
if (page === 0) {
const hMeta = homes.find(h => h.currentSubscription);
currPrice = (hMeta && hMeta.currentSubscription && hMeta.currentSubscription.priceInfo && hMeta.currentSubscription.priceInfo.current) || null;
await applyMeta(currPrice);
}
let candidates = homes.filter(h => h.consumption && Array.isArray(h.consumption.nodes) && h.consumption.nodes.length > 0);
if (lockedHomeId) candidates = candidates.filter(h => h.id === lockedHomeId);
const hData = candidates.sort((a, b) => {
const sumA = a.consumption.nodes.reduce((s, x) => s + (Number(x.consumption) || 0), 0);
const sumB = b.consumption.nodes.reduce((s, x) => s + (Number(x.consumption) || 0), 0);
return sumB - sumA;
}).at(0);
if (!hData) break;
if (!lockedHomeId && hData.id) {
lockedHomeId = hData.id;
selectedHomeTag = String(hData.id).slice(-6);
if (hData.monthlyCons && Array.isArray(hData.monthlyCons.nodes)) { monthlyNodes = hData.monthlyCons.nodes; if (hData.dailyCons && Array.isArray(hData.dailyCons.nodes)) dailyNodes = hData.dailyCons.nodes; } 
}
const batch = hData.consumption.nodes;
processBatch(batch, this.getActiveTariffConfig());
const firstNode = batch.at(0);
const firstDay = firstNode && firstNode.from ? this.getLocalDateStr(new Date(Date.parse(firstNode.from))) : null;
const pi = hData.consumption.pageInfo;
if (!pi || !pi.hasPreviousPage || !pi.startCursor || pi.startCursor === cursor || (firstDay && firstDay < cutoffDateStr)) {
break;
}
cursor = pi.startCursor;
}
} else {
const qCount = Math.min(daysToFetch * 24, 9600);
const resp = await postGql('{ viewer { homes { id currentSubscription { priceInfo { current { total energy tax } } } monthlyCons: consumption(resolution: MONTHLY, last: 36) { nodes { from cost consumption } } dailyCons: consumption(resolution: DAILY, last: 35) { nodes { from cost consumption } } consumption(resolution: HOURLY, last: ' + qCount + ') { nodes { from to cost unitPrice consumption } } } } }');
if (resp && resp.errors && resp.errors.length) {
return { ok: false, error: 'Tibber nekade token: ' + resp.errors.at(0).message };
}
const homes = (resp && resp.data && resp.data.viewer && resp.data.viewer.homes) || new Array();
const hMeta = homes.find(h => h.currentSubscription);
currPrice = (hMeta && hMeta.currentSubscription && hMeta.currentSubscription.priceInfo && hMeta.currentSubscription.priceInfo.current) || null;
await applyMeta(currPrice);
const hData = homes.find(h => h.consumption && Array.isArray(h.consumption.nodes) && h.consumption.nodes.length > 0);
if (hData && hData.id) {
selectedHomeTag = String(hData.id).slice(-6);
if (hData.monthlyCons && Array.isArray(hData.monthlyCons.nodes)) { monthlyNodes = hData.monthlyCons.nodes; } if (hData.dailyCons && Array.isArray(hData.dailyCons.nodes)) { dailyNodes = hData.dailyCons.nodes; }
}
if (hData && Array.isArray(hData.consumption.nodes)) { processBatch(hData.consumption.nodes, this.getActiveTariffConfig()); } 
}
seenFrom.clear();
if (totalValidCount === 0) {
await this.recalculateCapabilities();
return { ok: true, count: 0 };
}
if (tokenChanged || explicitFullSync) {
this.history.days = {};
this.history.months = {};
this.history.years = {};
this.history.hours = {};
this.history.todayClosedUntilMs = 0;
this.history.todayClosedBase = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
this.history.openQuartersToday = {};
if (tokenChanged) delete this.history.detectedTibberAddExVatOre;
}
if (!this.history.hours) this.history.hours = {};
for (const [hk, hv] of Object.entries(syncedHours)) {
this.history.hours[hk] = hv;
}
this.history.lastTokenHash = tokenHash;
const forceOverwrite = tokenChanged || (Boolean(daysBackOverride) && daysToFetch > 100);
let healedDays = 0;
if (!this.history.openQuartersToday || this.history.openQuartersTodayDate !== todayKey) {
this.history.openQuartersToday = {};
this.history.openQuartersTodayDate = todayKey;
}
if (todayClosedUntilMs > 0) {
for (const [oqKey, oq] of Object.entries(this.history.openQuartersToday)) {
const closedKey = this.getLocalQuarterKey(new Date(todayClosedUntilMs)); if (!oq || oqKey < closedKey) {
delete this.history.openQuartersToday[oqKey];
}
}
this.history.todayClosedUntilMs = todayClosedUntilMs;
this.history.todayClosedBase = syncedDays[todayKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
} else {
this.history.todayClosedUntilMs = 0;
this.history.todayClosedBase = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
}
for (const [dKey, sDay] of Object.entries(syncedDays)) {
const localDay = this.history.days[dKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
if (dKey < todayKey && (!oldestDate || dKey > oldestDate)) {
if (Math.abs(sDay.kwh - localDay.kwh) > 0.005 || Math.abs(sDay.tibberKr - localDay.tibberKr) > 0.05) {
const diffPastKwh = sDay.kwh - localDay.kwh;
const diffPastTib = sDay.tibberKr - localDay.tibberKr;
const diffPastGrid = sDay.gridVarKr - localDay.gridVarKr;
this.history.days[dKey] = sDay;
if (!forceOverwrite) {
const pmKey = dKey.slice(0, 7);
const pyKey = dKey.slice(0, 4);
if (!this.history.months[pmKey]) {
this.history.months[pmKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
}
const mObj = this.history.months[pmKey];
if (pmKey !== todayKey.slice(0, 7)) mObj.closedKwh = Math.max(0, (mObj.closedKwh ?? mObj.kwh ?? 0) + diffPastKwh);
mObj.closedTibberKr = Math.max(0, (mObj.closedTibberKr ?? mObj.tibberKr ?? 0) + diffPastTib);
mObj.closedGridVarKr = Math.max(0, (mObj.closedGridVarKr ?? mObj.gridVarKr ?? 0) + diffPastGrid);
mObj.kwh = mObj.closedKwh;
mObj.tibberKr = mObj.closedTibberKr;
mObj.gridVarKr = mObj.closedGridVarKr;
if (!this.history.years[pyKey]) {
this.history.years[pyKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
}
const yObj = this.history.years[pyKey];
yObj.closedKwh = Math.max(0, (yObj.closedKwh ?? yObj.kwh ?? 0) + diffPastKwh);
yObj.closedTibberKr = Math.max(0, (yObj.closedTibberKr ?? yObj.tibberKr ?? 0) + diffPastTib);
yObj.closedGridVarKr = Math.max(0, (yObj.closedGridVarKr ?? yObj.gridVarKr ?? 0) + diffPastGrid);
yObj.kwh = yObj.closedKwh;
yObj.tibberKr = yObj.closedTibberKr;
yObj.gridVarKr = yObj.closedGridVarKr;
}
healedDays++;
}
}
}
const openList = Object.values(this.history.openQuartersToday || {});
const openKwhSum = openList.reduce((s, x) => s + x.kwh, 0);
const baseToday = this.history.todayClosedBase || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
this.history.days[todayKey] = {
kwh: baseToday.kwh + openKwhSum,
tibberKr: baseToday.tibberKr + openList.reduce((s, x) => s + x.tibberKr, 0),
gridVarKr: baseToday.gridVarKr + openList.reduce((s, x) => s + x.gridVarKr, 0)
};
if (!this.history.dailyAvgSpot) this.history.dailyAvgSpot = {};
for (const [dKey, sp] of Object.entries(syncedDaySpots)) {
if (sp.count >= 20 && dKey < todayKey && (!this.history.dailyAvgSpot[dKey] || !this.priceCache[dKey])) {
this.history.dailyAvgSpot[dKey] = sp.sum / sp.count;
}
}
const activeCfgNow = this.getActiveTariffConfig();
const gridVarRateIncVat = (activeCfgNow.gridTransferExVatOre + activeCfgNow.energyTaxExVatOre) * activeCfgNow.vatMult;
const currMKey = todayKey.slice(0, 7);
for (const dn of dailyNodes) { if (!dn || !dn.from || typeof dn.consumption !== "number") continue; const dk = this.getLocalDateStr(new Date(Date.parse(dn.from))); if (dk < todayKey) { syncedDays[dk] = { kwh: dn.consumption, tibberKr: (typeof dn.cost === "number" && dn.cost > 0.01) ? dn.cost : (syncedDays[dk]?.tibberKr || 0), gridVarKr: (dn.consumption * (cfg.gridTransferExVatOre + cfg.energyTaxExVatOre) * cfg.vatMult) / 100 }; } }
const remM = {}; for (const [dk, dv] of Object.entries(syncedDays)) { if (dk < todayKey) { const mk = dk.slice(0, 7); if (!remM[mk]) remM[mk] = { kwh: 0, tibberKr: 0, gridVarKr: 0 }; remM[mk].kwh += dv.kwh; remM[mk].tibberKr += dv.tibberKr; remM[mk].gridVarKr += dv.gridVarKr; } } if (remM[currMKey]) syncedMonths[currMKey] = { ...remM[currMKey], spotSumOre: 0, spotCount: 0 };
for (const [mKey, sMonth] of Object.entries(syncedMonths)) {
const localMonth = this.history.months[mKey];
if ((forceOverwrite && daysToFetch >= 365) || !localMonth || (mKey === currMKey && remM[currMKey] && dailyNodes.length >= 25)) {
this.history.months[mKey] = {
kwh: sMonth.kwh,
tibberKr: sMonth.tibberKr,
gridVarKr: sMonth.gridVarKr,
closedKwh: sMonth.kwh,
closedTibberKr: sMonth.tibberKr,
closedGridVarKr: sMonth.gridVarKr,
spotSumOre: localMonth ? localMonth.spotSumOre : 0,
spotCount: localMonth ? localMonth.spotCount : 0
};
}
}
if (Array.isArray(monthlyNodes) && monthlyNodes.length > 0) {
for (const mn of monthlyNodes) {
if (!mn || !mn.from || typeof mn.consumption !== 'number' || mn.consumption <= 0) continue;
const mKey = this.getLocalDateStr(new Date(Date.parse(mn.from))).slice(0, 7);
if (mKey >= currMKey) continue;
const existing = this.history.months[mKey];
if (existing) {
existing.kwh = mn.consumption;
existing.closedKwh = mn.consumption;
if (typeof mn.cost === 'number' && mn.cost > 0) {
existing.tibberKr = mn.cost;
existing.closedTibberKr = mn.cost;
}
existing.gridVarKr = (mn.consumption * gridVarRateIncVat) / 100;
existing.closedGridVarKr = existing.gridVarKr;
}
}
}
const rebuiltYears = {};
for (const [mKey, mObj] of Object.entries(this.history.months)) {
const yKey = mKey.slice(0, 4);
if (!rebuiltYears[yKey]) rebuiltYears[yKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
rebuiltYears[yKey].kwh += (mObj.closedKwh ?? mObj.kwh ?? 0);
rebuiltYears[yKey].tibberKr += (mObj.closedTibberKr ?? mObj.tibberKr ?? 0);
rebuiltYears[yKey].gridVarKr += (mObj.closedGridVarKr ?? mObj.gridVarKr ?? 0);
}
for (const [yKey, rY] of Object.entries(rebuiltYears)) {
const localYear = this.history.years[yKey];
if (forceOverwrite || !localYear || rY.kwh > 0) {
this.history.years[yKey] = {
kwh: rY.kwh,
tibberKr: rY.tibberKr,
gridVarKr: rY.gridVarKr,
closedKwh: rY.kwh,
closedTibberKr: rY.tibberKr,
closedGridVarKr: rY.gridVarKr,
spotSumOre: localYear ? localYear.spotSumOre : 0,
spotCount: localYear ? localYear.spotCount : 0
};
}
}
if (this.history.days) {
const dk = Object.keys(this.history.days).sort();
while (dk.length > 45) delete this.history.days[dk.shift()];
}
if (this.history.hours) {
const hk = Object.keys(this.history.hours).sort();
while (hk.length > 1100) delete this.history.hours[hk.shift()];
}
if (this.history.dailyAvgSpot) {
const sk = Object.keys(this.history.dailyAvgSpot).sort();
while (sk.length > 400) delete this.history.dailyAvgSpot[sk.shift()];
}
if (markupKwhSum >= 5) {
const rollingAddExVat = Math.round((markupOreKwhSum / markupKwhSum) * 100) / 100;
if (rollingAddExVat >= 0 && rollingAddExVat <= 25) {
this.history.detectedTibberAddExVatOre = rollingAddExVat;
}
}
const liveAfter = await this.homey.app.getPulseLiveValues().catch(() => null); if (liveAfter && typeof liveAfter.kwh === 'number' && liveAfter.kwh > 0) this.history.lastMeterKwh = liveAfter.kwh; this._liveIntegratedSinceMeter = 0; this._lastWattTimestamp = Date.now(); await this.setStoreValue('history', this.history);
await this.recalculateCapabilities();
if (healedDays > 0) this.log('Tibber API-synk läkte ' + healedDays + ' dagar!');
const curYearKey = todayKey.slice(0, 4);
const yBase = this.history.years[curYearKey]?.closedKwh || 0;
const dToday = this.history.days[todayKey]?.kwh || 0;
const syncedYearKwh = Math.round((yBase + dToday) * 10) / 10;
return { ok: true, count: totalValidCount, oldestDate, syncedYearKwh, homeTag: selectedHomeTag };
} catch (err) {
this.error('Tibber API-synk fel:', err.message);
return { ok: false, error: err.message };
} finally {
this._isSyncingTibber = false;
}
}
async readSourceMeterKwh() {
if (this._isImportingCsv || this._isSyncingTibber) return;
const live = await this.homey.app.getPulseLiveValues();
if (!live) return;
const nowMs = Date.now();
const watts = typeof live.watts === 'number' && live.watts >= 0 ? live.watts : 0;
await this.setCapabilityValue('measure_power', Math.round(watts)).catch(() => {});
const now = new Date(nowMs);
const currentQKey = this.getQuarterKey(now);
const prevQKey = this.history.lastQuarterKey || currentQKey;
const dayKey = prevQKey.slice(0, 10);
const monthKey = prevQKey.slice(0, 7);
const yearKey = prevQKey.slice(0, 4);
let deltaKwh = 0;
if (typeof live.kwh === 'number' && live.kwh > 0) {
if (this.history.lastMeterKwh === null || this.history.lastMeterKwh === undefined) {
this.history.lastMeterKwh = live.kwh;
this._liveIntegratedSinceMeter = 0;
} else if (live.kwh < this.history.lastMeterKwh - 1) {
this.history.lastMeterKwh = live.kwh;
this._liveIntegratedSinceMeter = 0;
} else if (live.kwh > this.history.lastMeterKwh) {
const meterDiff = live.kwh - this.history.lastMeterKwh;
const alreadyCounted = this._liveIntegratedSinceMeter || 0;
const correction = meterDiff - alreadyCounted;
if (Math.abs(correction) < 50) {
deltaKwh += correction;
}
this.history.lastMeterKwh = live.kwh;
this._liveIntegratedSinceMeter = 0;
}
}
if (this._lastWattTimestamp && watts > 0) {
const elapsedHours = Math.min((nowMs - this._lastWattTimestamp) / 3600000, 0.05);
const alreadyInt = this._liveIntegratedSinceMeter || 0;
const wattKwh = (watts / 1000) * elapsedHours;
if (wattKwh > 0 && (alreadyInt + wattKwh) < 5) {
deltaKwh += wattKwh;
this._liveIntegratedSinceMeter = alreadyInt + wattKwh;
}
}
this._lastWattTimestamp = nowMs;
if (Math.abs(deltaKwh) > 0.0001) {
const cfg = this.getActiveTariffConfig();
const vatMult = cfg.vatMult;
const spotOreExVat = this.getSpotOreForQuarter(prevQKey);
const tibberRateOreIncVat = (spotOreExVat + cfg.retailVarExVatOre) * vatMult;
const tibberQuarterKr = (deltaKwh * tibberRateOreIncVat) / 100;
const gridRateOreIncVat = (cfg.gridTransferExVatOre + cfg.energyTaxExVatOre) * vatMult;
const gridQuarterKr = (deltaKwh * gridRateOreIncVat) / 100;
const todayKey = this.getLocalDateStr(now);
const qStartMs = (prevQKey === currentQKey) ? (Math.floor(nowMs / 900000) * 900000) : ((Math.floor(nowMs / 900000) - 1) * 900000);
const qEndMs = qStartMs + 900000;
const closedUntil = this.history.todayClosedUntilMs || 0;
if (dayKey === todayKey && qStartMs >= closedUntil) {
if (!this.history.openQuartersToday || this.history.openQuartersTodayDate !== todayKey) {
this.history.openQuartersToday = {};
this.history.openQuartersTodayDate = todayKey;
}
const oq = this.history.openQuartersToday[prevQKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0, endMs: qEndMs };
oq.kwh = Math.max(0, oq.kwh + deltaKwh);
oq.tibberKr = Math.max(0, oq.tibberKr + tibberQuarterKr);
oq.gridVarKr = Math.max(0, oq.gridVarKr + gridQuarterKr);
oq.endMs = qEndMs;
this.history.openQuartersToday[prevQKey] = oq;
const openList = Object.values(this.history.openQuartersToday);
const baseToday = this.history.todayClosedBase || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
this.history.days[todayKey] = {
kwh: baseToday.kwh + openList.reduce((s, x) => s + x.kwh, 0),
tibberKr: baseToday.tibberKr + openList.reduce((s, x) => s + x.tibberKr, 0),
gridVarKr: baseToday.gridVarKr + openList.reduce((s, x) => s + x.gridVarKr, 0)
};
const hourKey = prevQKey.slice(0, 13);
if (!this.history.hours) this.history.hours = {};
let openHourKwh = 0;
for (const [k, v] of Object.entries(this.history.openQuartersToday)) {
if (k.startsWith(hourKey)) openHourKwh += v.kwh;
}
this.history.hours[hourKey] = openHourKwh;
}
if (!this.history.months[monthKey]) this.history.months[monthKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
if (!this.history.years[yearKey]) this.history.years[yearKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
const hKeys = Object.keys(this.history.hours).sort();
while (hKeys.length > 1000) delete this.history.hours[hKeys.shift()];
const dKeys = Object.keys(this.history.days).sort();
while (dKeys.length > 40) delete this.history.days[dKeys.shift()];
}
this.history.lastQuarterKey = currentQKey;
if (!this._lastSaveMs || (nowMs - this._lastSaveMs) >= 15000) {
this._lastSaveMs = nowMs;
await this.setStoreValue('history', this.history);
}
await this.recalculateCapabilities();
}
_getStockholmParts(dateObj) {
const parts = new Intl.DateTimeFormat('sv-SE', {
timeZone: 'Europe/Stockholm',
year: 'numeric',
month: '2-digit',
day: '2-digit',
hour: '2-digit',
minute: '2-digit',
hour12: false
}).formatToParts(dateObj);
const map = {};
for (const p of parts) map[p.type] = p.value;
return map;
}
getLocalDateStr(dateObj) {
const p = this._getStockholmParts(dateObj);
return p.year + '-' + p.month + '-' + p.day;
}
getLocalQuarterKey(dateObj) {
const p = this._getStockholmParts(dateObj);
const q = String(Math.floor(Number(p.minute) / 15) * 15).padStart(2, '0');
return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + q;
}
getQuarterKey(dateObj) {
return this.getLocalQuarterKey(dateObj);
}
fetchJsonWithRedirect(url, redirects = 0) {
return new Promise((resolve) => {
if (redirects > 5) return resolve(null);
https.get(url, { headers: { 'User-Agent': 'Elpris-TunedByAGs/2.1.8' } }, (res) => {
if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
res.resume();
const nextUrl = res.headers.location.startsWith('http')
? res.headers.location
: new URL(res.headers.location, url).toString();
return resolve(this.fetchJsonWithRedirect(nextUrl, redirects + 1));
}
if (res.statusCode !== 200) {
res.resume();
return resolve(null);
}
let raw = '';
res.on('data', c => raw += c);
res.on('end', () => {
try { resolve(JSON.parse(raw)); } catch { resolve(null); }
});
}).on('error', () => resolve(null));
});
}
async ensurePricesLoaded() {
const settings = this.getSettings();
const area = settings.price_area || 'SE3';
const now = new Date();
const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
const datesToCheck = new Array(this.getLocalDateStr(now), this.getLocalDateStr(tomorrow));
let updated = false;
for (const dateStr of datesToCheck) {
if (Array.isArray(this.priceCache[dateStr]) && this.priceCache[dateStr].length >= 90) {
continue;
}
const [y, m, d] = dateStr.split('-');
const url = new Array('https://elprisetjustnu.se', 'api', 'v1', 'prices', y, m + '-' + d + '_' + area + '.json').join('/');
const data = await this.fetchJsonWithRedirect(url);
if (Array.isArray(data) && data.length > 0) {
const list = new Array();
if (data.length < 90) {
data.forEach(item => {
const base = new Date(item.time_start);
for (let q = 0; q < 4; q++) {
list.push({
key: this.getLocalQuarterKey(new Date(base.getTime() + q * 15 * 60000)),
ore: item.SEK_per_kWh * 100
});
}
});
} else {
data.forEach(item => {
list.push({
key: this.getLocalQuarterKey(new Date(item.time_start)),
ore: item.SEK_per_kWh * 100
});
});
}
this.priceCache[dateStr] = list;
updated = true;
}
}
const keys = Object.keys(this.priceCache).sort();
while (keys.length > 7) {
delete this.priceCache[keys.shift()];
updated = true;
}
if (updated) {
await this.setStoreValue('priceCache', this.priceCache);
}
}
getSpotOreForQuarter(qKey) {
const dateStr = qKey.slice(0, 10);
const list = this.priceCache[dateStr];
if (Array.isArray(list)) {
const found = list.find(x => x.key === qKey);
if (found) return found.ore;
}
const allDates = Object.keys(this.priceCache).sort();
if (allDates.length > 0) {
const fallbackList = this.priceCache[allDates[allDates.length - 1]];
if (fallbackList && fallbackList.length > 0) {
return fallbackList.reduce((a, b) => a + b.ore, 0) / fallbackList.length;
}
}
return 50;
}
startQuarterScheduler() {
this._lastScheduledQuarter = this.getQuarterKey(new Date());
this.quarterInterval = this.homey.setInterval(async () => {
const now = new Date();
const qKey = this.getQuarterKey(now);
if (qKey !== this._lastScheduledQuarter) {
const prevDate = this._lastScheduledQuarter.slice(0, 10);
const currDate = qKey.slice(0, 10);
this._lastScheduledQuarter = qKey;
await this.ensurePricesLoaded();
const cfg = this.getActiveTariffConfig();
const monthKey = qKey.slice(0, 7);
const yearKey = qKey.slice(0, 4);
const qSpotIncVat = this.getSpotOreForQuarter(qKey) * cfg.vatMult;
if (!this.history.months[monthKey]) this.history.months[monthKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
if (!this.history.years[yearKey]) this.history.years[yearKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
this.history.months[monthKey].spotSumOre += qSpotIncVat;
this.history.months[monthKey].spotCount += 1;
this.history.years[yearKey].spotSumOre += qSpotIncVat;
this.history.years[yearKey].spotCount += 1;
await this.setStoreValue('history', this.history);
await this.recalculateCapabilities();
this.homey.flow.getTriggerCard('quarter_started').trigger({
spot_price: this.getCapabilityValue('measure_price_now') || 0,
day_avg_price: this.getCapabilityValue('measure_price_avg_day') || 0,
my_day_avg_price: this.getCapabilityValue('measure_price_my_day') || 0,
saved_today: this.getCapabilityValue('meter_cost_saved_day') || 0
}).catch(this.error);
const parts = this._getStockholmParts(now);
if (parts.hour === '21' && parts.minute === '00') {
const tomorrowStr = this.getLocalDateStr(new Date(now.getTime() + 24 * 3600 * 1000));
if (!Array.isArray(this.priceCache[tomorrowStr]) || this.priceCache[tomorrowStr].length < 90) {
this.homey.flow.getTriggerCard('tomorrow_prices_missing').trigger().catch(this.error);
}
}
if (currDate !== prevDate) {
const yestDay = this.history.days[prevDate];
const prevMKey = prevDate.slice(0, 7);
const prevYKey = prevDate.slice(0, 4);
if (yestDay && yestDay.kwh > 0) {
if (!this.history.months[prevMKey]) this.history.months[prevMKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
this.history.months[prevMKey].closedKwh = (this.history.months[prevMKey].closedKwh ?? this.history.months[prevMKey].kwh ?? 0) + yestDay.kwh;
this.history.months[prevMKey].closedTibberKr = (this.history.months[prevMKey].closedTibberKr ?? this.history.months[prevMKey].tibberKr ?? 0) + yestDay.tibberKr;
this.history.months[prevMKey].closedGridVarKr = (this.history.months[prevMKey].closedGridVarKr ?? this.history.months[prevMKey].gridVarKr ?? 0) + yestDay.gridVarKr;
if (!this.history.years[prevYKey]) this.history.years[prevYKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0, spotSumOre: 0, spotCount: 0 };
this.history.years[prevYKey].closedKwh = (this.history.years[prevYKey].closedKwh ?? this.history.years[prevYKey].kwh ?? 0) + yestDay.kwh;
this.history.years[prevYKey].closedTibberKr = (this.history.years[prevYKey].closedTibberKr ?? this.history.years[prevYKey].tibberKr ?? 0) + yestDay.tibberKr;
this.history.years[prevYKey].closedGridVarKr = (this.history.years[prevYKey].closedGridVarKr ?? this.history.years[prevYKey].gridVarKr ?? 0) + yestDay.gridVarKr;
this.history.todayClosedUntilMs = 0;
this.history.todayClosedBase = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
this.history.openQuartersToday = {};
this.history.openQuartersTodayDate = currDate; this.history.days[currDate] = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
await this.setStoreValue('history', this.history);
}
await this.triggerDailySummary();
}
}
}, 10000);
}
async onSettings({ oldSettings, newSettings, changedKeys }) {
if (changedKeys.includes('price_area')) {
this.priceCache = {};
await this.ensurePricesLoaded();
}
if (changedKeys.includes('tibber_token') || changedKeys.includes('tibber_sync_days')) {
setTimeout(() => this.syncFromTibberApi(), 500);
}
await this.recalculateCapabilities();
}
async importExternalHistory(payload) {
if (!this._pendingCsvQuarters) this._pendingCsvQuarters = new Array();
if (payload && payload.reset) {
this._pendingCsvQuarters = new Array();
}
if (payload && Array.isArray(payload.quarters)) {
this._pendingCsvQuarters.push(...payload.quarters);
}
if (!payload || !payload.finalize) {
return { buffered: this._pendingCsvQuarters.length };
}
this._isImportingCsv = true;
try {
const allQuarters = this._pendingCsvQuarters;
this._pendingCsvQuarters = new Array();
const settings = this.getSettings();
const cfg = this.getActiveTariffConfig();
const area = payload.area || settings.price_area || 'SE3';
const tibberAdd = payload.tibberAdd !== undefined ? Number(payload.tibberAdd) : cfg.retailVarExVatOre;
const gridVar = payload.gridVar !== undefined ? Number(payload.gridVar) : (cfg.gridTransferExVatOre + cfg.energyTaxExVatOre);
const vatMult = payload.vatMult !== undefined ? Number(payload.vatMult) : cfg.vatMult;
const uniqueDays = Array.from(new Set(allQuarters.map(q => q.d))).sort();
const priceMap = {};
for (let i = 0; i < uniqueDays.length; i += 60) {
const batch = uniqueDays.slice(i, i + 60);
await Promise.all(batch.map(async (dayStr) => {
const [y, m, d] = dayStr.split('-');
const url = new Array('https://elprisetjustnu.se', 'api', 'v1', 'prices', y, m + '-' + d + '_' + area + '.json').join('/');
const data = await this.fetchJsonWithRedirect(url);
if (Array.isArray(data)) {
if (data.length < 90) {
data.forEach(item => {
const base = new Date(item.time_start);
for (let q = 0; q < 4; q++) {
const k = this.getLocalQuarterKey(new Date(base.getTime() + q * 15 * 60000));
priceMap[k] = item.SEK_per_kWh * 100;
}
});
} else {
data.forEach(item => {
const k = this.getLocalQuarterKey(new Date(item.time_start));
priceMap[k] = item.SEK_per_kWh * 100;
});
}
}
}));
}
const days = {};
const months = {};
const years = {};
const monthSpots = {};
const yearSpots = {};
for (const [qKey, oreEx] of Object.entries(priceMap)) {
const mKey = qKey.slice(0, 7);
const yKey = qKey.slice(0, 4);
const oreInc = oreEx * vatMult;
if (!monthSpots[mKey]) monthSpots[mKey] = { sum: 0, count: 0 };
monthSpots[mKey].sum += oreInc;
monthSpots[mKey].count += 1;
if (!yearSpots[yKey]) yearSpots[yKey] = { sum: 0, count: 0 };
yearSpots[yKey].sum += oreInc;
yearSpots[yKey].count += 1;
}
let matched = 0;
for (const q of allQuarters) {
const hasReal = priceMap[q.q] !== undefined;
if (hasReal) matched++;
const spotEx = hasReal ? priceMap[q.q] : 80;
const tibberKr = (q.k * (spotEx + tibberAdd) * vatMult) / 100;
const gridVarKr = (q.k * gridVar * vatMult) / 100;
const dayKey = q.d;
const monthKey = q.d.slice(0, 7);
const yearKey = q.d.slice(0, 4);
if (!days[dayKey]) days[dayKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
days[dayKey].kwh += q.k;
days[dayKey].tibberKr += tibberKr;
days[dayKey].gridVarKr += gridVarKr;
if (!months[monthKey]) {
months[monthKey] = {
kwh: 0, tibberKr: 0, gridVarKr: 0,
closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0,
spotSumOre: monthSpots[monthKey]?.sum || 0,
spotCount: monthSpots[monthKey]?.count || 0
};
}
months[monthKey].kwh += q.k;
months[monthKey].tibberKr += tibberKr;
months[monthKey].gridVarKr += gridVarKr;
months[monthKey].closedKwh += q.k;
months[monthKey].closedTibberKr += tibberKr;
months[monthKey].closedGridVarKr += gridVarKr;
if (!years[yearKey]) {
years[yearKey] = {
kwh: 0, tibberKr: 0, gridVarKr: 0,
closedKwh: 0, closedTibberKr: 0, closedGridVarKr: 0,
spotSumOre: yearSpots[yearKey]?.sum || 0,
spotCount: yearSpots[yearKey]?.count || 0
};
}
years[yearKey].kwh += q.k;
years[yearKey].tibberKr += tibberKr;
years[yearKey].gridVarKr += gridVarKr;
years[yearKey].closedKwh += q.k;
years[yearKey].closedTibberKr += tibberKr;
years[yearKey].closedGridVarKr += gridVarKr;
}
for (const [mKey, mVal] of Object.entries(months)) this.history.months[mKey] = mVal;
for (const [yKey, yVal] of Object.entries(years)) this.history.years[yKey] = yVal;
const recentDayKeys = Object.keys(days).sort().slice(-35);
for (const dKey of recentDayKeys) {
if (!this.history.days[dKey] || this.history.days[dKey].kwh < days[dKey].kwh) {
this.history.days[dKey] = days[dKey];
}
}
await this.setStoreValue('history', this.history);
await this.recalculateCapabilities();
this.log('CSV-import klar: matchade ' + matched + ' av ' + allQuarters.length + ' kvartar!');
return { matched, total: allQuarters.length };
} finally {
this._isImportingCsv = false;
}
}
getMonthlyPowerPeakKw(monthKey, nightDiscount, topDays = 3) {
const hours = this.history.hours || {};
const dailyMax = {};
const currentHourKey = this.getLocalQuarterKey(new Date()).slice(0, 13);
for (const [hKey, kwhVal] of Object.entries(hours)) {
if (!hKey.startsWith(monthKey)) continue;
if (hKey >= currentHourKey) continue;
const dKey = hKey.slice(0, 10);
const hr = Number(hKey.slice(11, 13));
const isNight = (hr >= 22 || hr < 6);
const effectiveKw = (nightDiscount && isNight) ? (kwhVal * 0.5) : kwhVal;
if (!dailyMax[dKey] || effectiveKw > dailyMax[dKey]) {
dailyMax[dKey] = effectiveKw;
}
}
const sortedPeaks = Object.values(dailyMax).sort((a, b) => b - a);
if (sortedPeaks.length === 0) return 0;
const topN = Math.max(1, Number(topDays || 3));
const slice = sortedPeaks.slice(0, topN);
return slice.reduce((acc, v) => acc + v, 0) / slice.length;
}
getDaysInMonth(year, month1to12) {
return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
}
async recalculateCapabilities() {
const now = new Date();
const qKey = this.getQuarterKey(now);
const dayKey = qKey.slice(0, 10);
const monthKey = qKey.slice(0, 7);
const yearKey = qKey.slice(0, 4);
const settings = this.getSettings();
const cfg = this.getActiveTariffConfig();
const vatMult = cfg.vatMult;
const fixedMarkupIncVat = cfg.retailVarExVatOre * vatMult;
const gridVarRateIncVat = (cfg.gridTransferExVatOre + cfg.energyTaxExVatOre) * vatMult;
const tibberFixedMonthKr = cfg.retailFixedExVatKr * vatMult;
const gridFixedMonthKr = cfg.gridFixedExVatKr * vatMult;
const daysInCurrMonth = this.getDaysInMonth(Number(yearKey), Number(monthKey.slice(5, 7)));
const fixedDayKr = (tibberFixedMonthKr + gridFixedMonthKr
) / daysInCurrMonth;
const spotNowOre = this.getSpotOreForQuarter(qKey) * vatMult;
const dayPrices = this.priceCache[dayKey] || new Array();
const dayAvgSpotOre = dayPrices.length > 0
? (dayPrices.reduce((a, b) => a + b.ore, 0) / dayPrices.length) * vatMult
: spotNowOre;
const monthPeakKw = this.getMonthlyPowerPeakKw(monthKey, cfg.nightDiscount, cfg.topDays);
const powerTariffEnabled = cfg.powerTariffEnabled;
const powerFeeKrPerKwIncVat = cfg.powerKrPerKwExVat * vatMult;
const monthPowerFeeKr = powerTariffEnabled ? (monthPeakKw * powerFeeKrPerKwIncVat) : 0;
const dayPowerFeeKr = monthPowerFeeKr / daysInCurrMonth;
const dData = this.history.days[dayKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
const myDayOre = dData.kwh > 0 ? (dData.tibberKr * 100) / dData.kwh : spotNowOre + fixedMarkupIncVat;
const dayWithoutQuarterKr = (dData.kwh * (dayAvgSpotOre + fixedMarkupIncVat)) / 100;
const daySavedKr = dData.tibberKr - dayWithoutQuarterKr;
const dayProgress = Math.min(1, Math.max(0, (Number(qKey.slice(11,13)) + Number(qKey.slice(14,16))/60) / 24)); const dayTotalKr = dData.tibberKr + dData.gridVarKr + ((fixedDayKr + dayPowerFeeKr) * dayProgress);
const mData = this.history.months[monthKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
const mBaseKwh = mData.closedKwh !== undefined ? mData.closedKwh : mData.kwh;
const mBaseTibberKr = mData.closedTibberKr !== undefined ? mData.closedTibberKr : mData.tibberKr;
const mBaseGridVarKr = mData.closedGridVarKr !== undefined ? mData.closedGridVarKr : mData.gridVarKr;
const mKwh = mBaseKwh + dData.kwh + Number(settings.offset_month_kwh || 0);
const mTibberVarKr = mBaseTibberKr + dData.tibberKr + Number(settings.offset_month_tibber_kr || 0);
const mGridVarSumKr = mBaseGridVarKr + dData.gridVarKr;
if (!this.history.dailyAvgSpot) this.history.dailyAvgSpot = {};
if (dayPrices.length > 0) this.history.dailyAvgSpot[dayKey] = dayAvgSpotOre;
const elapsedQ = dayPrices.filter(p => p.key <= qKey); const elapsedHrsToday = elapsedQ.length * 0.25; const elapsedSpotToday = elapsedQ.length > 0 ? (elapsedQ.reduce((a, b) => a + b.ore, 0) / elapsedQ.length) * vatMult : spotNowOre; const mClosedVals = Object.entries(this.history.dailyAvgSpot).filter(([k]) => k.startsWith(monthKey) && k < dayKey).map(([, v]) => v); const mTotalHrs = (mClosedVals.length * 24) + elapsedHrsToday; const mAvgSpotOre = mTotalHrs > 0 ? ((mClosedVals.reduce((a, b) => a + b, 0) * 24) + (elapsedSpotToday * elapsedHrsToday)) / mTotalHrs : (mData.spotCount > 0 ? mData.spotSumOre / mData.spotCount : elapsedSpotToday);
const myMonthOre = mKwh > 0 ? (mTibberVarKr * 100) / mKwh : myDayOre;
const monthWithoutQuarterKr = (mKwh * (mAvgSpotOre + fixedMarkupIncVat)) / 100;
const monthSavedKr = mTibberVarKr - monthWithoutQuarterKr;
const dayOfMonthNow = Math.max(1, Number(dayKey.slice(8, 10))); const hourOfDayNow = Number(qKey.slice(11, 13)) + (Number(qKey.slice(14, 16)) / 60); const monthProgress = Math.min(1, Math.max(0, (((dayOfMonthNow - 1) * 24) + hourOfDayNow) / (daysInCurrMonth * 24))); const monthGridTotalKr = mGridVarSumKr + ((Number(settings.offset_month_kwh || 0) * gridVarRateIncVat) / 100) + ((gridFixedMonthKr + monthPowerFeeKr) * monthProgress); const monthTotalKr = mTibberVarKr + (tibberFixedMonthKr * monthProgress) + monthGridTotalKr;
const yData = this.history.years[yearKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
const yBaseKwh = yData.closedKwh !== undefined ? yData.closedKwh : yData.kwh;
const yBaseTibberKr = yData.closedTibberKr !== undefined ? yData.closedTibberKr : yData.tibberKr;
const yBaseGridVarKr = yData.closedGridVarKr !== undefined ? yData.closedGridVarKr : yData.gridVarKr;
const yKwh = yBaseKwh + dData.kwh + Number(settings.offset_year_kwh || 0);
const yTibberVarKr = yBaseTibberKr + dData.tibberKr + Number(settings.offset_year_tibber_kr || 0);
const yGridVarSumKr = yBaseGridVarKr + dData.gridVarKr;
const yClosedVals = Object.entries(this.history.dailyAvgSpot).filter(([k]) => k.startsWith(yearKey) && k < dayKey).map(([, v]) => v); const yTotalHrs = (yClosedVals.length * 24) + elapsedHrsToday; const yAvgSpotOre = yTotalHrs > 0 ? ((yClosedVals.reduce((a, b) => a + b, 0) * 24) + (elapsedSpotToday * elapsedHrsToday)) / yTotalHrs : (yData.spotCount > 0 ? yData.spotSumOre / yData.spotCount : mAvgSpotOre);
const myYearOre = yKwh > 0 ? (yTibberVarKr * 100) / yKwh : myMonthOre;
const yearWithoutQuarterKr = (yKwh * (yAvgSpotOre + fixedMarkupIncVat)) / 100;
const yearSavedKr = yTibberVarKr - yearWithoutQuarterKr;
const monthsElapsed = Number(monthKey.slice(5, 7));
let yearPowerFeeTotalKr = 0;
if (powerTariffEnabled) {
for (let m = 1; m <= monthsElapsed; m++) {
const mStr = yearKey + '-' + String(m).padStart(2, '0');
const peak = mStr === monthKey ? monthPeakKw : this.getMonthlyPowerPeakKw(mStr, cfg.nightDiscount, cfg.topDays);
yearPowerFeeTotalKr += peak * powerFeeKrPerKwIncVat;
}
}
const completedMonths = Math.max(0, monthsElapsed - 1); const yearFixedMult = completedMonths + monthProgress; const yearGridTotalKr = yGridVarSumKr + ((Number(settings.offset_year_kwh || 0) * gridVarRateIncVat) / 100) + (gridFixedMonthKr * yearFixedMult) + yearPowerFeeTotalKr; const yearTotalKr = yTibberVarKr + (tibberFixedMonthKr * yearFixedMult) + yearGridTotalKr;
const round2 = v => Math.round(v * 100) / 100;
await this.setCapabilityValue('measure_price_now', round2(spotNowOre + fixedMarkupIncVat));
await this.setCapabilityValue('measure_price_avg_day', round2(dayAvgSpotOre + fixedMarkupIncVat));
await this.setCapabilityValue('measure_price_my_day', round2(myDayOre));
await this.setCapabilityValue('measure_price_my_month', round2(myMonthOre));
await this.setCapabilityValue('measure_price_my_year', round2(myYearOre));
await this.setCapabilityValue('meter_kwh_day', round2(dData.kwh));
await this.setCapabilityValue('meter_kwh_month', round2(mKwh));
await this.setCapabilityValue('meter_kwh_year', round2(yKwh));
await this.setCapabilityValue('meter_cost_tibber_day', round2(dData.tibberKr));
await this.setCapabilityValue('meter_cost_tibber_month', round2(mTibberVarKr + (tibberFixedMonthKr * monthProgress)));
await this.setCapabilityValue('meter_cost_tibber_year', round2(yTibberVarKr + (tibberFixedMonthKr * yearFixedMult)));
await this.setCapabilityValue('meter_cost_saved_day', round2(daySavedKr));
await this.setCapabilityValue('meter_cost_saved_month', round2(monthSavedKr));
await this.setCapabilityValue('meter_cost_saved_year', round2(yearSavedKr));
await this.setCapabilityValue('meter_cost_total_day', round2(dayTotalKr));
await this.setCapabilityValue('meter_cost_total_month', round2(monthTotalKr));
await this.setCapabilityValue('meter_cost_total_year', round2(yearTotalKr));
if (this.hasCapability('measure_peak_kw_month')) {
await this.setCapabilityValue('measure_peak_kw_month', round2(monthPeakKw));
}
const marketMonthAvgIncVat = mAvgSpotOre + fixedMarkupIncVat;
const elapsedHours = Math.max(0.25, ((dayOfMonthNow - 1) * 24) + hourOfDayNow);
const totalMonthHours = daysInCurrMonth * 24;
const remHours = Math.max(0, totalMonthHours - elapsedHours);
const monthVarSoFarKr = mTibberVarKr + mGridVarSumKr + ((Number(settings.offset_month_kwh || 0) * gridVarRateIncVat) / 100);
const recent7Days = Object.entries(this.history.days || {}).filter(([k, v]) => k < dayKey && v && v.kwh > 0).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
const avgKwhPerHr7d = recent7Days.length > 0 ? (recent7Days.reduce((acc, [, v]) => acc + v.kwh, 0) / (recent7Days.length * 24)) : (mKwh / elapsedHours);
const monthWeight = Math.min(1, elapsedHours / (7 * 24));
const blendedKwhPerHr = (monthWeight * (mKwh / elapsedHours)) + ((1 - monthWeight) * avgKwhPerHr7d);
const remTodayQ = dayPrices.filter(p => p.key > qKey);
const knownFutureHrs = Math.min(remHours, remTodayQ.length * 0.25);
const knownFutureSpotIncVat = remTodayQ.length > 0 ? (remTodayQ.reduce((a, b) => a + b.ore, 0) / remTodayQ.length) * vatMult : spotNowOre;
const smartMyRateOre = mKwh >= 10 ? myMonthOre : ((knownFutureSpotIncVat + fixedMarkupIncVat) * 0.92);
const knownFutureKr = (blendedKwhPerHr * knownFutureHrs * (knownFutureSpotIncVat + fixedMarkupIncVat + gridVarRateIncVat)) / 100;
const restMonthHrs = Math.max(0, remHours - knownFutureHrs);
const restMonthKr = (blendedKwhPerHr * restMonthHrs * (smartMyRateOre + gridVarRateIncVat)) / 100;
const estMonthTotalKr = monthVarSoFarKr + knownFutureKr + restMonthKr + tibberFixedMonthKr + gridFixedMonthKr + monthPowerFeeKr;
let priceLevelLabel = 'Normal';
let minRemOre = spotNowOre + fixedMarkupIncVat;
if (dayPrices.length > 0) {
const sortedDay = dayPrices.map(p => p.ore).sort((a, b) => a - b);
const q25 = sortedDay[Math.floor(sortedDay.length * 0.25)];
const q75 = sortedDay[Math.floor(sortedDay.length * 0.75)];
const q85 = sortedDay[Math.floor(sortedDay.length * 0.85)];
const rawNow = this.getSpotOreForQuarter(qKey);
if (rawNow <= q25) priceLevelLabel = 'Låg (Billigast 25%)';
else if (rawNow >= q85) priceLevelLabel = 'Pristopp (Dyrast 15%)';
else if (rawNow >= q75) priceLevelLabel = 'Hög';
const remPrices = dayPrices.filter(p => p.key >= qKey).map(p => (p.ore * vatMult) + fixedMarkupIncVat);
if (remPrices.length > 0) {
minRemOre = Math.min(...remPrices);
}
}
const marketYearAvgIncVat = yAvgSpotOre + fixedMarkupIncVat;
if (this.hasCapability('measure_price_avg_year')) {
await this.setCapabilityValue('measure_price_avg_year', round2(marketYearAvgIncVat));
}
if (this.hasCapability('measure_price_avg_month')) {
await this.setCapabilityValue('measure_price_avg_month', round2(marketMonthAvgIncVat));
}
if (this.hasCapability('meter_cost_est_month')) {
await this.setCapabilityValue('meter_cost_est_month', Math.round(estMonthTotalKr));
}
if (this.hasCapability('measure_price_level')) {
await this.setCapabilityValue('measure_price_level', priceLevelLabel);
}
if (this.hasCapability('measure_price_min_rem')) {
await this.setCapabilityValue('measure_price_min_rem', round2(minRemOre));
}
}
async triggerDailySummary() {
this.homey.flow.getTriggerCard('day_summarized').trigger({
kwh_day: this.getCapabilityValue('meter_kwh_day') || 0,
tibber_cost: this.getCapabilityValue('meter_cost_tibber_day') || 0,
total_cost: this.getCapabilityValue('meter_cost_total_day') || 0,
saved_kr: this.getCapabilityValue('meter_cost_saved_day') || 0,
my_avg_ore: this.getCapabilityValue('measure_price_my_day') || 0
}).catch(this.error);
}
registerFlowCards() {
this.homey.flow.getActionCard('update_meter_kwh').registerRunListener(async (args) => {
if (typeof args.kwh === 'number' && !Number.isNaN(args.kwh)) {
this.latestLiveKwh = args.kwh;
if (this.history.lastMeterKwh === null) {
this.history.lastMeterKwh = args.kwh;
this.history.lastQuarterKey = this.getQuarterKey(new Date());
await this.setStoreValue('history', this.history);
}
await this.recalculateCapabilities();
}
});
this.homey.flow.getConditionCard('is_cheaper_than_avg').registerRunListener(async (args) => {
const nowOre = this.getCapabilityValue('measure_price_now') || 0;
const avgOre = this.getCapabilityValue('measure_price_avg_day') || 1;
const threshold = avgOre * (1 - (args.percent / 100));
return nowOre <= threshold;
});
this.homey.flow.getConditionCard('is_cheapest_window').registerRunListener(async (args) => {
const now = new Date();
const dayKey = this.getLocalDateStr(now);
const qKey = this.getQuarterKey(now);
const list = this.priceCache[dayKey];
if (!Array.isArray(list) || list.length === 0) return false;
const windowSize = Math.min(list.length, Math.max(1, Math.round(args.hours * 4)));
let bestSum = Infinity;
let bestStartIdx = 0;
for (let i = 0; i <= list.length - windowSize; i++) {
let sum = 0;
for (let j = 0; j < windowSize; j++) sum += list[i + j].ore;
if (sum < bestSum) {
bestSum = sum;
bestStartIdx = i;
}
}
const currIdx = list.findIndex(x => x.key === qKey);
return currIdx >= bestStartIdx && currIdx < bestStartIdx + windowSize;
});
this.homey.flow.getActionCard('force_fetch_prices').registerRunListener(async () => {
this.priceCache = {};
await this.ensurePricesLoaded();
await this.recalculateCapabilities();
});
}
getDashboardData() {
const now = new Date();
const todayKey = this.getLocalDateStr(now);
const currMonthKey = todayKey.slice(0, 7);
const yearKey = todayKey.slice(0, 4);
const settings = this.getSettings();
const cfg = this.getActiveTariffConfig();
const vatMult = cfg.vatMult;
const fixedMarkupIncVat = cfg.retailVarExVatOre * vatMult;
const tibberFixedMonthKr = cfg.retailFixedExVatKr * vatMult;
const gridFixedMonthKr = cfg.gridFixedExVatKr * vatMult;
const dData = this.history.days[todayKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
const monthNames = new Array('Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec');
const monthlyChart = monthNames.map((label, idx) => {
const mKey = yearKey + '-' + String(idx + 1).padStart(2, '0');
const m = this.history.months[mKey];
const isCurr = mKey === currMonthKey;
const mKwh = (m ? (m.closedKwh ?? m.kwh ?? 0) : 0) + (isCurr ? dData.kwh : 0);
const mTib = (m ? (m.closedTibberKr ?? m.tibberKr ?? 0) : 0) + (isCurr ? dData.tibberKr : 0);
const mGrid = (m ? (m.closedGridVarKr ?? m.gridVarKr ?? 0) : 0) + (isCurr ? dData.gridVarKr : 0);
if (mKwh <= 0 && !m) {
return { label, kwh: 0, tibberActual: 0, tibberAvgCost: 0, totalActual: 0, totalAvgCost: 0 };
}
const mDayVals = Object.entries(this.history.dailyAvgSpot || {}).filter(([k]) => k.startsWith(mKey)).map(([, v]) => v);
const avgSpot = mDayVals.length > 0
? (mDayVals.reduce((a, b) => a + b, 0) / mDayVals.length)
: (m && m.spotCount > 0 ? m.spotSumOre / m.spotCount : 0);
const tibberAvgCost = ((mKwh * (avgSpot + fixedMarkupIncVat)) / 100) + tibberFixedMonthKr;
const tibberActual = mTib + tibberFixedMonthKr;
const gridTotal = mGrid + gridFixedMonthKr;
return {
label,
kwh: Math.round(mKwh * 10) / 10,
tibberActual: Math.round(tibberActual),
tibberAvgCost: Math.round(tibberAvgCost),
totalActual: Math.round(tibberActual + gridTotal),
totalAvgCost: Math.round(tibberAvgCost + gridTotal)
};
});
return {
ready: true,
area: settings.price_area || 'SE3',
day: {
spotNow: this.getCapabilityValue('measure_price_now'),
marketAvg: this.getCapabilityValue('measure_price_avg_day'),
myAvg: this.getCapabilityValue('measure_price_my_day'),
kwh: this.getCapabilityValue('meter_kwh_day'),
tibberCost: this.getCapabilityValue('meter_cost_tibber_day'),
totalCost: this.getCapabilityValue('meter_cost_total_day'),
saved: this.getCapabilityValue('meter_cost_saved_day')
},
month: {
myAvg: this.getCapabilityValue('measure_price_my_month'),
kwh: this.getCapabilityValue('meter_kwh_month'),
tibberCost: this.getCapabilityValue('meter_cost_tibber_month'),
totalCost: this.getCapabilityValue('meter_cost_total_month'),
saved: this.getCapabilityValue('meter_cost_saved_month')
},
year: {
myAvg: this.getCapabilityValue('measure_price_my_year'),
kwh: this.getCapabilityValue('meter_kwh_year'),
tibberCost: this.getCapabilityValue('meter_cost_tibber_year'),
totalCost: this.getCapabilityValue('meter_cost_total_year'),
saved: this.getCapabilityValue('meter_cost_saved_year')
},
monthlyChart
};
}

   onUninit() {
    if (this.tariffInterval) this.homey.clearInterval(this.tariffInterval);
    if (this.tibberSyncInterval) this.homey.clearInterval(this.tibberSyncInterval);
    if (this.tibberHourlyTimeout) this.homey.clearTimeout(this.tibberHourlyTimeout);
    if (this.tibberHourlyInterval) this.homey.clearInterval(this.tibberHourlyInterval);
    if (this.quarterInterval) this.homey.clearInterval(this.quarterInterval);
    if (this.liveWattInterval) this.homey.clearInterval(this.liveWattInterval);
  }

  onDeleted() {
    this.onUninit();
  }
}

module.exports = ElmatareDevice;
