# Elpris TunedByAGs

Elpris TunedByAGs följer din elförbrukning kvart för kvart i realtid i Sverige (SE1-SE4). Appen kombinerar Nord Pools kvartspriser med Tibber Pulse och ditt elnätsbolags tariffer. Alla priser och kostnader visas inklusive 25 % moms, påslag och avgifter.

KOM IGÅNG (3 STEG)

1. Ha den officiella Tibber-appen installerad i Homey med din Tibber Pulse.

2. Gå till Enheter -> "+" -> Ny enhet -> Elpris TunedByAGs -> välj mätare, elområde och elnätsbolag.

3. Gå till Appar -> Elpris TunedByAGs -> Konfigurera app, hämta din nyckel på https://developer.tibber.com/settings/accesstoken och tryck "Spara token & Synka nu" för automatiskt påslag, historik och läkning vid Wi-Fi-avbrott.

ALLA SENSORER (A-Ö)

1. Diff mot snitt idag (kr) - Skillnad mellan rörlig elhandelskostnad idag och vad samma kWh kostat till dagens raka snittpris. Minustecken (- kr) = billigare än snittet.

2. Diff mot snitt månad (kr) - Samma skillnad ackumulerat från den 1:a i månaden till nu.

3. Diff mot snitt år (kr) - Samma skillnad ackumulerat från 1 januari till nu.

4. Effekt just nu (Pulse) (W) - Realtidseffekt från Tibber Pulse, uppdateras var 5:e sekund.

5. Effekttopp månad (snitt) (kW) - Snitt av månadens högsta timtoppar på olika dagar (standard 3 dagar; 50 % nattvikt om valt).

6. Elhandel idag (kr) - Rörlig elhandelskostnad idag kvart för kvart, inkl. påslag och 25 % moms.

7. Elhandel månad (kr) - Månadens rörliga elhandelskostnad plus fast månadsavgift, inkl. 25 % moms.

8. Elhandel år (kr) - Årets rörliga elhandelskostnad plus fast månadsavgift för passerade månader, inkl. 25 % moms.

9. Förbrukning idag (kWh) - Förbrukad el från kl. 00:00 till nu.

10. Förbrukning månad (kWh) - Förbrukad el från den 1:a i månaden till nu.

11. Förbrukning år (kWh) - Förbrukad el från 1 januari till nu.

12. Lägsta pris kvar idag (öre/kWh) - Lägsta återstående kvartspris till kl. 24:00, inkl. påslag och 25 % moms.

13. Marknadens snitt idag (öre/kWh) - Rakt medelvärde av dygnets 96 kvartspriser, inkl. påslag och 25 % moms.

14. Marknadens snitt månad (öre/kWh) - Rakt medelspotpris från den 1:a i månaden till nu, inkl. påslag och 25 % moms.

15. Marknadens snitt år (öre/kWh) - Rakt medelspotpris för året, inkl. påslag och 25 % moms.

16. Mitt snittpris idag (öre/kWh) - Förbrukningsviktat rörligt elhandelspris idag.

17. Mitt snittpris månad (öre/kWh) - Förbrukningsviktat rörligt elhandelspris hittills denna månad, exkl. fast månadsavgift.

18. Mitt snittpris år (öre/kWh) - Förbrukningsviktat rörligt elhandelspris hittills i år, exkl. fasta månadsavgifter.

19. Prisnivå just nu - Klassar pågående kvart mot dagens priser: Låg (billigast 25 %), Normal, Hög eller Pristopp (dyrast 15 %).

20. Prognos månad totalt (kr) - Beräknad slutkostnad inkl. elnät för hela månaden utifrån rörligt snitt per dag hittills plus fasta avgifter.

21. Spotpris nu (öre/kWh) - Pågående 15-minuterskvarts elhandelspris, inkl. påslag och 25 % moms.

22. Total inkl. Elnät idag (kr) - Elhandel idag plus överföring, energiskatt, dagsandel av fasta avgifter och eventuell effekttariff, inkl. 25 % moms.

23. Total inkl. Elnät månad (kr) - Elhandel månad plus månadens nätöverföring, energiskatt, fast nätavgift och eventuell effekttariff, inkl. 25 % moms.

24. Total inkl. Elnät år (kr) - Elhandel år plus årets nätöverföring, energiskatt, fasta nätavgifter och eventuell effekttariff, inkl. 25 % moms.

OBS: Oberoende tredjepartsapp av TunedByAGs. Ej affilierad med Tibber AB, E.ON, Vattenfall eller Ellevio.
