# Elpris TunedByAGs

Elpris TunedByAGs är byggd för dig i Sverige (SE1-SE4) som har kvartsprisavtal (15-minuterspris) — och för dig som vill se svart på vitt vad du tjänar eller förlorar jämfört med ett rakt månads- eller snittpris.

Appen kombinerar Nord Pools 15-minuterspriser med realtidsdata från Tibber Pulse, officiell timhistorik från Tibbers API och ditt elnätsbolags tariffer. Alla priser och kostnader visas inklusive 25 % moms, påslag och avgifter.

KVARTSPRIS VS. MÅNADSPRIS / RAKT SNITTPRIS

Med kvartspris betalar du det exakta priset under varje 15-minutersperiod då elen används. Med ett rakt månads- eller snittpris betalar du i stället periodens oviktade medelpris för varje kWh, oavsett när på dygnet du förbrukar.

Appen jämför löpande din verkliga kvartspriskostnad (Mitt snittpris) mot periodens raka medelpris (Marknadens snitt) och visar skillnaden i kronor under Diff mot snitt idag, månad och år. Minustecken (- kr) betyder att ditt kvartspris och din styrning har varit billigare än det raka snittpriset; plustecken (+ kr) betyder att förbrukningen legat tyngre på dyrare timmar.

KOM IGÅNG (3 STEG)

1. Ha den officiella Tibber-appen installerad i Homey med din Tibber Pulse.

2. Gå till Enheter -> "+" -> Ny enhet -> Elpris TunedByAGs -> välj elmätare, elområde (SE1-SE4) och elnätsbolag.

3. Gå till Appar -> Elpris TunedByAGs -> Konfigurera app. Hämta din personliga nyckel på https://developer.tibber.com/settings/accesstoken (använd privat fönster om du byter mellan flera Tibber-konton), välj 365 dagar och tryck "Spara token & Synka nu". Vänta ca 20 sekunder innan du öppnar enheten så hinner helårshistorik, påslag och effekttoppar läsas in.

SÅ RÄKNAS FÖRBRUKNINGEN

Mellan Tibbers stängda timrapporter visar appen mjuk realtidsförbrukning från Tibber Pulse (elmätarens räkneverk plus begränsad effektutjämning). Så fort Tibbers API stänger en timme ersätts den stängda delen automatiskt av officiell rapporterad förbrukning, medan pågående timme fortsätter ticka live utan tapp.

ALLA 24 SENSORER (A-Ö)

1. Diff mot snitt idag (kr) - Skillnaden mellan din verkliga rörliga elhandelskostnad idag (kvartspris) och vad samma antal kWh hade kostat till dagens raka medelpris (månads-/snittprismodell). Negativt värde (- kr) = billigare med kvartspris.

2. Diff mot snitt månad (kr) - Motsvarande jämförelse ackumulerad från den 1:a i månaden till nu. Visar direkt om kvartspriset slår ett rakt månadspris hittills denna månad.

3. Diff mot snitt år (kr) - Motsvarande jämförelse ackumulerad från 1 januari till nu. Eftersom vintermånader normalt har både högre förbrukning och högre elpris kan årsdiffen bli positiv även om du styr smart enskilda dagar.

4. Effekt just nu (Pulse) (W) - Aktuell effekt i watt från Tibber Pulse, uppdaterad var 5:e sekund för styrning av Flows och lastbalansering.

5. Effekttopp månad (snitt) (kW) - Medelvärdet av månadens högsta avslutade timtoppar på olika dagar (standard 3 dagar; 50 % nattvikt om valt i enhetsinställningarna). Pågående ofullständig timme räknas inte in förrän den är klar.

6. Elhandel idag (kr) - Rörlig elhandelskostnad idag räknad kvart för kvart, inklusive påslag och 25 % moms (exkl. fast månadsavgift och elnät).

7. Elhandel månad (kr) - Månadens rörliga elhandelskostnad plus elhandlarens fasta månadsavgift, inklusive 25 % moms.

8. Elhandel år (kr) - Årets rörliga elhandelskostnad plus elhandlarens fasta månadsavgifter för passerade månader, inklusive 25 % moms.

9. Förbrukning idag (kWh) - Köpt el från kl. 00:00 till nu. Sömlös kombination av Tibbers stängda timmar och realtidsmätning från Tibber Pulse.

10. Förbrukning månad (kWh) - Ackumulerad köpt el från den 1:a i månaden till nu.

11. Förbrukning år (kWh) - Ackumulerad köpt el från 1 januari till nu (hämtas minst 365 dagar bakåt via strömmande synk från Tibbers API).

12. Lägsta pris kvar idag (öre/kWh) - Det lägsta återstående 15-minuterspriset från nuvarande kvart fram till kl. 24:00, inklusive påslag och 25 % moms. Bra för att planera elbilsladdning, disk eller tvätt.

13. Marknadens snitt idag (öre/kWh) - Rakt (oviktat) medelvärde av dygnets alla 96 kvartspriser, inklusive påslag och 25 % moms. Fungerar som referens mot ett rakt snittpris.

14. Marknadens snitt månad (öre/kWh) - Rakt (oviktat) medelpris hittills denna månad baserat på dygnens raka medelpriser, inklusive påslag och 25 % moms (motsvarar ett rakt rörligt månadspris).

15. Marknadens snitt år (öre/kWh) - Rakt (oviktat) medelpris hittills i år baserat på dygnens raka medelpriser, inklusive påslag och 25 % moms.

16. Mitt snittpris idag (öre/kWh) - Ditt förbrukningsviktade rörliga kvartspris idag (Elhandel idag delat med Förbrukning idag), inklusive påslag och 25 % moms.

17. Mitt snittpris månad (öre/kWh) - Ditt förbrukningsviktade rörliga kvartspris hittills denna månad, exklusive fast månadsavgift.

18. Mitt snittpris år (öre/kWh) - Ditt förbrukningsviktade rörliga kvartspris hittills i år, exklusive fasta månadsavgifter.

19. Prisnivå just nu - Klassar pågående 15-minuterskvart mot dagens priser: Låg (billigaste 25 %), Normal, Hög eller Pristopp (dyraste 15 %). Enkel att använda som villkor i Homey Flows.

20. Prognos månad totalt (kr) - Beräknad slutkostnad för hela månaden inklusive elhandel, elnät, energiskatt, effekttariff och fasta avgifter, skalad efter antal förflutna timmar hittills i månaden.

21. Spotpris nu (öre/kWh) - Pågående 15-minuterskvarts elhandelspris inklusive påslag och 25 % moms.

22. Total inkl. Elnät idag (kr) - Elhandel idag plus rörlig nätöverföring, energiskatt, dagsandel av fasta avgifter och eventuell effekttariff, inklusive 25 % moms.

23. Total inkl. Elnät månad (kr) - Elhandel månad plus månadens nätöverföring, energiskatt, fast nätavgift och eventuell effekttariff, inklusive 25 % moms.

24. Total inkl. Elnät år (kr) - Elhandel år plus årets nätöverföring, energiskatt, fasta nätavgifter och eventuell effekttariff, inklusive 25 % moms.

OBS: Elnätsbolagens tariffer är schabloner och kan avvika lokalt mellan nätområden. Oberoende tredjepartsapp av TunedByAGs — ej affilierad med Tibber AB, E.ON, Vattenfall eller Ellevio.
