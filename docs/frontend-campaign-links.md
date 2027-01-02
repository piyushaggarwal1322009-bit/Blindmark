# Frontend campaign links

Participants can open a campaign directly with:

```text
http://localhost:5173/?campaign=<campaign-id>
```

The frontend prioritizes the `campaign` query parameter and falls back to `VITE_CAMPAIGN_ID` for a single-campaign deployment. The admin console generates the participant link after campaign creation and provides a copy button.
