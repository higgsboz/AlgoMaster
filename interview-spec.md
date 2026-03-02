# AlgoMaster — Interview Spec

## 1. Product Overview

**AlgoMaster** is a mobile app that helps Rubik's cube enthusiasts learn and practice algorithms. The app provides a curated library of 3x3 algorithms scraped from speedcubedb.com, allows users to browse cases, build a personal practice list, and drill their algorithms with a timer — tracking personal bests and rolling averages over time.

Target audience: speedcubers at any level who want to drill algorithm recognition and execution speed.

---

## 2. Platform & Tech Stack

| Concern | Decision |
|---|---|
| Platform | iOS + Android |
| Framework | React Native with Expo |
| Language | TypeScript throughout |
| Local DB | Drizzle ORM + SQLite (via Expo SQLite) |
| Screen orientation | Portrait only (locked) |
| Distribution | Personal use / side project — no App Store release |

---

## 3. Scope: Algorithm Sets

The app launches with **3x3 only**. The following sets are scraped from speedcubedb at build time:

- Beginner (`speedcubedb.com/Beginner`)
- F2L — Basic & Advanced (`speedcubedb.com/a/3x3/F2L` and `speedcubedb.com/a/3x3/AdvancedF2L`)
- OLL (`speedcubedb.com/a/3x3/OLL`)
- PLL (`speedcubedb.com/a/3x3/PLL`)

All F2L cases are included (basic and advanced misinsertions/angles — no curation).

Each set is an independent category. Beginner and advanced sets coexist as separate categories; there is no linear progression model between them.

**Future-proofing:** The data model must be designed to support other puzzle types (2x2, 4x4, Megaminx, etc.) from the start, even though only 3x3 is implemented initially.

---

## 4. Data Model

Each node in the hierarchy:

```
Puzzle (e.g. 3x3)
  └── AlgorithmSet (e.g. OLL)
        └── Case
              ├── id
              ├── name (e.g. "OLL 21", "T-perm")
              ├── setup_scramble  (canonical scramble from speedcubedb's "setup" field)
              ├── diagram_path    (path to bundled PNG/SVG image asset)
              └── Algorithms[]
                    ├── id
                    ├── moves         (e.g. "R U R' U'")
                    ├── name          (optional label)
                    ├── is_default    (first listed on speedcubedb = true)
                    └── is_user_added (boolean)
```

User data stored locally:

```
PracticeList
  └── PracticeEntry
        ├── case_id
        └── selected_alg_id  (user's chosen main alg, defaults to is_default)

SolveHistory
  └── Solve
        ├── case_id
        ├── time_ms
        ├── is_dnf
        └── created_at

Settings (key-value)
```

---

## 5. Data Scraping

### Approach
- **Build-time scraping** — data is scraped once and bundled into the app. No runtime network calls for algorithm data.
- The scraper is a **repeatable TypeScript/Node.js CLI tool** stored in `/scraper` (monorepo structure: `/app` + `/scraper`).
- Re-running the scraper refreshes all algorithm data and re-downloads case images.

### Scraper Output
- A JSON file containing all algorithm sets, cases, algorithms, and setup scrambles — bundled into the Expo app.
- Case diagram images (PNG or SVG) downloaded from speedcubedb and stored as static assets bundled into the app.

### Data Captured Per Algorithm
- Move string
- Case name/number
- Setup scramble (from the "setup" field on speedcubedb)
- Case diagram image URL (downloaded and stored locally)

No additional metadata (difficulty, move count, ratings) is captured.

---

## 6. Navigation Structure

**Bottom tab bar** with three tabs:

1. **Browse** — search and browse all algorithm cases
2. **Practice** — manage practice list and run drill sessions
3. **Settings** — app configuration and data management

---

## 7. Browse Tab

### Case List View
- Organized by algorithm set (F2L, OLL, PLL, Beginner)
- Filter/search by: **algorithm set** and **case name/number**
- Each case card in the list shows:
  - Case diagram thumbnail
  - Case name/number
  - A **checkmark or highlight indicator** if the case is already in the user's practice list

### Case Detail Screen
Available actions on each case detail screen:
1. **Add / remove from practice list**
2. **Select main algorithm** — override the default (first-listed) alg for this case
3. **Add a custom algorithm** to this case
4. **View solve history / stats** — PB, ao5, ao12 for this case

#### Algorithm Display
Algorithms are shown as **plain text move strings** (e.g. `R U R' U'`). No color coding or interactivity.

#### Predefined Algorithms
Multiple predefined algs per case are listed. The **first algorithm listed on speedcubedb** is pre-selected as the default main alg.

#### Custom Algorithms
Users can add their own algorithms to any case. Required fields:
- **Move string** (required)
- **Custom name/label** (required)

Custom algorithms are **strictly private** — visible only to the user who created them, stored locally.

