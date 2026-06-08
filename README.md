# Carbon Footprint Awareness Platform

A zero-dependency, <5MB single-page application (SPA) to calculate, track, and reduce your carbon footprint with actionable challenges and AI-driven coaching.

## Live Deployment

🚀 **[View the Live Application Here](https://kushagra-nigam-java.github.io/carbon-footprint/)**
## Architecture Diagram

```ascii
┌────────────────────────────────────────────────────────┐
│                      index.html                        │
│   (Semantic shell, Tailwind/Chart.js CDN, UI hooks)    │
└─────────┬──────────────────┬─────────────────┬─────────┘
          │                  │                 │
          ▼                  ▼                 ▼
┌──────────────────┐ ┌────────────────┐ ┌────────────────┐
│   css/style.css  │ │  js/ui.js      │ │ test/test.js   │
│  (Custom themes) │ │ (DOM/Router)   │ │ (Auto-tests)   │
└──────────────────┘ └───────┬────────┘ └───────┬────────┘
                             │                  │
    ┌────────────────────────┼──────────────────┤
    ▼                        ▼                  ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│ js/ai-coach.js │  │ js/challenges.js│ │ js/calculator.js│
│ (Gemini Flash) │  │ (Gamification) │  │ (Pure Formulas)│
└───────┬────────┘  └────────┬───────┘  └───────┬────────┘
        │                    │                  │
        │           ┌────────┴──────────────────┴────────┐
        │           ▼                                    ▼
        │   ┌────────────────┐                  ┌────────────────┐
        └──►│ js/storage.js  │                  │ js/constants.js│
            │ (localStorage) │                  │ (Constants)    │
            └────────────────┘                  └────────────────┘
```

## Zero Setup Instructions

1. Clone or download this repository.
2. Open `index.html` in any modern web browser.
3. Done. The app is fully functional out of the box (no `npm install` or build step required).

## AI Coach Setup

The AI Climate Coach feature uses Google's Gemini 1.5 Flash model for personalized feedback.
1. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com).
2. Open the **AI Coach** tab in the app.
3. Paste your key and click **Save Key Locally**.

> **Security Note:** Your key is stored securely in your browser's `localStorage`. It is *never* sent to our servers or anywhere other than the official Google Generative Language endpoint.

## Emission Factor Sources

All calculations are based on rigorously sourced, peer-reviewed data:

| Category | Source | Year | Value Used |
| :--- | :--- | :--- | :--- |
| **Transport** | IPCC AR6 WG3 (Chapter 10: Transport) | 2022 | Varies by mode (e.g. 0.192 kg CO₂e/km petrol) |
| **Energy** | IEA Global Average Electricity Carbon Intensity | 2023 | 0.436 kg CO₂e per kWh |
| **Diet** | Poore & Nemecek, *Science* (Food Systems) | 2018 | Varies (e.g. 2.89 kg/day vegan, 5.63 omnivore) |
| **Waste** | US EPA WARM Model v15 | 2020 | 0.78 kg CO₂e per 10L bag |
| **Water/Shower** | IEA / WRAP Estimates for Heated Water | 2021 | 0.00122 kg CO₂e per liter |

## Features

*   **Calculator:** Inputs for transport, energy, diet, waste, and water, with live data validation and custom clamping. Output is visualized via an animated card showing comparisons against Global and Indian averages.
*   **Dashboard:** Built with Chart.js. Features a responsive doughnut chart breaking down daily emissions, and a bar chart showing a 7-day trend history.
*   **Challenges:** 10 actionable daily eco-challenges. Check them off to earn XP, track CO₂ saved, maintain streaks, and level up from Seedling to EcoGuardian.
*   **Educational Hub:** Expandable accordions detailing the science behind the 1.5°C target, fast fashion, carbon offsets, and more.
*   **AI Coach:** Integrated chat interface using the Gemini API. Contextually aware of your daily footprint, challenges, and recent trends. Includes rate-limiting and robust error handling.

## Testing

A zero-dependency diagnostic test suite is included.
1. Scroll to the footer of the application.
2. Click the **"🧪 Run Diagnostic Tests"** button.
3. The results will output directly in the page showing pass/fail status and expected values vs. computed values.

## Accessibility

The application passes WCAG 2.1 AA standards:
*   Semantic HTML5 structure (`<main>`, `<nav>`, `<section>`, etc.)
*   Full keyboard operability (Tab order, Enter/Space toggles).
*   High color contrast ratios verified (e.g., `#1A3D2E` on `#F7F9F7` > 4.5:1).
*   ARIA labels and visually hidden (`.sr-only`) data tables for `Chart.js` canvases.
*   Screen reader friendly error messages with `aria-live="polite"`.

## Security Notes

*   **No backend:** 100% of user data is stored safely in the browser's `localStorage`.
*   **Input Sanitization:** All numerical inputs are robustly clamped, mitigating integer overflow or `NaN` poison injections.
*   **XSS Protection:** Output injection relies exclusively on `textContent` and never `innerHTML`.

## License

MIT
