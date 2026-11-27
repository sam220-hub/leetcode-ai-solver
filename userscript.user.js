// ==UserScript==
// @name         LeetCode AI Solution Generator
// @namespace    https://github.com/sam220-hub/leetcode-ai-solver
// @version      2.1
// @description  AI solution button and auto-solver for LeetCode problems
// @author       ToonTamilIndia
// @match        https://leetcode.com/problems/*
// @match        https://leetcode.com/problemset/*
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      duckduckgo-api.toontamilindia.workers.dev
// @noframes
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // Never run inside cross-origin iframes (LeetCode embeds several).
    try {
        if (window.top !== window.self) return;
    } catch (error) {
        return;
    }

    // ============================================
    // SCRIPT VERSION & REMOTE URLs
    // ============================================
    const SCRIPT_VERSION = '2.1';
    const REMOTE_SCRIPT_URL = 'https://raw.githubusercontent.com/sam220-hub/leetcode-ai-solver/main/userscript.user.js';
    const DISCLAIMER_ACCEPTED_KEY = 'leetcode_bypass_disclaimer_accepted';

    // ============================================
    // UTILITY: Compare version strings
    // ============================================
    const compareVersions = (local, remote) => {
        const localParts = local.split('.').map(Number);
        const remoteParts = remote.split('.').map(Number);

        for (let i = 0; i < Math.max(localParts.length, remoteParts.length); i++) {
            const l = localParts[i] || 0;
            const r = remoteParts[i] || 0;
            if (r > l) return -1; // Remote is newer
            if (l > r) return 1;  // Local is newer
        }
        return 0; // Equal
    };

    // ============================================
    // VERSION CHECK
    // ============================================
    const checkForUpdate = async () => {
        try {
            const response = await fetch(REMOTE_SCRIPT_URL + '?t=' + Date.now(), {
                cache: 'no-store'
            });
            if (!response.ok) return null;

            const scriptText = await response.text();
            // Extract version from @version line
            const versionMatch = scriptText.match(/@version\s+(\d+\.\d+(?:\.\d+)?)/);
            if (versionMatch) {
                return versionMatch[1];
            }
        } catch (e) {
            console.log('[LeetCode Bypass] Version check error:', e);
        }
        return null;
    };

    // ============================================
    // SHOW MANDATORY UPDATE DIALOG
    // ============================================
    const showUpdateDialog = (remoteVersion) => {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.id = 'bypass-update-overlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.85);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
                z-index: 999999;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: 'VT323', monospace;
            `;

            overlay.innerHTML = `
                <div style="
                    background: rgba(15,15,15,0.97);
                    border-radius: 20px;
                    padding: 36px 32px;
                    max-width: 450px;
                    text-align: center;
                    box-shadow: 0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05) inset;
                    border: 1px solid rgba(239,68,68,0.3);
                    animation: bypassSlideIn 0.3s cubic-bezier(.34,1.56,.64,1) forwards;
                ">
                    <div style="margin-bottom: 16px;">
                        <svg viewBox="0 0 24 24" width="48" height="48" fill="#f44336">
                            <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"></path>
                        </svg>
                    </div>
                    <h2 style="margin:0 0 14px;font-size:26px;font-weight:800;font-family:'VT323',monospace;background:linear-gradient(90deg,#ef4444,#f97316);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">Update Required</h2>
                    <p style="color: #fff; margin: 0 0 8px 0; font-size: 18px;">
                        A new version of LeetCode Bypass is available!
                    </p>
                    <p style="color: #888; margin: 0 0 24px 0; font-size: 17px;">
                        Your version: <span style="color: #ff9800;">${SCRIPT_VERSION}</span><br>
                        Latest version: <span style="color: #4CAF50;">${remoteVersion}</span>
                    </p>
                    <p style="color: #ff9800; margin: 0 0 24px 0; font-size: 16px;">
                        You must update to continue using this script.
                    </p>
                    <div style="display: flex; gap: 12px; justify-content: center;">
                        <button id="bypass-update-btn" style="
                            background: linear-gradient(135deg,#22c55e,#16a34a);
                            color: white;
                            border: none;
                            padding: 11px 28px;
                            border-radius: 10px;
                            font-size: 17px;
                            font-weight: 700;
                            cursor: pointer;
                            font-family: 'VT323', monospace;
                            letter-spacing: 0.3px;
                            transition: transform 0.2s, box-shadow 0.2s;
                            box-shadow: 0 4px 16px rgba(34,197,94,0.3);
                        " onmouseover="this.style.transform='scale(1.04)'" onmouseout="this.style.transform='scale(1)'">Update Now</button>
                        <button id="bypass-update-close" style="
                            background: rgba(255,255,255,0.06);
                            color: #71717a;
                            border: 1px solid rgba(255,255,255,0.1);
                            padding: 11px 20px;
                            border-radius: 10px;
                            font-size: 17px;
                            font-family: 'VT323', monospace;
                            cursor: pointer;
                            transition: background 0.2s;
                        " onmouseover="this.style.background='rgba(255,255,255,0.1)'" onmouseout="this.style.background='rgba(255,255,255,0.06)'">Close (Disable Script)</button>
                    </div>
                </div>
            `;

            const addToBody = () => {
                document.body.appendChild(overlay);

                document.getElementById('bypass-update-btn').addEventListener('click', () => {
                    window.open(REMOTE_SCRIPT_URL, '_blank');
                });

                document.getElementById('bypass-update-close').addEventListener('click', () => {
                    overlay.remove();
                    resolve(false);
                });
            };

            if (document.body) {
                addToBody();
            } else {
                document.addEventListener('DOMContentLoaded', addToBody);
            }
        });
    };

    // ============================================
    // SHOW FIRST-TIME DISCLAIMER
    // ============================================
    const showDisclaimer = () => {
        return new Promise((resolve) => {
            // Check if already accepted. If storage is unavailable (sandboxed
            // frame), skip the disclaimer instead of breaking the script.
            let alreadyAccepted = false;
            try {
                alreadyAccepted = localStorage.getItem(DISCLAIMER_ACCEPTED_KEY) === 'true';
            } catch (error) {
                alreadyAccepted = true;
            }
            if (alreadyAccepted) {
                resolve(true);
                return;
            }

            const overlay = document.createElement('div');
            overlay.id = 'bypass-disclaimer-overlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
                z-index: 999999;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: 'VT323', monospace;
            `;

            overlay.innerHTML = `
                <div style="
                    background: rgba(15,15,15,0.97);
                    border-radius: 20px;
                    padding: 36px 32px;
                    max-width: 500px;
                    text-align: center;
                    box-shadow: 0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05) inset;
                    border: 1px solid rgba(249,115,22,0.35);
                    animation: bypassSlideIn 0.3s cubic-bezier(.34,1.56,.64,1) forwards;
                ">
                    <div style="margin-bottom: 16px;">
                        <svg viewBox="0 0 24 24" width="48" height="48" fill="#ff9800">
                            <path d="M12 2L1 21h22L12 2zm0 3.45L20.14 19H3.86L12 5.45zM13 17h-2v-2h2v2zm0-4h-2v-4h2v4z"></path>
                        </svg>
                    </div>
                    <h2 style="margin:0 0 14px;font-size:24px;font-weight:800;font-family:'VT323',monospace;background:linear-gradient(90deg,#f97316,#eab308);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">Disclaimer & Terms of Use</h2>
                    <div style="
                        background: rgba(255,255,255,0.04);
                        border: 1px solid rgba(255,255,255,0.08);
                        border-radius: 10px;
                        padding: 14px 16px;
                        margin-bottom: 18px;
                        text-align: left;
                        max-height: 200px;
                        overflow-y: auto;
                        font-size: 16px;
                        color: #a1a1aa;
                        line-height: 1.65;
                        font-family: 'VT323', monospace;
                    ">
                        <p style="margin: 0 0 12px 0;"><strong style="color: #f44336;">IMPORTANT - READ CAREFULLY:</strong></p>
                        <ul style="margin: 0; padding-left: 20px;">
                            <li style="margin-bottom: 8px;">This script is provided <strong>"AS IS"</strong> without any warranty of any kind.</li>
                            <li style="margin-bottom: 8px;">The author(s) are <strong>NOT RESPONSIBLE</strong> for any consequences arising from the use of this script, including but not limited to:
                                <ul style="margin-top: 4px; padding-left: 16px;">
                                    <li>Account restrictions or termination</li>
                                    <li>Submission outcomes or lost contest ratings</li>
                                    <li>Violations of the LeetCode Terms of Service</li>
                                    <li>Any other academic or professional consequences</li>
                                </ul>
                            </li>
                            <li style="margin-bottom: 8px;">This script automates interactions with LeetCode. LeetCode may restrict automated activity, so use it at your own risk.</li>
                            <li style="margin-bottom: 8px;">AI-generated solutions can be incorrect or inefficient. Review and test the code before relying on it.</li>
                            <li style="margin-bottom: 8px;">You are <strong>solely responsible</strong> for your actions and any consequences that may result.</li>
                            <li style="margin-bottom: 8px;">This project is for <strong>educational purposes only</strong>.</li>
                        </ul>
                    </div>
                    <p style="color: #888; margin: 0 0 20px 0; font-size: 15px;">
                        By clicking "I Accept", you confirm that you have read, understood, and agree to these terms.
                    </p>
                    <div style="display: flex; gap: 12px; justify-content: center;">
                        <button id="bypass-accept-btn" style="
                            background: linear-gradient(135deg,#22c55e,#16a34a);
                            color: white;
                            border: none;
                            padding: 11px 28px;
                            border-radius: 10px;
                            font-size: 17px;
                            font-weight: 700;
                            cursor: pointer;
                            font-family: 'VT323', monospace;
                            letter-spacing: 0.3px;
                            box-shadow: 0 4px 16px rgba(34,197,94,0.3);
                            transition: transform 0.2s;
                        " onmouseover="this.style.transform='scale(1.04)'" onmouseout="this.style.transform='scale(1)'">I Accept & Understand</button>
                        <button id="bypass-decline-btn" style="
                            background: rgba(255,255,255,0.06);
                            color: #71717a;
                            border: 1px solid rgba(255,255,255,0.1);
                            padding: 11px 20px;
                            border-radius: 10px;
                            font-size: 17px;
                            font-family: 'VT323', monospace;
                            cursor: pointer;
                            transition: background 0.2s;
                        " onmouseover="this.style.background='rgba(255,255,255,0.1)'" onmouseout="this.style.background='rgba(255,255,255,0.06)'">Decline</button>
                    </div>
                </div>
            `;

            const addToBody = () => {
                document.body.appendChild(overlay);

                // Use setTimeout to ensure elements are fully rendered (Firefox compatibility)
                setTimeout(() => {
                    const acceptBtn = document.getElementById('bypass-accept-btn');
                    const declineBtn = document.getElementById('bypass-decline-btn');

                    if (acceptBtn) {
                        acceptBtn.addEventListener('click', () => {
                            try { localStorage.setItem(DISCLAIMER_ACCEPTED_KEY, 'true'); } catch (error) { /* ignore */ }
                            overlay.remove();
                            resolve(true);
                        });
                    }

                    if (declineBtn) {
                        declineBtn.addEventListener('click', () => {
                            overlay.remove();
                            resolve(false);
                        });
                    }
                }, 0);
            };

            if (document.body) {
                addToBody();
            } else {
                document.addEventListener('DOMContentLoaded', addToBody);
            }
        });
    };

    // ============================================
    // INITIALIZATION CHECK (Kill Switch, Update, Disclaimer)
    // ============================================
    const initializeScript = async () => {
        // The remote update check pointed at the old SkillRack script and could
        // disable this LeetCode build whenever that file had a higher version.
        // Keep the LeetCode script independent: only gate on the disclaimer.
        const disclaimerAccepted = await showDisclaimer();
        if (!disclaimerAccepted) {
            console.log('[LeetCode Bypass] User declined disclaimer - script disabled');
            return false;
        }

        return true;
    };

    // Run initialization and only continue if all checks pass
    let scriptEnabled = false;
    let initCallbacks = [];

    // Register a callback to run when script is enabled
    const onScriptEnabled = (callback) => {
        if (scriptEnabled) {
            callback();
        } else {
            initCallbacks.push(callback);
        }
    };

    // We need to run async initialization but continue with the rest of the script
    // For features that run at document-start, we'll check scriptEnabled flag
    (async () => {
        scriptEnabled = await initializeScript();
        if (scriptEnabled) {
            console.log('[LeetCode Bypass] All checks passed - script enabled');
            // Run all registered callbacks
            initCallbacks.forEach(cb => {
                try { cb(); } catch (e) { console.error('[LeetCode Bypass] Callback error:', e); }
            });
            initCallbacks = [];
        }
    })();

    // ============================================
    // SETTINGS - Toggle features on/off
    // ============================================
    const DEFAULT_SETTINGS = {
        // Anti-cheat bypasses
        bypassTabDetection: true,
        bypassCopyPaste: true,
        bypassFullscreen: true,
        bypassMultiMonitor: true,
        blockTelemetry: true,
        enableDragDrop: true,
        enableTextSelection: true,
        enableContextMenu: true,
        enableFullScreenCopyMode: false,
        enablePopupMode: false,

        // AI Solution Generator
        enableAISolver: true,
        includePrePostCode: false,
        aiTemperature: 0,
        aiSystemPromptVersion: 9,
        aiSystemPrompt: `You are a World-Finalist competitive programmer solving a LeetCode problem.

Your output is pasted directly into the LeetCode code editor and judged against hidden tests.
Follow these rules exactly:

- Read the Constraints section before choosing an algorithm. The algorithm MUST handle the maximum constraints, not just the samples.
- If N can be 1000 or more, exponential (2^N), factorial, or subset/bitmask enumeration is forbidden. Use polynomial-time approaches (DP, knapsack, greedy, sorting, prefix sums, graphs, binary search, or two pointers).
- State the worst-case time and memory complexity to yourself and verify they fit the limits before writing code.
- Use the language of the current editor and keep the exact class/function signature from the starter code.
- Return ONLY one markdown code block fenced with triple backticks. No explanation before or after it.
- LeetCode calls your function/class directly: do NOT read from stdin and do NOT print to stdout.
- Keep all required imports, includes, helper classes, and nested types that the starter code needs.
- Never rename the given method or its parameters, and never change the return type.
- Use 64-bit integers (long long / long / int64) for sums, products, counters, and indices where overflow is possible.
- Handle edge cases: empty or single-element input, duplicates, negatives, zeros, and maximum constraints.
- Match the sample inputs and outputs exactly. If the statement and examples conflict, trust the examples.
- Do not use UNIX reserved identifiers such as head or tail as variable names when the language reserves them.

Emit only the final, complete, executable solution.`,
        aiProvider: "duckduckgo",
        geminiApiKey: "",
        geminiModel: "gemini-2.5-flash",
        openaiApiKey: "",
        openaiModel: "gpt-4o-mini",
        openrouterApiKey: "",
        openrouterModel: "z-ai/glm-5.2:free",
        puterModel: "gpt-5.4-nano",
        puterEnableReasoning: false,
        puterReasoningEffort: "low",

        // ========== DUCKDUCKGO SETTINGS (NEW) ==========
        duckduckgoModel: "gpt-oss-120b",
        duckduckgoApiUrl: "https://duckduckgo-api.toontamilindia.workers.dev",
        duckduckgoApiKey: "",
        duckduckgoIncludeReasoning: false,
        duckduckgoReasoningEffort: "low",
        // ================================================

        // ========== AUTO SOLVER SETTINGS ==========
        enableAutoSolver: false,
        // Automatically run the generated code (requires a logged-in LeetCode session)
        autoSolverAutoSubmit: false,
        // Advanced Mode: submit the solution straight through the site's API request
        enableAdvancedMode: false,
        autoSolverMaxRetries: 2,
        autoSolverDelay: 500,
        // After this many problems skipped in a row (no pass in between) the auto solver stops
        autoSolverMaxSkips: 5,
        // ==========================================

        // ========== SOLUTIONS SOURCE SETTINGS ==========
        enableLocalServer: true,
        localServerUrl: "https://raw.githubusercontent.com/sam220-hub/leetcode-ai-solver/main",
        localServerTimeout: 5000,
        // ==========================================

        // ========== FIND INCOMPLETE SETTINGS ==========
        enableFindIncomplete: true,
        // ===============================================
    };

    // Load settings from localStorage or use defaults
    const SETTINGS_KEY = 'leetcode_ai_settings_v2';
    const LEGACY_SETTINGS_KEY = 'skillrack_bypass_settings';

    const loadSettings = () => {
        try {
            const raw = localStorage.getItem(SETTINGS_KEY) || localStorage.getItem(LEGACY_SETTINGS_KEY);
            if (raw) {
                const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };

                // LeetCode build migration. The previous file was a SkillRack script,
                // so a saved "enableAISolver: false" must not hide the new AI button.
                if (!merged.leetcodeBuildMigrated) {
                    merged.enableAISolver = true;
                    merged.aiProvider = 'duckduckgo';
                    merged.leetcodeBuildMigrated = true;
                }

                // Refresh prompts from older builds; these versions produced
                // exponential solutions that ignored the stated constraints.
                if (!merged.aiSystemPromptVersion || merged.aiSystemPromptVersion < 9) {
                    merged.aiSystemPrompt = DEFAULT_SETTINGS.aiSystemPrompt;
                    merged.aiSystemPromptVersion = 9;
                }

                // Normalise retired/weak model ids. claude-haiku-4-5 was the old
                // default but ignored constraints and emitted 2^n bitmask code.
                const retiredDdgModels = ['gpt-4o-mini', 'gpt-5-mini', 'llama-4-scout', 'mistral-small-3', 'mixtral-small-3', 'claude-haiku-4-5'];
                if (!merged.duckduckgoModel || retiredDdgModels.includes(merged.duckduckgoModel)) {
                    merged.duckduckgoModel = DEFAULT_SETTINGS.duckduckgoModel;
                }
                if (!merged.duckduckgoApiUrl) merged.duckduckgoApiUrl = DEFAULT_SETTINGS.duckduckgoApiUrl;
                if (!merged.autoSolverMaxRetries || merged.autoSolverMaxRetries < 1) merged.autoSolverMaxRetries = 2;
                if (!merged.autoSolverMaxSkips || merged.autoSolverMaxSkips < 1) merged.autoSolverMaxSkips = 5;
                if (merged.autoSolverAutoSubmit === undefined) merged.autoSolverAutoSubmit = false;
                return merged;
            }
        } catch (e) {
            console.log('[LeetCode AI] Failed to load settings:', e);
        }
        return { ...DEFAULT_SETTINGS, leetcodeBuildMigrated: true };
    };

    const saveSettings = (settings) => {
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        } catch (e) {
            console.log('[LeetCode AI] Failed to save settings:', e);
        }
    };

    let SETTINGS = loadSettings();

    // Small inline SVG icons for UI strings (no emoji anywhere in the interface)
    const svgIcon = (path, color) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="${color}" style="vertical-align:-2px;margin-right:4px;" aria-hidden="true"><path d="${path}"/></svg>`;
    const UI_ICON = {
        check: svgIcon('M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z', '#4CAF50'),
        cross: svgIcon('M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z', '#f44336'),
        warn: svgIcon('M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z', '#FF9800'),
        trophy: svgIcon('M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z', '#FFC107'),
        star: svgIcon('M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z', '#FFC107'),
    };

    const notifyPopup = (message) => {
        if (!SETTINGS.enablePopupMode) {
            console.warn('[Popup disabled]', message);
            return;
        }
        alert(message);
    };

    const FULLSCREEN_COPY_PROMPT = '\n\nReturn a structured answer with: Summary, Inputs, Outputs, Constraints, Approach, Complexity, and Final Solution.';

    // ============================================
    // LEETCODE HELPERS
    // ============================================
    const qs = (selector, root = document) => root.querySelector(selector);
    const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // With @grant, Tampermonkey runs the userscript in a sandbox. Page globals
    // such as window.monaco live on unsafeWindow, not on the sandbox window.
    const pageWindow = (() => {
        try {
            return typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        } catch (error) {
            return window;
        }
    })();

    const isProblemPage = () => /^\/problems\/[^/]+/.test(location.pathname);
    const isProblemSetPage = () => /^\/problemset(\/|$)/.test(location.pathname) || location.pathname === '/problems';
    const hasProblemUi = () => !!(qs('[data-e2e-locator="question-title"]') || qs('.text-title-large'));

    const getMonacoApi = () => {
        if (pageWindow.monaco && pageWindow.monaco.editor) return pageWindow.monaco;
        if (pageWindow.MonacoEnvironment && pageWindow.MonacoEnvironment.monaco) return pageWindow.MonacoEnvironment.monaco;
        if (window.monaco && window.monaco.editor) return window.monaco;
        if (window.MonacoEnvironment && window.MonacoEnvironment.monaco) return window.MonacoEnvironment.monaco;
        return null;
    };

    const getEditorModel = () => {
        const monaco = getMonacoApi();
        if (!monaco || !monaco.editor || typeof monaco.editor.getModels !== 'function') return null;
        const models = monaco.editor.getModels();
        if (!models || !models.length) return null;
        // LeetCode uses one Monaco model for the solution and an additional
        // "plaintext" model for the custom testcase input.
        return models.find((model) => model.getLanguageId() !== 'plaintext') || models[0];
    };

    const waitForEditorModel = async (timeout = 20000) => {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            const model = getEditorModel();
            if (model && typeof model.getValue === 'function' && model.getValue().length > 0) return model;
            await wait(300);
        }
        return getEditorModel();
    };

    const LANGUAGES = {
        cpp: { name: 'C++', fence: 'cpp' },
        c: { name: 'C', fence: 'c' },
        java: { name: 'Java', fence: 'java' },
        python: { name: 'Python 3', fence: 'python' },
        python3: { name: 'Python 3', fence: 'python' },
        python2: { name: 'Python', fence: 'python' },
        csharp: { name: 'C#', fence: 'csharp' },
        golang: { name: 'Go', fence: 'go' },
        go: { name: 'Go', fence: 'go' },
        rust: { name: 'Rust', fence: 'rust' },
        javascript: { name: 'JavaScript', fence: 'javascript' },
        typescript: { name: 'TypeScript', fence: 'typescript' },
        kotlin: { name: 'Kotlin', fence: 'kotlin' },
        swift: { name: 'Swift', fence: 'swift' },
        scala: { name: 'Scala', fence: 'scala' },
        ruby: { name: 'Ruby', fence: 'ruby' },
        php: { name: 'PHP', fence: 'php' },
        dart: { name: 'Dart', fence: 'dart' },
        mysql: { name: 'MySQL', fence: 'sql' },
        mssql: { name: 'MS SQL Server', fence: 'sql' },
        oraclesql: { name: 'Oracle SQL', fence: 'sql' },
        postgresql: { name: 'PostgreSQL', fence: 'sql' },
        bash: { name: 'Bash', fence: 'bash' },
    };

    const resolveLanguage = (raw) => {
        const key = String(raw || '').toLowerCase().trim();
        if (LANGUAGES[key]) return { id: key, ...LANGUAGES[key] };

        const button = qs('[data-e2e-locator="lang-selector-button"]');
        const buttonText = button ? (button.innerText || '').trim().toLowerCase() : '';
        if (buttonText) {
            for (const [id, info] of Object.entries(LANGUAGES)) {
                if (info.name.toLowerCase() === buttonText || id === buttonText) return { id, ...info };
            }
        }
        return { id: 'cpp', ...LANGUAGES.cpp };
    };

    const getSelectedLanguage = () => {
        const model = getEditorModel();
        return resolveLanguage(model ? model.getLanguageId() : '');
    };

    const getProblemContext = () => {
        const titleEl = qs('[data-e2e-locator="question-title"]') || qs('.text-title-large') || qs('h1');
        const rawTitle = titleEl ? (titleEl.innerText || titleEl.textContent || '').trim() : '';
        const pageTitle = (document.title || '').replace(/\s*-\s*LeetCode\s*$/i, '').trim();
        const title = rawTitle || pageTitle;

        const descEl = qs('[data-track-load="description_content"]')
            || qs('[data-qd-rendered-description]')
            || qs('.elfjS')
            || qs('.question-content');

        let description = descEl ? (descEl.innerText || descEl.textContent || '').trim() : '';
        if (!description) {
            // Last-resort fallback: find the smallest block that contains the
            // examples but is not the whole page.
            const candidates = qsa('div, section, article').filter((el) => {
                const text = el.innerText || '';
                return text.includes('Example') && text.length > 250 && text.length < 15000 && !text.includes('Description\nEditorial');
            });
            candidates.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length);
            description = candidates.length ? candidates[0].innerText.trim() : '';
        }

        const slug = (location.pathname.match(/\/problems\/([^/]+)/) || [])[1] || '';
        const idMatch = title.match(/^\s*(\d+)\./);
        return { title, description, slug, id: idMatch ? idMatch[1] : null };
    };

    const readEditorCode = () => {
        const model = getEditorModel();
        return model ? model.getValue() : '';
    };

    const setEditorCode = (code) => {
        const model = getEditorModel();
        if (model) {
            try {
                model.setValue(code);
                if (model.getValue().trim() === code.trim()) return true;
            } catch (error) {
                console.warn('[LeetCode AI] Monaco setValue failed:', error);
            }
        }

        // Fallback for environments where Monaco is not exposed.
        const textarea = qs('.monaco-editor textarea.inputarea') || qs('textarea');
        if (textarea) {
            try {
                textarea.focus();
                document.execCommand('selectAll', false, null);
                document.execCommand('insertText', false, code);
                return true;
            } catch (error) {
                console.warn('[LeetCode AI] textarea injection failed:', error);
            }
        }
        return false;
    };

    const injectCodeToActiveEditor = setEditorCode;

    // ============================================
    // TOASTS
    // ============================================
    let toastTimer = null;
    const showToast = (message, type = 'info', duration = 5000) => {
        if (!document.body) return;
        let toast = document.getElementById('leetcode-ai-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'leetcode-ai-toast';
            toast.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9999999;max-width:min(560px,92vw);padding:10px 16px;border-radius:8px;font:13px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.35);transition:opacity .2s;pointer-events:none;';
            document.body.appendChild(toast);
        }
        const colors = { info: '#2563eb', success: '#16a34a', warning: '#d97706', error: '#dc2626' };
        toast.style.background = colors[type] || colors.info;
        toast.textContent = message;
        toast.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, duration);
    };

    // ============================================
    // AI RESPONSE -> CODE
    // ============================================
    const extractCode = (response, language) => {
        if (!response || typeof response !== 'string') return '';

        const fenceRe = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
        const blocks = [];
        let match;
        while ((match = fenceRe.exec(response)) !== null) {
            blocks.push({
                tag: (match[1] || '').trim().toLowerCase(),
                code: (match[2] || '').trim(),
                index: match.index,
            });
        }

        if (!blocks.length) {
            const loose = response.match(/```[^\n`]*\s*([\s\S]*?)```/);
            if (loose) blocks.push({ tag: '', code: (loose[1] || '').trim(), index: loose.index || 0 });
        }

        if (blocks.length) {
            const wanted = [language && language.fence, 'cpp', 'c', 'java', 'python', 'python3', 'go', 'rust', 'javascript', 'typescript', 'sql'];
            let chosen = blocks.find((block) => block.tag && wanted.includes(block.tag));
            if (!chosen) chosen = blocks.slice().sort((a, b) => b.code.length - a.code.length)[0];
            return chosen.code.trim();
        }

        // No fence at all: strip a conversational prefix if one is present.
        let text = response.trim();
        const lines = text.split(/\r?\n/);
        const codeStart = lines.findIndex((line) => /^\s*(?:#include|using\s+namespace|import\s+|package\s+|class\s+|public\s+|private\s+|def\s+|func\s+|impl\s+|fn\s+|SELECT\b|WITH\b|const\s+\w+\s*=|let\s+\w+\s*=|var\s+\w+\s*=)/i.test(line));
        if (codeStart > 0) text = lines.slice(codeStart).join('\n');
        return text.replace(/^```[a-z0-9+#]*\s*/i, '').replace(/```\s*$/i, '').trim();
    };

    // ============================================
    // AI PROVIDER (keyless DuckDuckGo proxy)
    // ============================================
    const AI_TIMEOUT_MS = 60000;

    const gmRequest = (details) => new Promise((resolve, reject) => {
        try {
            GM_xmlhttpRequest({
                method: details.method || 'POST',
                url: details.url,
                headers: details.headers || {},
                data: details.data,
                timeout: details.timeout || AI_TIMEOUT_MS,
                onload: (response) => {
                    if (response.status >= 200 && response.status < 300) {
                        resolve({ status: response.status, text: response.responseText || '' });
                    } else {
                        reject(new Error(`HTTP ${response.status}: ${String(response.responseText || '').slice(0, 200)}`));
                    }
                },
                onerror: (response) => reject(new Error('Network error' + (response && response.error ? `: ${response.error}` : ''))),
                ontimeout: () => reject(new Error('Request timed out')),
                onabort: () => reject(new Error('Request aborted')),
            });
        } catch (error) {
            reject(error);
        }
    });

    const postAIRequest = async (url, payload) => {
        // GM_xmlhttpRequest bypasses the page's Content-Security-Policy and CORS.
        // This is required because LeetCode's CSP only allows connections to
        // leetcode.com and challenges.cloudflare.com.
        if (typeof GM_xmlhttpRequest === 'function') {
            const response = await gmRequest({
                method: 'POST',
                url,
                headers: { 'Content-Type': 'application/json' },
                data: JSON.stringify(payload),
                timeout: AI_TIMEOUT_MS,
            });
            return response.text;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal,
            });
            const text = await response.text();
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.slice(0, 200)}`);
            return text;
        } finally {
            clearTimeout(timer);
        }
    };

    const generateWithDuckDuckGo = async (prompt) => {
        const preferred = SETTINGS.duckduckgoModel || 'gpt-oss-120b';
        const models = Array.from(new Set([preferred, 'gpt-oss-120b', 'gpt-5.4-mini', 'mistral-small-4', 'gemma-4-31b']));
        const baseUrl = (SETTINGS.duckduckgoApiUrl || 'https://duckduckgo-api.toontamilindia.workers.dev').replace(/\/+$/, '');
        const apiUrl = baseUrl.endsWith('/chat') ? baseUrl : baseUrl + '/chat';
        let lastError = null;

        for (const model of models) {
            try {
                const text = await postAIRequest(apiUrl, {
                    messages: [{ role: 'user', content: prompt }],
                    model,
                });
                const data = JSON.parse(text);
                const content = data && data.choices && data.choices[0] && data.choices[0].message
                    ? data.choices[0].message.content
                    : '';
                if (!content || !content.trim()) throw new Error('Empty response from AI');
                return content;
            } catch (error) {
                lastError = error;
                console.warn(`[LeetCode AI] Model "${model}" failed:`, error.message);
            }
        }

        throw lastError || new Error('No AI model is currently available');
    };

    // ============================================
    // AI SOLUTION GENERATOR
    // ============================================
    let isAiGenerationInProgress = false;
    let lastInjectedSolution = null;

    const setAIButtonLabel = (label) => {
        const button = document.getElementById('ai-solution-btn');
        if (!button) return;
        const labelEl = button.querySelector('[data-ai-label]');
        if (labelEl) labelEl.textContent = label;
        button.disabled = label === 'Generating...';
        button.style.opacity = button.disabled ? '0.7' : '1';
    };

    const generateAISolution = async (options = {}) => {
        const { auto = false, feedback = '' } = options;

        if (isAiGenerationInProgress) {
            showToast('AI generation is already running.', 'info', 2500);
            return null;
        }
        if (!SETTINGS.enableAISolver) {
            showToast('The AI solver is disabled in settings.', 'warning');
            return null;
        }

        const context = getProblemContext();
        if (!context.title) {
            showToast('Could not find the problem title. Open a LeetCode problem first.', 'error');
            return null;
        }
        if (!context.description) {
            showToast('Could not read the problem statement. Make sure the Description tab is open.', 'error');
            return null;
        }

        isAiGenerationInProgress = true;
        setAIButtonLabel('Generating...');
        if (!auto) showToast('Generating a solution...', 'info', 20000);

        try {
            // Wait for Monaco so the prompt contains the real starter signature.
            await waitForEditorModel(15000);
            const language = getSelectedLanguage();
            const starterCode = readEditorCode();
            if (!auto) showToast(`Generating a ${language.name} solution...`, 'info', 20000);
            const systemPrompt = (SETTINGS.aiSystemPrompt || DEFAULT_SETTINGS.aiSystemPrompt || '').trim();
            const prompt = [
                systemPrompt,
                '',
                `Language: ${language.name}`,
                `Problem: ${context.title}`,
                '',
                'Problem statement and examples:',
                context.description.slice(0, 18000),
                '',
                'Current editor starter code (keep its exact class/function signature):',
                starterCode.slice(0, 9000) || '(the editor is empty; write a complete solution for the requested language)',
                '',
                feedback ? `The previous attempt was rejected with: ${feedback}. Fix that and return a better solution.` : '',
                'Return ONLY the complete code that should replace the editor contents, inside one fenced code block.',
            ].filter(Boolean).join('\n');

            const response = await generateWithDuckDuckGo(prompt);
            const code = extractCode(response, language);

            if (!code || code.length < 5) throw new Error('The AI response did not contain usable code.');
            if (!setEditorCode(code)) throw new Error('Could not write the code into the LeetCode editor.');

            lastInjectedSolution = code;
            showToast(`AI solution inserted into the ${language.name} editor.`, 'success');
            setAIButtonLabel('Inserted');
            setTimeout(() => setAIButtonLabel('AI Solution'), 2500);
            return code;
        } catch (error) {
            console.error('[LeetCode AI] Generation failed:', error);
            showToast(`AI generation failed: ${error.message}`, 'error', 7000);
            setAIButtonLabel('AI Solution');
            return null;
        } finally {
            isAiGenerationInProgress = false;
        }
    };

    // ============================================
    // AI SOLUTION BUTTON
    // ============================================
    const AI_BUTTON_ID = 'ai-solution-btn';
    const AI_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:block;fill:currentColor;flex:none;"><path d="M12 2a3 3 0 0 1 3 3v1.06a6.002 6.002 0 0 1 3.94 3.94H20a3 3 0 1 1 0 6h-1.06a6.002 6.002 0 0 1-3.94 3.94V21a3 3 0 1 1-6 0v-1.06A6.002 6.002 0 0 1 5.06 16H4a3 3 0 1 1 0-6h1.06A6.002 6.002 0 0 1 9 6.06V5a3 3 0 0 1 3-3Zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/></svg>';

    const findLeetCodeToolbar = () => {
        const runButton = qs('[data-e2e-locator="console-run-button"]');
        const submitButton = qs('[data-e2e-locator="console-submit-button"]');
        if (!runButton && !submitButton) return null;

        if (runButton && submitButton) {
            let el = runButton;
            while (el && !el.contains(submitButton)) el = el.parentElement;
            if (el) return el;
        }

        const anchor = runButton || submitButton;
        return anchor.parentElement && anchor.parentElement.parentElement
            ? anchor.parentElement.parentElement.parentElement
            : anchor.parentElement;
    };

    const TOOLBAR_BUTTON_STYLE = 'display:inline-flex;align-items:center;gap:6px;height:28px;margin-left:8px;padding:0 10px;border:0;border-radius:6px;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;font:600 12px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 1px 4px rgba(79,70,229,.35);line-height:1;';
    const FLOATING_BUTTON_STYLE = 'position:fixed;right:16px;bottom:64px;z-index:99999;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border:0;border-radius:8px;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;font:600 13px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 6px 18px rgba(79,70,229,.45);line-height:1;';

    const ensureAISolutionButton = () => {
        if (!SETTINGS.enableAISolver) return;

        const existing = document.getElementById(AI_BUTTON_ID);
        if (!isProblemPage() || !hasProblemUi()) {
            if (existing) existing.remove();
            return;
        }

        const toolbar = findLeetCodeToolbar();

        // LeetCode renders the Run/Submit toolbar after the script starts. If the
        // button was created as a floating fallback, move it into the real
        // toolbar as soon as the toolbar exists.
        if (existing && existing.isConnected) {
            if (toolbar && !toolbar.contains(existing)) {
                toolbar.appendChild(existing);
                existing.style.cssText = TOOLBAR_BUTTON_STYLE;
                console.log('[LeetCode AI] AI Solution button moved into the code toolbar');
            }
            return;
        }

        const button = document.createElement('button');
        button.id = AI_BUTTON_ID;
        button.type = 'button';
        button.title = 'Generate a solution with AI (LeetCode AI Solution Generator)';
        button.innerHTML = `${AI_ICON}<span data-ai-label>AI Solution</span>`;
        button.style.cssText = toolbar ? TOOLBAR_BUTTON_STYLE : FLOATING_BUTTON_STYLE;

        button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            generateAISolution();
        });

        if (toolbar) {
            toolbar.appendChild(button);
            console.log('[LeetCode AI] AI Solution button added to the code toolbar');
        } else if (document.body) {
            document.body.appendChild(button);
            console.log('[LeetCode AI] AI Solution button added as a floating button');
        }
    };

    // ============================================
    // AUTO SOLVER
    // ============================================
    const AutoSolver = (function () {
        const RUNNING_KEY = 'leetcode_autosolver_running';
        const SKIP_KEY = 'leetcode_autosolver_skipped';
        const SOLVED_KEY = 'leetcode_autosolver_solved';
        const PANEL_ID = 'leetcode-autosolver-panel';
        const LIST_PANEL_ID = 'leetcode-autosolver-list-panel';

        let busy = false;
        let panel = null;
        let listPanel = null;
        let statusEl = null;
        let dotEl = null;
        let autoButton = null;
        let submitButton = null;
        let clearButton = null;
        let listStatusEl = null;

        const loadMap = (key) => {
            try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (error) { return {}; }
        };
        const saveMap = (key, value) => {
            try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* ignore */ }
        };
        const loadSkipped = () => loadMap(SKIP_KEY);
        const loadSolved = () => loadMap(SOLVED_KEY);
        const isSkipped = (slug) => !!(slug && loadSkipped()[slug]);
        const isSolved = (slug) => !!(slug && loadSolved()[slug]);
        const markSkipped = (slug, title, reason) => {
            if (!slug) return;
            const map = loadSkipped();
            map[slug] = { title: title || '', reason: reason || 'failed', ts: Date.now() };
            saveMap(SKIP_KEY, map);
        };
        const markSolved = (slug) => {
            if (!slug) return;
            const map = loadSolved();
            map[slug] = { ts: Date.now() };
            saveMap(SOLVED_KEY, map);
        };
        const clearSkipped = () => {
            saveMap(SKIP_KEY, {});
            try { localStorage.removeItem(SKIP_KEY); } catch (error) { /* ignore */ }
            refreshControls();
        };

        const isRunning = () => {
            try { return sessionStorage.getItem(RUNNING_KEY) === '1'; } catch (error) { return false; }
        };
        const setRunning = (value) => {
            try {
                if (value) sessionStorage.setItem(RUNNING_KEY, '1');
                else sessionStorage.removeItem(RUNNING_KEY);
            } catch (error) { /* ignore */ }
            refreshControls();
        };

        const buttonStyle = (background) => `padding:5px 8px;border:0;border-radius:5px;background:${background};color:#fff;font:600 11px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;white-space:nowrap;`;

        const updateStatus = (message, tone = 'info') => {
            const colors = { info: '#38bdf8', success: '#4ade80', warning: '#fbbf24', error: '#f87171' };
            if (statusEl) statusEl.textContent = message;
            if (dotEl) dotEl.style.background = colors[tone] || colors.info;
            console.log('[AutoSolver] ' + message);
        };

        const refreshControls = () => {
            if (autoButton) {
                autoButton.textContent = isRunning() ? 'Auto: ON' : 'Auto: OFF';
                autoButton.style.background = isRunning() ? '#16a34a' : '#475569';
            }
            if (submitButton) {
                submitButton.textContent = SETTINGS.autoSolverAutoSubmit ? 'Submit: ON' : 'Submit: OFF';
                submitButton.style.background = SETTINGS.autoSolverAutoSubmit ? '#2563eb' : '#475569';
            }
            if (clearButton) {
                const count = Object.keys(loadSkipped()).length;
                clearButton.textContent = `Clear skips (${count})`;
                clearButton.disabled = count === 0;
                clearButton.style.opacity = count === 0 ? '0.5' : '1';
            }
        };

        const ensurePanel = () => {
            if (!isProblemPage() || !document.body) return;
            if (document.getElementById(PANEL_ID)) {
                panel = document.getElementById(PANEL_ID);
                statusEl = panel.querySelector('[data-role="status"]');
                dotEl = panel.querySelector('[data-role="dot"]');
                autoButton = panel.querySelector('[data-action="auto"]');
                submitButton = panel.querySelector('[data-action="submit"]');
                clearButton = panel.querySelector('[data-action="clear"]');
                return;
            }

            panel = document.createElement('div');
            panel.id = PANEL_ID;
            panel.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:999998;width:260px;padding:10px 12px;border-radius:10px;background:rgba(15,23,42,.96);color:#e2e8f0;border:1px solid rgba(148,163,184,.25);box-shadow:0 10px 30px rgba(0,0,0,.35);font:12px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;';
            panel.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                    <strong style="font-size:12px;letter-spacing:.2px;color:#f8fafc;">LeetCode Auto Solver</strong>
                    <span data-role="dot" style="width:8px;height:8px;border-radius:50%;background:#38bdf8;display:inline-block;flex:none;"></span>
                </div>
                <div data-role="status" style="min-height:34px;color:#cbd5e1;margin-bottom:8px;">Idle. Click Auto to generate and solve the current problem.</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" data-action="solve" style="${buttonStyle('#7c3aed')}">Solve now</button>
                    <button type="button" data-action="auto" style="${buttonStyle('#475569')}">Auto: OFF</button>
                    <button type="button" data-action="submit" style="${buttonStyle('#475569')}">Submit: OFF</button>
                    <button type="button" data-action="skip" style="${buttonStyle('#b45309')}">Skip</button>
                    <button type="button" data-action="clear" style="${buttonStyle('#475569')}">Clear skips</button>
                </div>
            `;
            document.body.appendChild(panel);

            statusEl = panel.querySelector('[data-role="status"]');
            dotEl = panel.querySelector('[data-role="dot"]');
            autoButton = panel.querySelector('[data-action="auto"]');
            submitButton = panel.querySelector('[data-action="submit"]');
            clearButton = panel.querySelector('[data-action="clear"]');

            panel.querySelector('[data-action="solve"]').addEventListener('click', () => {
                if (busy) { showToast('The auto solver is busy.', 'info', 2000); return; }
                busy = true;
                updateStatus('Generating a solution...', 'info');
                generateAISolution().then((code) => {
                    if (code) updateStatus('Solution inserted. Use Submit to judge it.', 'success');
                    else updateStatus('Generation failed. Check the toast for details.', 'error');
                    busy = false;
                });
            });

            autoButton.addEventListener('click', () => toggleAuto());
            submitButton.addEventListener('click', () => {
                SETTINGS.autoSolverAutoSubmit = !SETTINGS.autoSolverAutoSubmit;
                saveSettings(SETTINGS);
                refreshControls();
                updateStatus(SETTINGS.autoSolverAutoSubmit
                    ? 'Auto-submit is ON. A logged-in LeetCode session is required.'
                    : 'Auto-submit is OFF. The solver will insert code only.', 'info');
            });
            clearButton.addEventListener('click', () => {
                clearSkipped();
                updateStatus('Skip list cleared.', 'success');
            });
            panel.querySelector('[data-action="skip"]').addEventListener('click', () => skipCurrent());

            refreshControls();
        };

        const removePanel = () => {
            if (panel) panel.remove();
            panel = null;
            statusEl = null;
            dotEl = null;
            autoButton = null;
            submitButton = null;
            clearButton = null;
        };

        const ensureListPanel = () => {
            if (!isProblemSetPage() || !document.body) return;
            if (document.getElementById(LIST_PANEL_ID)) {
                listPanel = document.getElementById(LIST_PANEL_ID);
                listStatusEl = listPanel.querySelector('[data-role="list-status"]');
                return;
            }

            listPanel = document.createElement('div');
            listPanel.id = LIST_PANEL_ID;
            listPanel.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:999998;width:250px;padding:10px 12px;border-radius:10px;background:rgba(15,23,42,.96);color:#e2e8f0;border:1px solid rgba(148,163,184,.25);box-shadow:0 10px 30px rgba(0,0,0,.35);font:12px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;';
            listPanel.innerHTML = `
                <div style="font-weight:700;color:#f8fafc;margin-bottom:6px;">LeetCode Auto Solver</div>
                <div data-role="list-status" style="color:#cbd5e1;margin-bottom:8px;">Scan the problem list and start from the first non-skipped problem.</div>
                <button type="button" data-action="start-list" style="${buttonStyle('#7c3aed')}">Auto solve from list</button>
            `;
            document.body.appendChild(listPanel);
            listStatusEl = listPanel.querySelector('[data-role="list-status"]');
            listPanel.querySelector('[data-action="start-list"]').addEventListener('click', () => startFromList());
        };

        const removeListPanel = () => {
            if (listPanel) listPanel.remove();
            listPanel = null;
            listStatusEl = null;
        };

        const getListProblems = () => {
            const seen = new Set();
            return qsa('a[href*="/problems/"]')
                .map((anchor) => {
                    const href = anchor.getAttribute('href') || '';
                    const slug = (href.match(/\/problems\/([^/?#]+)/) || [])[1] || '';
                    const row = anchor.closest('[role="row"]') || anchor.closest('tr') || anchor.closest('div');
                    return {
                        slug,
                        href: slug ? `/problems/${slug}/` : href,
                        text: (anchor.innerText || '').trim(),
                        rowText: row ? (row.innerText || '') : '',
                        row,
                    };
                })
                .filter((item) => {
                    if (!item.slug || seen.has(item.slug)) return false;
                    seen.add(item.slug);
                    if (!/\d+\s*\./.test(item.rowText || item.text)) return false;
                    if (isSkipped(item.slug) || isSolved(item.slug)) return false;
                    return true;
                });
        };

        const startFromList = () => {
            const problems = getListProblems();
            if (!problems.length) {
                if (listStatusEl) listStatusEl.textContent = 'No problem rows found. Make sure the problem list has loaded.';
                showToast('No problem rows found on this page.', 'warning');
                return;
            }
            const next = problems[0];
            setRunning(true);
            if (listStatusEl) listStatusEl.textContent = `Opening ${next.text || next.slug}...`;
            showToast(`Opening ${next.text || next.slug}...`, 'info', 3000);
            location.assign(new URL(next.href, location.origin).href);
        };

        const waitForEditor = async (timeout) => {
            const model = await waitForEditorModel(timeout);
            return !!(model && typeof model.getValue === 'function' && model.getValue().length > 0);
        };

        const waitForResult = async (timeout) => {
            const start = Date.now();
            while (Date.now() - start < timeout) {
                const text = document.body ? (document.body.innerText || '') : '';
                if (/You need to log in|log in \/ sign up to run or submit/i.test(text)) {
                    return { type: 'login' };
                }
                const failure = text.match(/Wrong Answer|Runtime Error|Compile Error|Time Limit Exceeded|Memory Limit Exceeded|Output Limit Exceeded/);
                if (failure) return { type: 'failed', message: failure[0] };
                if (/\bAccepted\b/.test(text)) return { type: 'success', message: 'Accepted' };
                await wait(500);
            }
            return { type: 'unknown' };
        };

        const nextProblemHref = () => {
            const candidates = [
                qs('[data-e2e-locator="nav-next"]'),
                qs('a[aria-label="Next problem"]'),
                qs('a[rel="next"]'),
            ].filter(Boolean);

            for (const candidate of candidates) {
                const href = candidate.getAttribute('href');
                if (href) return href;
                const anchor = candidate.querySelector('a[href*="/problems/"]');
                if (anchor) return anchor.getAttribute('href');
            }
            return null;
        };

        const goNextProblem = () => {
            const href = nextProblemHref();
            if (!href) {
                updateStatus('No next-problem link found. Stopping.', 'warning');
                setRunning(false);
                return false;
            }
            updateStatus('Moving to the next problem...', 'info');
            location.assign(new URL(href, location.origin).href);
            return true;
        };

        const runCode = async () => {
            const submitBtn = qs('[data-e2e-locator="console-submit-button"]');
            const runBtn = qs('[data-e2e-locator="console-run-button"]');
            const button = submitBtn || runBtn;
            if (!button) return { type: 'error', message: 'Run/Submit button not found' };
            button.click();
            updateStatus('Waiting for the LeetCode judge...', 'info');
            return waitForResult(60000);
        };

        const skipCurrent = async () => {
            const context = getProblemContext();
            if (context.slug) markSkipped(context.slug, context.title, 'manual skip');
            updateStatus('Added to the skip list.', 'warning');
            refreshControls();
            goNextProblem();
        };

        const runAuto = async () => {
            if (busy) return;
            if (!isProblemPage()) {
                updateStatus('Open a LeetCode problem to start.', 'warning');
                return;
            }

            busy = true;
            refreshControls();
            let attempts = 0;
            const maxAttempts = Math.max(1, Number(SETTINGS.autoSolverMaxRetries) || 2);
            let feedback = '';

            try {
                if (!hasProblemUi()) {
                    updateStatus('Waiting for the problem page to load...', 'info');
                    for (let i = 0; i < 30 && !hasProblemUi(); i++) await wait(500);
                    if (!hasProblemUi()) throw new Error('LeetCode did not finish loading (possible Cloudflare challenge).');
                }
                while (isRunning()) {
                    updateStatus('Waiting for the code editor...', 'info');
                    const ready = await waitForEditor(25000);
                    if (!ready) throw new Error('The LeetCode editor did not load.');

                    const editorCode = readEditorCode();
                    const canReuse = attempts === 0 && !feedback && lastInjectedSolution && editorCode === lastInjectedSolution;
                    let code = editorCode;
                    if (canReuse) {
                        updateStatus('Using the solution already inserted in the editor...', 'info');
                    } else {
                        updateStatus(`Generating solution (attempt ${attempts + 1}/${maxAttempts})...`, 'info');
                        code = await generateAISolution({ auto: true, feedback });
                    }
                    if (!code) throw new Error('AI generation failed. Check the AI connection.');

                    if (!SETTINGS.autoSolverAutoSubmit) {
                        updateStatus('Solution inserted. Enable Submit to automate judging.', 'success');
                        setRunning(false);
                        return;
                    }

                    const result = await runCode();

                    if (result.type === 'login') {
                        updateStatus('Log in to LeetCode to run or submit automatically.', 'warning');
                        showToast('Auto-submit needs a logged-in LeetCode session.', 'warning', 6000);
                        setRunning(false);
                        return;
                    }

                    if (result.type === 'success') {
                        const context = getProblemContext();
                        markSolved(context.slug);
                        updateStatus('Accepted. Moving to the next problem...', 'success');
                        await wait(1500);
                        goNextProblem();
                        return;
                    }

                    if (result.type === 'unknown' || result.type === 'error') {
                        updateStatus(result.message || 'The judge did not report a result.', 'warning');
                        setRunning(false);
                        return;
                    }

                    attempts++;
                    feedback = result.message || 'failed';
                    if (attempts >= maxAttempts) {
                        const context = getProblemContext();
                        markSkipped(context.slug, context.title, feedback);
                        updateStatus(`Skipped after ${attempts} attempts (${feedback}).`, 'warning');
                        await wait(900);
                        goNextProblem();
                        return;
                    }

                    updateStatus(`Attempt failed (${feedback}). Retrying...`, 'warning');
                    await wait(1200);
                }
            } catch (error) {
                console.error('[AutoSolver]', error);
                updateStatus(`Stopped: ${error.message}`, 'error');
                showToast(`Auto solver stopped: ${error.message}`, 'error', 7000);
                setRunning(false);
            } finally {
                busy = false;
                refreshControls();
            }
        };

        const toggleAuto = () => {
            if (isRunning()) {
                setRunning(false);
                updateStatus('Stopped by user.', 'warning');
                return;
            }
            setRunning(true);
            updateStatus('Starting auto solver...', 'info');
            runAuto();
        };

        const refreshUI = () => {
            if (isProblemPage() && hasProblemUi()) {
                ensurePanel();
                refreshControls();
                removeListPanel();
            } else if (isProblemSetPage()) {
                ensureListPanel();
                removePanel();
            } else {
                removePanel();
                removeListPanel();
            }
        };

        const handleRouteChange = () => {
            refreshUI();
            if (isProblemPage() && hasProblemUi() && isRunning() && !busy) {
                setTimeout(runAuto, 1200);
            }
        };

        const init = () => {
            refreshUI();
            if (isProblemPage() && isRunning()) {
                setTimeout(runAuto, 1500);
            }
        };

        return {
            init,
            handleRouteChange,
            refreshUI,
            toggle: toggleAuto,
            start: () => { setRunning(true); runAuto(); },
            stop: () => { setRunning(false); updateStatus('Stopped by user.', 'warning'); },
            isRunning,
            skipCurrent,
            clearSkipped,
            updateStatus,
        };
    })();

    // ============================================
    // INITIALISATION & REACT RERENDER WATCHERS
    // ============================================
    const startLeetCodeUI = () => {
        ensureAISolutionButton();
        AutoSolver.init();

        let scheduled = false;
        const scheduleRefresh = () => {
            if (scheduled) return;
            scheduled = true;
            setTimeout(() => {
                scheduled = false;
                ensureAISolutionButton();
                AutoSolver.refreshUI();
            }, 350);
        };

        if (document.body) {
            new MutationObserver(scheduleRefresh).observe(document.body, { childList: true, subtree: true });
        }

        // LeetCode is a SPA; keep the button alive across client-side navigation.
        let lastUrl = location.pathname + location.search;
        setInterval(() => {
            const current = location.pathname + location.search;
            if (current !== lastUrl) {
                lastUrl = current;
                ensureAISolutionButton();
                AutoSolver.handleRouteChange();
            }
        }, 700);

        // Final safety net for React re-renders that replace the toolbar.
        setInterval(ensureAISolutionButton, 2500);
        window.addEventListener('popstate', scheduleRefresh);
    };

    onScriptEnabled(() => {
        if (document.body) startLeetCodeUI();
        else document.addEventListener('DOMContentLoaded', startLeetCodeUI, { once: true });
    });

    // ============================================
    // GLOBAL EXPOSURE (debugging / console use)
    // ============================================
    window.LeetCodeAI = {
        generate: generateAISolution,
        setEditorCode,
        readEditorCode,
        getProblemContext,
        getSelectedLanguage,
        settings: SETTINGS,
        saveSettings,
    };
    window.LeetCodeAutoSolver = AutoSolver;

    // Make the debug API available in the page console as well.
    try {
        pageWindow.LeetCodeAI = window.LeetCodeAI;
        pageWindow.LeetCodeAutoSolver = AutoSolver;
    } catch (error) { /* ignore */ }
})();
