Elpris TunedByAGs is built for households in Sweden (SE1-SE4) on a 15-minute quarter-hour electricity contract — and for anyone who wants to see how quarter-hour pricing compares against a flat monthly or unweighted average price.

The app combines Nord Pool 15-minute prices with live readings from Tibber Pulse, official hourly history from the Tibber API, and Swedish grid operator tariffs. All prices and costs include 25% VAT, markups, and fees.

QUARTER-HOUR VS. MONTHLY / FLAT AVERAGE PRICING

With quarter-hour pricing you pay the exact price for each 15-minute slot when electricity is used. With a flat monthly average contract you instead pay the unweighted average price for every kWh regardless of time of day.

The app continuously compares your consumption-weighted price (My avg price) against the unweighted market average (Market avg) and reports the difference in SEK under Diff vs avg today, month, and year. A minus sign (- SEK) means quarter-hour pricing and load shifting saved money compared to the flat average.

GET STARTED (3 STEPS)

1. Have the official Tibber app installed in Homey with your Tibber Pulse.

2. Go to Devices -> "+" -> New Device -> Elpris TunedByAGs -> select your meter, bidding area (SE1-SE4), and grid operator.

3. Open Apps -> Elpris TunedByAGs -> Configure App. Get your personal token at https://developer.tibber.com/settings/accesstoken (use a private browser window if switching between multiple Tibber accounts), choose 365 days, and press "Save token & Sync now". Wait about 20 seconds before opening the device so full-year history, markup, and peak hours finish loading.

HOW CONSUMPTION IS TRACKED

Between closed Tibber hourly reports, the app tracks smooth live usage from Tibber Pulse (cumulative meter counter with capped power interpolation). Once Tibber closes an hour, the closed portion is replaced with official reported usage while the ongoing hour keeps updating live.

ALL 24 SENSORS (SWEDISH A-Ö ORDER)

1. Diff vs avg today (SEK) - Difference between your variable quarter-hour retail cost today and the same kWh priced at today's unweighted average. Negative (- SEK) = cheaper than flat average.

2. Diff vs avg month (SEK) - Same comparison month-to-date, showing whether quarter-hour pricing beats a flat monthly average so far.

3. Diff vs avg year (SEK) - Same comparison year-to-date. Because winter usage is typically higher when spot prices peak, the yearly diff can be positive even when daily shifting saves money.

4. Current power (Pulse) (W) - Live power in watts from Tibber Pulse, updated every 5 seconds for Flows and load control.

5. Monthly power peak avg (kW) - Average of the month's highest completed hourly peaks on distinct days (default 3 days; 50% night weighting if enabled). The current incomplete hour is excluded until finished.

6. Retail cost today (SEK) - Variable retail cost today quarter by quarter, incl. markup and 25% VAT (excl. fixed fee and grid).

7. Retail cost month (SEK) - Month-to-date variable retail cost plus fixed monthly retail fee, incl. 25% VAT.

8. Retail cost year (SEK) - Year-to-date variable retail cost plus fixed monthly retail fees for elapsed months, incl. 25% VAT.

9. Consumption today (kWh) - Purchased electricity from 00:00 to now, seamlessly combining closed Tibber hours and live Pulse tracking.

10. Consumption month (kWh) - Purchased electricity from the 1st of the month to now.

11. Consumption year (kWh) - Purchased electricity from Jan 1 to now (fetched at least 365 days back via streaming Tibber API sync).

12. Lowest price left today (öre/kWh) - Lowest remaining 15-minute price from the current quarter until 24:00, incl. markup and 25% VAT.

13. Market avg today (öre/kWh) - Unweighted average of all 96 quarter-hour prices today, incl. markup and 25% VAT.

14. Market avg month (öre/kWh) - Unweighted month-to-date average based on daily unweighted averages, incl. markup and 25% VAT (benchmark for a flat monthly contract).

15. Market avg year (öre/kWh) - Unweighted year-to-date average based on daily unweighted averages, incl. markup and 25% VAT.

16. My avg price today (öre/kWh) - Consumption-weighted variable quarter-hour price today, incl. markup and 25% VAT.

17. My avg price month (öre/kWh) - Consumption-weighted variable quarter-hour price month-to-date, excl. fixed fee.

18. My avg price year (öre/kWh) - Consumption-weighted variable quarter-hour price year-to-date, excl. fixed fees.

19. Price level now - Classifies the current 15-minute slot against today: Low (cheapest 25%), Normal, High, or Peak (priciest 15%).

20. Estimated monthly total (SEK) - Projected full-month cost incl. retail, grid, energy tax, peak tariff, and fixed fees, scaled by elapsed hours this month.

21. Spot price now (öre/kWh) - Current 15-minute retail price incl. markup and 25% VAT.

22. Total incl. grid today (SEK) - Retail cost today plus grid transfer, energy tax, daily share of fixed fees, and optional peak fee, incl. 25% VAT.

23. Total incl. grid month (SEK) - Retail cost month plus grid transfer, energy tax, fixed grid fee, and optional peak fee, incl. 25% VAT.

24. Total incl. grid year (SEK) - Retail cost year plus grid transfer, energy tax, fixed grid fees, and optional peak fee, incl. 25% VAT.

Note: Grid operator tariffs are default templates and may vary locally. Independent third-party app by TunedByAGs — not affiliated with Tibber AB, E.ON, Vattenfall, or Ellevio.
