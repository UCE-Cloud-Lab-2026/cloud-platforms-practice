# Evidence

One folder per platform. Name files `<env>-<what>-<yyyymmdd>.png`, for example `qa-home-20261214.png`.

Capture for each platform:

| # | Evidence | QA | PROD |
|---|---|---|---|
| 1 | The page open at its public URL (address bar visible) | ✔ | ✔ |
| 2 | The platform settings that connect the branch (`test` or `main`) | ✔ | ✔ |
| 3 | A successful build or deployment log | ✔ | ✔ |
| 4 | The update test: version 1.0.1 live after a push | ✔ | ✔ |
| 5 | `/api/info` or `/build-info.json` in the browser | ✔ | ✔ |

Before saving a screenshot, check that it shows no key, token, password, e-mail address, phone number or card data. Crop or blur it otherwise.
