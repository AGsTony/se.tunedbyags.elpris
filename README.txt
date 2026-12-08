Elpris TunedByAGs tracks your electricity usage quarter by quarter in real time across Sweden (SE1-SE4). It combines Nord Pool 15-minute spot prices with Tibber Pulse and your grid operator tariffs. All prices and costs include 25% VAT, markups, and fees.

GET STARTED (3 STEPS)

1. Have the official Tibber app installed in Homey with your Tibber Pulse.

2. Go to Devices -> "+" -> New Device -> Elpris TunedByAGs -> choose meter, bidding area, and grid operator.

3. Open Apps -> Elpris TunedByAGs -> Configure App, get your key at https://developer.tibber.com/settings/accesstoken, and press "Save token & Sync now" for automatic markup, history, and Wi-Fi gap healing.

ALL SENSORS (SWEDISH A-Ö ORDER)

1. Diff vs avg today (SEK) - Difference between variable retail cost today and unweighted daily average. Minus (- SEK) = cheaper than average.

2. Diff vs avg month (SEK) - Same difference month-to-date.

3. Diff vs avg year (SEK) - Same difference year-to-date.

4. Current power (Pulse) (W) - Live power from Tibber Pulse, updated every 5 seconds.

5. Monthly power peak avg (kW) - Average of the highest hourly peaks on different days this month (default 3 days; 50% night weight if enabled).

6. Retail cost today (SEK) - Variable retail cost today quarter by quarter, incl. markup and 25% VAT.

7. Retail cost month (SEK) - Month-to-date variable retail cost plus fixed monthly fee, incl. 25% VAT.

8. Retail cost year (SEK) - Year-to-date variable retail cost plus fixed monthly fees for elapsed months, incl. 25% VAT.

9. Consumption today (kWh) - Energy used from 00:00 to now.

10. Consumption month (kWh) - Energy used from the 1st of the month to now.

11. Consumption year (kWh) - Energy used from Jan 1 to now.

12. Lowest price left today (öre/kWh) - Lowest remaining 15-minute price until 24:00, incl. markup and 25% VAT.

13. Market avg today (öre/kWh) - Unweighted average of today's 96 quarters, incl. markup and 25% VAT.

14. Market avg month (öre/kWh) - Unweighted month-to-date average, incl. markup and 25% VAT.

15. Market avg year (öre/kWh) - Unweighted year-to-date average, incl. markup and 25% VAT.

16. My avg price today (öre/kWh) - Consumption-weighted variable retail price today.

17. My avg price month (öre/kWh) - Consumption-weighted variable retail price month-to-date, excl. fixed fee.

18. My avg price year (öre/kWh) - Consumption-weighted variable retail price year-to-date, excl. fixed fees.

19. Price level now - Classifies the current quarter: Low (cheapest 25%), Normal, High, or Peak (priciest 15%).

20. Estimated monthly total (SEK) - Projected full-month total incl. grid from daily variable average so far plus fixed fees.

21. Spot price now (öre/kWh) - Current 15-minute retail price, incl. markup and 25% VAT.

22. Total incl. grid today (SEK) - Retail cost today plus transfer, energy tax, daily share of fixed fees, and optional peak fee, incl. 25% VAT.

23. Total incl. grid month (SEK) - Retail cost month plus grid transfer, energy tax, fixed grid fee, and optional peak fee, incl. 25% VAT.

24. Total incl. grid year (SEK) - Retail cost year plus grid transfer, energy tax, fixed grid fees, and optional peak fee, incl. 25% VAT.

Note: Unofficial third-party app by TunedByAGs. Not affiliated with Tibber AB, E.ON, Vattenfall, or Ellevio.
