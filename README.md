# Elpris TunedByAGs

Oberoende Homey-app som beräknar elkostnad, elnätsavgifter, snittpris och faktisk besparing kvart för kvart i realtid för Sverige (**SE1–SE4**).

## Funktioner
* **Realtidsberäkning kvart för kvart:** Följ aktuellt kvartspris, marknadens dygnssnitt och ditt eget förbrukningsviktade snittpris (inkl. elhandelspåslag och 25 % moms).
* **Komplett kostnadsbild:** Se både din rena elhandelskostnad (t.ex. Tibber) och din totala elkostnad inklusive elnätsöverföring, energiskatt, säkringsavgift och moms per dag, månad och år.
* **Diff mot snitt (kr):** Visar direkt om din förbrukningsprofil ligger under (`- kr`) eller över (`+ kr`) periodens genomsnittspris.
* **Självläkande historik & CSV-import:** Hämtar automatiskt historik och läker eventuella Wi-Fi-bortfall via din personliga Tibber API-token eller via CSV-import i appinställningarna.
* **Smarta Flow-kort:** Trigga flöden vid ny kvart, dygnssummering eller när priset är inom dygnets billigaste timmar / X % under snittpriset.

## Kom igång
1. Ha den officiella **Tibber-appen** installerad i Homey med en aktiv **Tibber Pulse** (och/eller en personlig Tibber API-token).
2. Lägg till enheten **Elpris & E.ON Elmätare** under *Enheter -> + -> Ny enhet -> Elpris TunedByAGs*.
3. Öppna enhetens **Avancerade inställningar** och ställ in ditt **elområde (SE1–SE4)**, **säkringsstorlek**, **elnätsöverföring**, **energiskatt** samt ditt **elhandelspåslag**.
4. *(Valfritt)* Klistra in din personliga **Tibber API-token** (från `tibber.com`) för automatisk historikimport och självläkande synk vid Wi-Fi-avbrott, eller importera en kvarts-CSV under *Mer -> Appar -> Elpris TunedByAGs -> Inställningar*.


## Effekttariff / Effektavgift (Valfritt – för elnätsbolag med kW-toppar)
Har ditt elnätsbolag effekttariff (t.ex. Ellevio, Vattenfall eller Göteborg Energi)?
1. Öppna enhetens **Avancerade inställningar** och scrolla ner till **Effekttariff / Effektavgift (kr/kW)**.
2. Bocka i **Aktivera effekttariff (kr/kW)**.
3. Ange ditt bolags **effektavgift (kr/kW exkl. moms)**, hur många **dygnstoppar som snittas** (standard `3` olika dagar) samt om **50 % nattvikt (kl. 22:00–06:00)** gäller.
4. Appen beräknar automatiskt månadens timmedeleffekt-toppar (**Effekttopp månad (snitt) i kW**) och bakar in effektavgiften i din totala elkostnad.

## Disclaimer
Detta är en oberoende tredjepartsapp utvecklad av TunedByAGs och är inte affilierad med eller sponsrad av Tibber AB eller E.ON Sverige AB.
