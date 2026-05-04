# MoneyPilot Budget Tracker

A static financial tracking dashboard prototype designed around four user needs:

- Lovely Spender needs less manual entry, so the dashboard centers automated account and bill feeds.
- Show Watcher needs date clarity, so upcoming bills are consolidated into one timeline.
- Billard needs persistent reminders, so bill coverage stays visible in an always-on status panel.
- The College Student needs discipline, so progress is gamified through quests, XP, and a score.

## What users can enter

Users can add any bill, subscription, or payment with:

- Name
- Type
- Amount
- Due date
- Frequency
- Paid or unpaid status

The dashboard stores entries in local browser storage and uses those due dates to update
the timeline, status gauge, cashflow chart, alerts, and gamified progress.

## Run locally

Open `index.html` in a browser, or serve the folder with any static server.

```bash
npx serve .
```
