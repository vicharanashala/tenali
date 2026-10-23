<div align="center">

<img src="client/public/tenali.png" alt="Tenali logo" width="110" />

# Tenali

### Maths practice that adapts to the learner. Built in the open.

[**▶ Play at tenali.fun**](https://tenali.fun) &nbsp;·&nbsp; [Pick an issue](https://github.com/vicharanashala/tenali/issues) &nbsp;·&nbsp; [Features](docs/features.md) &nbsp;·&nbsp; [Contribute](#contribute)

<img src="docs/images/home.png" alt="Tenali home page" width="820" />

</div>

## Why Tenali

Tenali Raman was famous for solving hard problems with wit. This project wants every learner to feel that moment of "I worked it out".

- 🎯 **Adapts as you go.** Difficulty follows each learner's answers.
- 💡 **Explains, not just marks.** Step-by-step solutions for when you are stuck.
- ⚔️ **Plays like a game.** Live 1-vs-1 duels, badges and streaks.
- 📐 **Shows the idea.** Visual concept labs from arithmetic to linear algebra and calculus.

## Run it

You need **Node 24.22.1 or newer** (see `.nvmrc`). MongoDB is optional: without it, data is not kept between restarts.

```bash
git clone https://github.com/vicharanashala/tenali.git
cd tenali
(cd server && npm install)
(cd client && npm install)
```

Create `server/.env`:

```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/tenali
JWT_SECRET=replace-with-a-long-random-string
TENALI_SEED_USERS=yourname:choose-a-password
```

If npm shows changes under `server/node_modules`, do not commit them.

Then start both, each in its own terminal:

```bash
cd server && node --env-file=.env index.js   # API on :4000
cd client && npm run dev                     # app on http://localhost:5173
```

## Contribute

**Every merged pull request makes practice better for a learner.** Code, puzzles, tests and docs are all welcome.

1. **Pick an issue.** Start with [good first issue](https://github.com/vicharanashala/tenali/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [intern-ready](https://github.com/vicharanashala/tenali/issues?q=is%3Aissue+is%3Aopen+label%3Aintern-ready). Every PR must close an existing issue.
2. **Introduce yourself.** First time? Add your [onboarding document](docs/onboarding.md).
3. **Build.** Fork, branch, and follow the [contributing guide](CONTRIBUTING.md).
4. **Ship.** Open a PR to `main` with `Closes #N`.

The bare domain [tenali.fun](https://tenali.fun) is served from the `tenali-root` branch, which maintainers update from tested releases.

**Built with** React · Vite · Node.js · Express · Socket.IO · MongoDB

## Go deeper

| Guide | What is inside |
|---|---|
| [Features](docs/features.md) | Learning design, game modes, all puzzle types |
| [Add a puzzle](docs/add-a-puzzle.md) | The five steps, file by file |
| [Architecture](docs/architecture.md) | How it fits together and where it runs |
| [Repository Map](docs/map.md) | Single navigation index & source-of-truth boundaries |
| [Contributing](CONTRIBUTING.md) | Branches, tests, review rules |
| [Agent Governance](AGENTS.md) | Canonical rules for AI coding agents & contributors |
| [Orientation Guide](docs/contributing/orientation.md) | First-time contributor & intern walkthrough |
| [RFC Workflow](docs/contributing/rfc-process.md) | Two-stage proposal process for major features |
| [SRS](SRS.md) | Main software requirements specification |
| [Central Archive](archive/README.md) | Relocated legacy prototypes, scripts, and snapshots |

## The people building it

<!-- live-at-a-glance:start -->
<p align="center">
  <table>
    <tr>
      <td align="center"><b>1226</b><br/><sub>commits</sub></td>
      <td align="center"><b>131</b><br/><sub>PRs merged</sub></td>
      <td align="center"><b>72</b><br/><sub>GitHub contributors</sub></td>
      <td align="center"><b>⭐ 20</b><br/><sub>stars</sub></td>
      <td align="center"><b>🍴 132</b><br/><sub>forks</sub></td>
      <td align="center"><b>🐛 98</b><br/><sub>open issues</sub></td>
    </tr>
  </table>
</p>
<!-- live-at-a-glance:end -->

<details>
<summary><b>Repo snapshot</b></summary>

<!-- live-snapshot:start -->
| 🏆 Commits | 🔀 Merged PRs | 👥 Contributors | 🧩 Puzzles | 📚 Vocab | 🌍 GK |
|----------:|------------:|--------------:|---------:|-------:|----:|
| **1226** | **131** | **72** | **93** | **7,662** | **991** |
<!-- live-snapshot:end -->

</details>

<details>
<summary><b>Leaderboard</b></summary>

<!-- live-rank:start -->
_Live data — last regenerated 2026-12-27 · auto-refreshed by [`github-actions[bot]`](https://github.com/features/actions) on every push to `main` and every 12h._

| # | 👤 Real Name | 🔗 GitHub ID | 📝 Commits | 🔀 PRs | 🏷️ Role |
|--:|:-------------|:-------------|----------:|-----:|:--------|
| 🥇 | **S. R. S. Iyengar**<br/><sub>↳ also commits as <b>sudarshan</b></sub> | [sudarshansudarshan](https://github.com/sudarshansudarshan) | **281** | 0  | Lead Architect · Curriculum Author · 69 puzzle families |
| 🥈 | **25f2002654**<br/><sub>↳ also commits as <b>Mudit Agrawal</b></sub> | [muditagrawal2007](https://github.com/muditagrawal2007) | **193** | 25  | Maintainer · Battle Arena · Linear Algebra · Sudoku · Playground |
| 🥉 | **Jinal Gupta** | [jgupta05072003-code](https://github.com/jgupta05072003-code) | **153** | 0  | Upstream Repo Maintainer & PR Reviewer |
| 4. | **Priyanshu Kumar** | [priyanshu7725](https://github.com/priyanshu7725) | **54** | 1  | — |
| 5. | **Vaibhav Satish**<br/><sub>↳ also commits as <b>Vaibhav</b></sub> | [Vaibhav-sa30](https://github.com/Vaibhav-sa30) | **50** | 3  | Vachana Literacy Lab & Vocabulary |
| 6. | **Lakshmi Varshini Nandula ** | [varshini-nandula](https://github.com/varshini-nandula) | **43** | 1  | Profile Showcase & Offline Storage |
| 7. | **Sameer Mishra** | [24F3005086](https://github.com/24F3005086) | **36** | 4  | i18n · Accessibility · Concept Labs |
| 8. | **DIPTOSUBHRO DATTA**<br/><sub>↳ also commits as <b>Dipto Subhro</b></sub> | [diptosubhro-ctrl](https://github.com/diptosubhro-ctrl) | **33** | 1  | Tutorial System + Noise Filter Refactor |
| 9. | **bithika-jain**<br/><sub>↳ also commits as <b>Bithika-Jain</b></sub> | [bithika-jain](https://github.com/bithika-jain) | **32** | 0  | — |
| 10. | **Ritish Karmakar** | [Ritish007-svg](https://github.com/Ritish007-svg) | **27** | 1  | Percentages Level-wise Explanation |
| 11. | **saniyajos**<br/><sub>↳ also commits as <b>SaniyaJos</b></sub> | [saniyajos](https://github.com/saniyajos) | **22** | 0  | — |
| 12. | **K C Dharshan** | [KCDharshan9](https://github.com/KCDharshan9) | **21** | 1  | Tap-to-Define Word Glossary |
| 13. | **Ahana Banerjee** | [ahana4banerjee](https://github.com/ahana4banerjee) | **20** | 2  | Goal Practice & Learning Journey |
| 14. | **ayush**<br/><sub>↳ also commits as <b>Ayush</b></sub> | [ayush](https://github.com/ayush) | **19** | 0  | — |
| 15. | **harshi** | [harshyy07](https://github.com/harshyy07) | **16** | 1  | — |
| 16. | **Shubh Dixit**<br/><sub>↳ also commits as <b>Shubh dixit</b></sub> | [Shubhdix9](https://github.com/Shubhdix9) | **16** | 2  | Premium UI Suite + Word Games |
| 17. | **athira**<br/><sub>↳ also commits as <b>Athira</b></sub> | [athira](https://github.com/athira) | **15** | 0  | — |
| 18. | **Krishna Gelra** | [KrishnaG-101](https://github.com/KrishnaG-101) | **12** | 2  | Language Puzzles Framework |
| 19. | **jinal-gupta**<br/><sub>↳ also commits as <b>JINAL GUPTA</b></sub> | [jinal-gupta](https://github.com/jinal-gupta) | **12** | 0  | — |
| 20. | **lalithasriharshitha**<br/><sub>↳ also commits as <b>LalithaSriHarshitha</b></sub> | [lalithasriharshitha](https://github.com/lalithasriharshitha) | **10** | 0  | — |
| 21. | **25f2002654** | [25f2002654](https://github.com/25f2002654) | **9** | 0  | — |
| 22. | **tanvish desai** | [tanvishdesai](https://github.com/tanvishdesai) | **9** | 2  | — |
| 23. | **shreejal-bangera**<br/><sub>↳ also commits as <b>Shreejal Bangera</b></sub> | [shreejal-bangera](https://github.com/shreejal-bangera) | **8** | 0  | — |
| 24. | **tenzai-aj**<br/><sub>↳ also commits as <b>Tenzai-AJ</b></sub> | [tenzai-aj](https://github.com/tenzai-aj) | **6** | 0  | — |
| 25. | **cursor-agent**<br/><sub>↳ also commits as <b>Cursor Agent</b></sub> | [cursor-agent](https://github.com/cursor-agent) | **6** | 0  | — |
| 26. | **ayushkochhar**<br/><sub>↳ also commits as <b>AYUSHKOCHHAR</b></sub> | [ayushkochhar](https://github.com/ayushkochhar) | **6** | 0  | — |
| 27. | **krishna009-pro**<br/><sub>↳ also commits as <b>Krishna009-pro</b></sub> | [krishna009-pro](https://github.com/krishna009-pro) | **6** | 0  | — |
| 28. | **SemiColonSlayer** | [sharonyamita-spec](https://github.com/sharonyamita-spec) | **6** | 1  | Math Detective Agency |
| 29. | **PANDRAJU POORVI PRAVALLIKA** | [poorvipravallika06](https://github.com/poorvipravallika06) | **6** | 1  | HCF/LCM Interactive Module |
| 30. | **tarang-rajvanshi**<br/><sub>↳ also commits as <b>Tarang Rajvanshi</b></sub> | [tarang-rajvanshi](https://github.com/tarang-rajvanshi) | **5** | 0  | — |
| 31. | **Rukmender T** | [RukmenderT](https://github.com/RukmenderT) | **5** | 1  | Curiosity Mode |
| 32. | **laxman-y** | [laxman-y](https://github.com/laxman-y) | **4** | 0  | — |
| 33. | **gurnoor-singh**<br/><sub>↳ also commits as <b>Gurnoor Singh</b></sub> | [gurnoor-singh](https://github.com/gurnoor-singh) | **4** | 0  | — |
| 34. | **shreya-s-salian**<br/><sub>↳ also commits as <b>Shreya S Salian</b></sub> | [shreya-s-salian](https://github.com/shreya-s-salian) | **4** | 0  | — |
| 35. | **sai-sowjanya-meka**<br/><sub>↳ also commits as <b>Sai Sowjanya Meka</b></sub> | [sai-sowjanya-meka](https://github.com/sai-sowjanya-meka) | **4** | 0  | — |
| 36. | **Ayush Mishra** | [codefixxx](https://github.com/codefixxx) | **4** | 2  | — |
| 37. | **Anshul Kanodia** | [AnshulKanodia](https://github.com/AnshulKanodia) | **4** | 1  | Geometry Game Restoration |
| 38. | **sharad**<br/><sub>↳ also commits as <b>Sharad</b></sub> | [sharad](https://github.com/sharad) | **4** | 0  | — |
| 39. | **sharad-**<br/><sub>↳ also commits as <b>Sharad.</b></sub> | [sharad-](https://github.com/sharad-) | **4** | 0  | — |
| 40. | **Disha Bansal** | [disha01bansal](https://github.com/disha01bansal) | **4** | 0  | — |
| 41. | **mehakdeepkaur8020-pixel** | [mehakdeepkaur8020-pixel](https://github.com/mehakdeepkaur8020-pixel) | **3** | 0  | — |
| 42. | **code-zero07**<br/><sub>↳ also commits as <b>Code-Zero07</b></sub> | [code-zero07](https://github.com/code-zero07) | **3** | 0  | — |
| 43. | **v-t-rushi-kannan**<br/><sub>↳ also commits as <b>V T Rushi Kannan</b></sub> | [v-t-rushi-kannan](https://github.com/v-t-rushi-kannan) | **3** | 0  | — |
| 44. | **yummypancake2607**<br/><sub>↳ also commits as <b>yummyPancake2607</b></sub> | [yummypancake2607](https://github.com/yummypancake2607) | **3** | 0  | — |
| 45. | **pradeep-gupta7**<br/><sub>↳ also commits as <b>Pradeep-gupta7</b></sub> | [pradeep-gupta7](https://github.com/pradeep-gupta7) | **3** | 0  | — |
| 46. | **S. Hamsalekha**<br/><sub>↳ also commits as <b>S Hamsalekha</b></sub> | [S-Hamsalekha-annamai](https://github.com/S-Hamsalekha-annamai) | **3** | 1  | Track User Progress |
| 47. | **jaspreet-j**<br/><sub>↳ also commits as <b>Jaspreet-j</b></sub> | [jaspreet-j](https://github.com/jaspreet-j) | **2** | 0  | — |
| 48. | **tarang**<br/><sub>↳ also commits as <b>Tarang</b></sub> | [tarang](https://github.com/tarang) | **2** | 0  | — |
| 49. | **sweta010708-ai** | [sweta010708-ai](https://github.com/sweta010708-ai) | **2** | 0  | — |
| 50. | **sonali-bharti**<br/><sub>↳ also commits as <b>Sonali Bharti</b></sub> | [sonali-bharti](https://github.com/sonali-bharti) | **2** | 0  | — |
| 51. | **swati-jain**<br/><sub>↳ also commits as <b>Swati Jain</b></sub> | [swati-jain](https://github.com/swati-jain) | **2** | 0  | — |
| 52. | **nirmal-np**<br/><sub>↳ also commits as <b>Nirmal_np</b></sub> | [nirmal-np](https://github.com/nirmal-np) | **2** | 0  | — |
| 53. | **disha-singh**<br/><sub>↳ also commits as <b>Disha Singh</b></sub> | [disha-singh](https://github.com/disha-singh) | **2** | 0  | — |
| 54. | **Remy baastin rayappan** | [remy-baastin](https://github.com/remy-baastin) | **2** | 1  | — |
| 55. | **harsh**<br/><sub>↳ also commits as <b>Harsh</b></sub> | [harsh](https://github.com/harsh) | **2** | 0  | — |
| 56. | **yeshwanth-r**<br/><sub>↳ also commits as <b>Yeshwanth R</b></sub> | [yeshwanth-r](https://github.com/yeshwanth-r) | **1** | 0  | — |
| 57. | **bhoomika-agarwal**<br/><sub>↳ also commits as <b>Bhoomika Agarwal</b></sub> | [bhoomika-agarwal](https://github.com/bhoomika-agarwal) | **1** | 0  | — |
| 58. | **disha**<br/><sub>↳ also commits as <b>Disha</b></sub> | [disha](https://github.com/disha) | **1** | 0  | — |
| 59. | **rhytam-biswas**<br/><sub>↳ also commits as <b>Rhytam Biswas</b></sub> | [rhytam-biswas](https://github.com/rhytam-biswas) | **1** | 0  | — |
| 60. | **vedhiga**<br/><sub>↳ also commits as <b>Vedhiga</b></sub> | [vedhiga](https://github.com/vedhiga) | **1** | 0  | — |
| 61. | **anshika-o**<br/><sub>↳ also commits as <b>Anshika-o</b></sub> | [anshika-o](https://github.com/anshika-o) | **1** | 0  | — |
| 62. | **halima-parvin** | [halima-parvin](https://github.com/halima-parvin) | **1** | 0  | — |
| 63. | **sneha-jindal**<br/><sub>↳ also commits as <b>Sneha Jindal</b></sub> | [sneha-jindal](https://github.com/sneha-jindal) | **1** | 0  | — |
| 64. | **megana-kurugodu**<br/><sub>↳ also commits as <b>Megana Kurugodu</b></sub> | [megana-kurugodu](https://github.com/megana-kurugodu) | **1** | 0  | — |
| 65. | **lakshit-verma**<br/><sub>↳ also commits as <b>Lakshit Verma</b></sub> | [lakshit-verma](https://github.com/lakshit-verma) | **1** | 0  | — |
| 66. | **aadya-singh**<br/><sub>↳ also commits as <b>Aadya Singh</b></sub> | [aadya-singh](https://github.com/aadya-singh) | **1** | 0  | — |
| 67. | **dynosuprovo**<br/><sub>↳ also commits as <b>DYNOSuprovo</b></sub> | [dynosuprovo](https://github.com/dynosuprovo) | **1** | 0  | — |
| 68. | **athira-kv**<br/><sub>↳ also commits as <b>Athira Kv</b></sub> | [athira-kv](https://github.com/athira-kv) | **1** | 0  | — |
| 69. | **garv-arora**<br/><sub>↳ also commits as <b>Garv Arora</b></sub> | [garv-arora](https://github.com/garv-arora) | **1** | 0  | — |
| 70. | **pradeep-gupta**<br/><sub>↳ also commits as <b>Pradeep Gupta</b></sub> | [pradeep-gupta](https://github.com/pradeep-gupta) | **1** | 0  | — |
| 71. | **priyanshu-kumar**<br/><sub>↳ also commits as <b>Priyanshu Kumar</b></sub> | [priyanshu-kumar](https://github.com/priyanshu-kumar) | **1** | 0  | — |
| 72. | **Vasuki** | [vasuki-tenali](https://github.com/vasuki-tenali) | **1** | 0  | Infra contributor |
<!-- live-rank:end -->

</details>

Full profiles are in [CONTRIBUTORS.md](CONTRIBUTORS.md). **Your name belongs here too.**

## License

[MIT](LICENSE)