---

## 8. Practice Tab

### Pre-Session List View
Before starting a session, the Practice tab shows the user's current practice list with full management capabilities:
- View all cases in the list (each showing: **case diagram** + **case name/number**)
- **Remove cases** from the practice list
- **Reorder cases** in the list

A session starts by tapping a "Start Practice" button.

### Session Flow (Timer Screen)

The timer screen always displays:
1. **Setup scramble** — the canonical case scramble (one per case, independent of which alg is selected)
2. **Case diagram** — always visible
3. **Solution algorithm** — toggleable (show/hide during timing)
4. **Timer display**
5. **Inspection countdown** (if configured)

#### Timer Interaction
1. Tap screen → **inspection countdown** begins (configurable duration, user manually starts the timer after inspection)
2. Tap screen again → **solve timer starts**
3. Tap screen again → **solve timer stops**, time is recorded

#### Post-Solve Screen
After each solve, display:
- Time for the current solve
- **Personal best** for this case
- **ao5** for this case (or "—" if fewer than 5 solves)
- **ao12** for this case (or "—" if fewer than 12 solves)

Then automatically (or on tap) advance to the next case.

#### Case Selection During Session
Cases are selected using **weighted randomization** (user-configurable):
- **Weighted mode:** Cases are weighted by a combination of **slow average time** and **time since last practiced** — slow and neglected cases appear more frequently.
- **Pure random mode:** Every case in the practice list has equal probability.

The user can toggle between weighted and pure random in Settings.

#### Session Termination
- Session runs indefinitely until the user manually stops it.
- **Solves are saved in real-time as they happen** — stopping mid-session preserves all completed solves. No prompt needed; each solve is already persisted.

### DNF Handling
- Users can mark a solve as **DNF (Did Not Finish)** — excluded from averages.
- Users can **delete individual solves** from history.

### ao5 / ao12 Calculation
Standard speedcubing rules: drop the best and worst solve, average the middle values. DNF solves are excluded from calculation.

---

## 9. Settings Tab

| Setting | Description |
|---|---|
| **Practice randomization** | Toggle between Weighted (default) and Pure Random |
| **Show solution alg during timer (default)** | Sets the default state of the alg visibility toggle on the timer screen |
| **Inspection time** | Duration in seconds (0 = disabled); timer manually started after inspection ends |
| **Haptic feedback** | Toggle vibration on timer start/stop |
| **Export data** | Serialize all user data (practice list, solve history, custom algs, settings) to JSON and share via native iOS/Android share sheet |
| **Import data** | Load a previously exported JSON file to restore user data |

---

## 10. Algorithm Notation Validation

When users enter a custom algorithm, the move string is validated against **extended 3x3 notation**:

- Standard face moves: `R L U D F B` with modifiers `'` and `2`
- Wide moves: `Rw Lw Uw Dw Fw Bw` (also written as `r l u d f b`)
- Slice moves: `M E S`
- Rotations: `x y z`

---

## 11. Solve History & Stats

- Stats are scoped **per case** — PB and rolling averages are tracked independently for each case.
- When a case is **removed from the practice list**, its solve history is **preserved** — removing it does not erase stats. Re-adding the case later restores its history.
- Stats not yet computable (fewer than 5 or 12 solves) are displayed as `—`.

---

## 12. Data Persistence & Backup

- All data is stored **locally on-device** — no user accounts, no backend, no sync.
- **Export:** Produces a JSON file shared via the native share sheet (user can save to Files, AirDrop, email, etc.).
- **Import:** Loads a previously exported JSON file to fully restore user state.
- Losing data on uninstall is acceptable; export/import is the recovery path.

---

## 13. Onboarding

A **single walkthrough screen** is shown on first launch explaining the three tabs (Browse, Practice, Settings). Dismissed after viewing; not shown again.

---

## 14. Visual Design

- **Dark mode, minimal** aesthetic
- No custom color palette or branding defined yet — to be designed
- Case diagrams: static PNG/SVG images scraped from speedcubedb and bundled into the app

---

## 15. Accessibility

Basic iOS/Android system accessibility only (Dynamic Type, standard system a11y features). No specialized VoiceOver/TalkBack pass planned at this time.

---

## 16. Monorepo Structure

```
AlgoMaster/
├── app/          # Expo React Native app
│   ├── assets/   # Bundled case diagram images
│   ├── data/     # Scraped algorithm JSON (generated by scraper)
│   └── ...
└── scraper/      # TypeScript/Node.js CLI scraper
    └── ...
```

---

## 17. Open Questions / Deferred Decisions

- Exact visual design / color palette (dark minimal, specifics TBD)
- Whether to use a specific Expo SDK version or latest stable
- Exact weighting formula for the combination of time + recency in weighted randomization
- Whether to support 2x2/other puzzles requires schema migration strategy when the time comes
