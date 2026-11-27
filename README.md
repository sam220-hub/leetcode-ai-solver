# LeetCode AI Solution Generator

<p>
  <img alt="Version" src="https://img.shields.io/badge/userscript-v2.1-2563eb?style=flat-square">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-16a34a?style=flat-square">
  <img alt="AI" src="https://img.shields.io/badge/AI-DuckDuckGo%20(no%20key)-f97316?style=flat-square">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Tampermonkey-7c3aed?style=flat-square">
</p>

A Tampermonkey userscript that adds an **AI Solution** button and a complete
**auto solver** to LeetCode problem pages. It reads the current problem
statement, examples, constraints, and the starter code from the Monaco editor,
generates a constraint-aware solution through a keyless DuckDuckGo AI proxy, and
inserts the code directly into the editor.

The script is built for `leetcode.com/problems/*` and also supports starting an
automated run from `leetcode.com/problemset/*`.

> Use this project responsibly. LeetCode may restrict automated activity, and
> AI-generated code can be wrong. See the [Disclaimer](#disclaimer).

## Features

- **AI Solution button in the code toolbar** — appears next to Run/Submit and
  survives LeetCode's React re-renders and SPA navigation.
- **Keyless AI** — uses a DuckDuckGo AI proxy, so no API key is required.
- **Constraint-aware prompt** — reads the Constraints section, rejects
  exponential approaches when `N` can be large, and uses 64-bit integers where
  overflow is possible.
- **All editor languages** — C++, C, Java, Python, C#, Go, Rust, JavaScript,
  TypeScript, Kotlin, Swift, Scala, Ruby, PHP, Dart, SQL, and Bash.
- **Full auto solver** — generates, inserts, optionally submits, detects the
  verdict, retries with feedback, skips unsolvable problems, and moves to the
  next one.
- **Problem-list runner** — scans a LeetCode problem list and starts from the
  first problem that is not already solved or skipped.
- **Login detection** — when Submit is enabled and the session is logged out, the
  solver stops cleanly instead of submitting empty or failing silently.
- **Local progress tracking** — solved and skipped problems are stored in
  `localStorage`; the auto-run flag is stored in `sessionStorage`.
- **Model fallback** — if a model is unavailable or rate limited, the next model
  in the chain is tried automatically.
- **No page errors** — verified against the live daily problem in Chromium.

## Verified behaviour

Tested with Playwright against:

`https://leetcode.com/problems/maximum-number-of-items-from-sale-i/?envType=daily-question&envId=2026-11-27`

| Check | Result |
|-------|--------|
| AI Solution button visible in the Run/Submit toolbar | Pass |
| Button survives React re-renders | Pass |
| Generated C++ inserted into Monaco | Pass |
| Generated algorithm respects `n <= 1000` | Pass |
| Auto panel detects a logged-out session and stops | Pass |
| Insert-only mode reuses the generated solution | Pass |
| Problem-set list runner opens the first problem and starts auto mode | Pass |
| Page errors during the run | None |

The solution generated for the daily problem was also compared with a
brute-force oracle on both official examples and 2,500 random cases: **0
mismatches**. Its complexity is `O(n^2 + n * budget)`, well within the stated
limits.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome, Edge,
   Firefox, or Safari.
2. Install the userscript from the raw URL:

   ```
   https://raw.githubusercontent.com/sam220-hub/leetcode-ai-solver/main/userscript.user.js
   ```

   Or open `userscript.user.js` in this repository, copy its contents, and paste
   them into a new Tampermonkey script.
3. Open any LeetCode problem. Accept the disclaimer on first run.
4. Click **AI Solution** in the code toolbar.

The script needs the `GM_xmlhttpRequest` grant (declared in the header) to reach
the AI proxy, because LeetCode's Content Security Policy blocks direct
cross-origin `fetch` calls. When Tampermonkey is unavailable, the script falls
back to plain `fetch`.

## Usage

### AI Solution button

Open a problem and click **AI Solution** next to Run/Submit. The button:

1. Reads the problem title, description, examples, constraints, selected
   language, and current starter code.
2. Sends them to the AI proxy with the built-in competitive-programming prompt.
3. Extracts the fenced code block from the response.
4. Replaces the editor contents through the Monaco API.
5. Shows `AI solution inserted into the <language> editor.`

The button is also available as a floating button if LeetCode's toolbar has not
rendered yet; it moves into the real toolbar automatically.

### Auto solver panel

The floating panel at the bottom-left of every problem page provides:

| Control | Purpose |
|---------|---------|
| **Solve now** | Generate and insert a solution immediately. |
| **Auto: OFF / ON** | Start or stop the full automated loop. |
| **Submit: OFF / ON** | When ON, the solver clicks Submit and reads the judge verdict. When OFF, it only inserts code. |
| **Skip** | Add the current problem to the skip list and open the next one. |
| **Clear skips** | Remove every skipped problem from local storage. |

With **Submit: ON** and a logged-in session, the loop is:

1. Generate a solution (or reuse the code already inserted by **AI Solution**).
2. Click Submit.
3. Wait for `Accepted`, `Wrong Answer`, `Compile Error`, `TLE`, and so on.
4. On `Accepted`, mark the problem solved and open the next one.
5. On failure, retry with the judge message as feedback, up to
   `autoSolverMaxRetries`. After the last failure, mark the problem skipped and
   move on.

With **Submit: OFF**, the solver inserts the solution and stops with:

`Solution inserted. Enable Submit to automate judging.`

### Auto solve from list

Open `https://leetcode.com/problemset/` (or a study-plan list). A second panel
appears with **Auto solve from list**. It scans the visible problem anchors,
ignores solved/skipped slugs, stores the auto-run flag, and opens the first
eligible problem. The problem page then continues the normal auto loop.

## How it works

```
LeetCode problem page
        |
        |  title + description + starter code + language
        v
userscript prompt (system prompt v9)
        |
        |  GM_xmlhttpRequest  (bypasses LeetCode CSP)
        v
DuckDuckGo AI proxy  ->  DuckDuckGo AI Chat
        |
        |  fenced code block
        v
Monaco editor via window.monaco
        |
        |  Run / Submit button
        v
LeetCode judge
```

Key implementation details:

- Page globals such as `window.monaco` are read through `unsafeWindow` because
  the userscript runs in Tampermonkey's sandbox.
- The editor is found through `monaco.editor.getModels()`, skipping LeetCode's
  `plaintext` custom-testcase model.
- The problem statement comes from
  `[data-track-load="description_content"]`; the title comes from
  `[data-e2e-locator="question-title"]`.
- The toolbar buttons are `console-run-button` and `console-submit-button`.
- The script is `@noframes`, runs at `document-start`, and guards against
  Cloudflare challenge pages with `hasProblemUi()`.

## AI models

The default model is `gpt-oss-120b`. It produced the verified knapsack solution
for the daily problem and is the only model used by default for generation.

Fallback order:

```
gpt-oss-120b -> gpt-5.4-mini -> mistral-small-4 -> gemma-4-31b
```

The proxy currently exposes:

| Model ID | Provider | Reasoning |
|----------|----------|-----------|
| `gpt-oss-120b` | Tinfoil | yes |
| `gpt-5.4-mini` | OpenAI | yes |
| `gpt-5.4-nano` | OpenAI | yes |
| `claude-haiku-4-5` | Anthropic | no |
| `gemma-4-31b` | Google | no |
| `mistral-small-4` | Mistral AI | no |
| `mistral-small-2603` | Mistral AI | no |

Model availability changes without notice. If a model returns an empty response
or an HTTP error, the next model is tried.

### Self-hosting the proxy

The public proxy is shared and can be rate limited. Deploy your own Cloudflare
Worker for a separate quota:

```bash
cd duckduckgo-api
npm install
wrangler login
wrangler deploy
```

Then point the userscript at your worker URL. See
[`duckduckgo-api/README.md`](duckduckgo-api/README.md) for the API key option and
endpoint details.

## Configuration

There is no separate settings window in the LeetCode build. Defaults are defined
in `DEFAULT_SETTINGS` inside `userscript.user.js`, persisted in
`localStorage` under `leetcode_ai_settings_v2`, and can be changed from the page
console:

```js
LeetCodeAI.saveSettings({
  ...LeetCodeAI.settings,
  duckduckgoModel: 'gpt-oss-120b',
  autoSolverAutoSubmit: true,
  autoSolverMaxRetries: 2,
  autoSolverMaxSkips: 5,
});
```

Reload the page after changing settings.

| Setting | Default | Meaning |
|---------|---------|---------|
| `enableAISolver` | `true` | Show the AI Solution button and allow generation. |
| `aiProvider` | `duckduckgo` | AI provider. |
| `duckduckgoModel` | `gpt-oss-120b` | Preferred model. |
| `duckduckgoApiUrl` | public worker | Proxy base URL. |
| `autoSolverAutoSubmit` | `false` | Submit generated code automatically. |
| `autoSolverMaxRetries` | `2` | Attempts before a problem is skipped. |
| `autoSolverMaxSkips` | `5` | Consecutive skips before the auto loop stops. |
| `aiTemperature` | `0` | Sampling temperature. |
| `aiSystemPromptVersion` | `9` | Prompt migration version. |

Local storage keys:

| Key | Storage | Purpose |
|-----|---------|---------|
| `leetcode_ai_settings_v2` | `localStorage` | User settings. |
| `leetcode_bypass_disclaimer_accepted` | `localStorage` | One-time disclaimer acceptance. |
| `leetcode_autosolver_running` | `sessionStorage` | Auto-run flag across navigation. |
| `leetcode_autosolver_skipped` | `localStorage` | Skipped problems. |
| `leetcode_autosolver_solved` | `localStorage` | Solved problems. |

## Supported languages

The script resolves the language from LeetCode's language selector and maps it
to the correct editor language:

`C++`, `C`, `Java`, `Python 3`, `Python`, `C#`, `Go`, `Rust`, `JavaScript`,
`TypeScript`, `Kotlin`, `Swift`, `Scala`, `Ruby`, `PHP`, `Dart`, `MySQL`,
`MS SQL Server`, `Oracle SQL`, `PostgreSQL`, `Bash`.

LeetCode calls the submitted function or class directly. The prompt instructs
the model to keep the starter signature, avoid stdin/stdout, and return only the
final code block.

## Limitations

- **Login is required for Run/Submit.** Logged-out sessions can generate and
  insert code, but cannot obtain an accepted verdict.
- **AI output is not guaranteed.** Always review generated code before using it
  in a contest or graded setting.
- **Cloudflare challenges** can block headless browsers and occasionally the
  problem-list page. The script hides its UI when the problem interface is not
  present.
- **The public proxy is shared.** Heavy use can hit HTTP 429; self-host the
  worker or wait before retrying.
- **LeetCode DOM changes.** Selectors are current as of the verification date,
  but LeetCode can change its frontend at any time. The button is re-added every
  2.5 seconds as a safety net.
- **The auto solver is a browser automation tool.** It drives the page; it does
  not call LeetCode's private APIs.

## Troubleshooting

| Symptom | Check |
|---------|-------|
| AI button missing | Accept the disclaimer; make sure the page is a `/problems/<slug>/` page and not a Cloudflare challenge. |
| "Could not read the problem statement" | Open the Description tab and reload. |
| "Could not find the problem title" | Wait for LeetCode to finish rendering, then retry. |
| AI generation fails | Check the console for `[LeetCode AI]` messages. HTTP 429 means the shared proxy is rate limited; wait or self-host. |
| Code is not inserted | Confirm Monaco is loaded (`window.monaco` in the page console). |
| Auto mode stops with "Log in to LeetCode" | Log in to LeetCode, then enable Submit and start auto again. |
| Auto mode stops after several skips | Clear the skip list or raise `autoSolverMaxSkips`. |
| Wrong Answer on every attempt | The AI may be ignoring an edge case; open the problem, click AI Solution, and inspect the code before submitting. |

## Disclaimer

This script is provided **as is**, without warranty of any kind. The authors are
not responsible for any consequences of its use, including account restrictions,
submission outcomes, lost contest ratings, or violations of the LeetCode Terms
of Service. Automating interactions with LeetCode may violate its terms; use
this project at your own risk.

AI-generated solutions can be incorrect or inefficient. You are solely
responsible for reviewing, testing, and submitting any code. This project is for
educational purposes only.

## License

MIT. See [LICENSE](LICENSE).

## Credits

- Built for the LeetCode problem interface.
- AI transport: DuckDuckGo AI Chat through the Cloudflare Worker in
  [`duckduckgo-api/`](duckduckgo-api/).
- Original userscript foundation and AI-provider work: ToonTamilIndia and
  contributors.
