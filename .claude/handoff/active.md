---
saved-at: 2026-12-30T10:59:43Z
saved-at-sha: f2cf5a5
saved-at-branch: claude/festive-johnson-53hwwe
saved-from-cwd: /home/user/ClimbingCoach
---

- **Pick up:** keep coaching Elad per `CLAUDE.md`. `git pull` first: the app now writes rows into `log.md` itself (marked `_(app)_`). Week 7 (Mon 28 Dec). This week: Mon Abrahangs, Tue 29 Park B (forearms tight since the 25 Dec climb), Wed 30 Abrahangs at 2/10 planned. Plan: **Thu 31 climb** (easy volume if forearms still tight; move to Fri if his stomach hasn't recovered), Fri Abrahangs if fingers fresh, **Sat climb**, Sun rest, **Mon 4 Jan = week 8 pull-up max test + Park A**; tell him at the start of week 8.
- **Ask:** how the Abrahangs went (forearms, fingers, wrist 0–10) and whether the app's "Send to coach" (timer finish screen) worked. That button is the last untested app feature. If he reports an error, check Vercel runtime logs for `api/log.js`.
- **Weight:** 30 Dec 71.3 is an outlier (diarrhea the night before). The trend is ~72.0. Waist 89 (28 Dec), down from 91 on 28 Nov. Calories unchanged (1,900 training / 1,650 rest), with a ~8,000 steps/day floor. Next 2-week check ~10 Jan per `coach-rules.md` State. He weighs right after getting up (not after the toilet). No running for now; walking is the cardio.
- **Hangboard:** new board indoors since 28 Dec. Abrahangs ≥3/week. Density hangs only after 2 straight weeks of ≥3 (earliest week 9).
- **App:** `morning.html` (weight, scale + mirror photos with ghost overlay) and the session "Send to coach" post to `api/log.js`. Photos go to the PRIVATE repo `eladsch1987/climbing-coach-photos` (attach with `add_repo` to view). The ClimbingCoach repo is PUBLIC: never put photos or secrets there. Env vars are set in Vercel. Redeploy after changes with `mcp__Vercel__create_deployment` (team `eladsch`, project `climbing-coach`, gitSource sha). Push only to `claude/festive-johnson-53hwwe`.
- **Constraints:** right wrist (ECU) ≤2/10. No right-hand underclings, slopers, gastons or wide pinches. No pull-ups, lock-offs or doorway bar the day before a climb. Don't invent log rows. Physio for the wrist is still not booked: keep nudging.
