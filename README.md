# Elpris TunedByAGs

Oberoende Homey-app som beräknar elkostnad, elnätsavgifter, snittpris och faktisk besparing kvart för kvart i realtid för Sverige (**SE1–SE4**).

## Vad är appen till för?
Appen kombinerar Nord Pools **kvartspriser (SE1–SE4)** med din realtidsförbrukning från **Tibber Pulse** och ditt elnätsbolags tariffer. Du ser direkt vad elen kostar just nu, vad ditt eget förbrukningsviktade snittpris blir och om du kommer billigare (`- kr`) eller dyrare (`+ kr`) undan än periodens raka snittpris.

## Kom igång (Steg för steg)
1. **Installera Tibber Pulse:** Ha den officiella **Tibber-appen** installerad i Homey med din **Tibber Pulse** tillagd.
2. **Lägg till enheten:** Gå till *Enheter -> + -> Ny enhet -> Elpris TunedByAGs -> Elpris & E.ON Elmätare*.
3. **Välj elmätare & fyll i Tibber API-token (rekommenderas):**
   * I parningsguiden väljer du din Tibber Pulse och anger ditt elområde (`SE1–SE4`).
   * **Rekommenderas för bästa synk:** Hämta din personliga token på `tibber.com` (*Logga in -> Settings -> Access Token -> Create Token*) och klistra in den. Då hämtas hela din års-/månadshistorik automatiskt och eventuella Wi-Fi-bortfall läks i efterhand.
4. **Anpassa elnät & elhandel:** Under enhetens *Avancerade inställningar* kan du finjustera säkringsstorlek, elnätsöverföring, energiskatt, elhandelspåslag samt aktivera **Effekttariff (kr/kW)** om ditt elnätsbolag använder effekttoppar.

## Förklaring av sensorerna
* **Effekt just nu (W):** Realtidseffekt från Tibber Pulse (uppdateras var 5:e sekund).
* **Förbrukning idag / månad / år (kWh):** Ackumulerad elförbrukning för innevarande dygn, månad och kalenderår.
* **Spotpris nu (öre/kWh):** Aktuellt kvartspris inklusive elhandelspåslag och 25 % moms.
* **Marknadens snitt idag (öre/kWh):** Dygnets raka genomsnittspris (alla 96 kvartar) inklusive påslag och moms.
* **Mitt snittpris idag / månad / år (öre/kWh):** Ditt förbrukningsviktade snittpris baserat på när på dygnet du förbrukat elen.
* **Tibber idag / månad / år (kr):** Elhandelskostnad inkl. påslag, moms och fast månadsavgift (på månad & år).
* **Total inkl. E.ON idag / månad / år (kr):** Komplett elkostnad inkl. elhandel, elnätsöverföring, energiskatt, fast nätavgift, eventuell effekttariff och moms.
* **Diff mot snitt idag / månad / år (kr):** Visar skillnaden mot periodens raka snittpris. **Minustecken (`- kr`) = du har sparat pengar** jämfört med snittet; **plustecken (`+ kr`) = dyrare än snittet**.
* **Effekttopp månad (snitt i kW):** Snittet av månadens 3 högsta timtoppar på olika dagar.

## Disclaimer
Detta är en oberoende tredjepartsapp utvecklad av TunedByAGs och är inte affilierad med eller sponsrad av Tibber AB eller E.ON Sverige AB.

