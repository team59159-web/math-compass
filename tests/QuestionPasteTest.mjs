import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

await test('question paste preserves formatting, equations and safe edit round trips', async () => {
    const browserPath =
        process.env.CHROME_PATH ??
        [
            'C:/Program Files/Google/Chrome/Application/chrome.exe',
            'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/usr/bin/google-chrome',
            '/usr/bin/chromium',
        ].find((candidate) => existsSync(candidate));
    assert.ok(
        browserPath,
        'Set CHROME_PATH to a Chrome or Chromium executable',
    );

    const directory = mkdtempSync(join(tmpdir(), 'question-paste-tests-'));
    const result = await build({
        configFile: false,
        logLevel: 'error',
        define: { 'process.env.NODE_ENV': JSON.stringify('production') },
        build: {
            write: false,
            lib: {
                entry: fileURLToPath(
                    new URL('./QuestionPasteTest.ts', import.meta.url),
                ),
                name: 'QuestionPasteTests',
                cssFileName: 'question-paste-tests',
                formats: ['iife'],
            },
        },
    });
    const bundle = (Array.isArray(result) ? result[0] : result).output.find(
        (item) => item.type === 'chunk',
    );
    writeFileSync(join(directory, 'tests.js'), bundle.code);
    writeFileSync(
        join(directory, 'index.html'),
        '<!doctype html><meta charset="utf-8"><body><script src="tests.js"></script></body>',
    );

    const browser = spawnSync(
        browserPath,
        [
            '--headless',
            '--disable-gpu',
            '--no-first-run',
            `--user-data-dir=${resolve(directory, 'profile')}`,
            '--dump-dom',
            '--virtual-time-budget=3000',
            pathToFileURL(join(directory, 'index.html')).href,
        ],
        {
            windowsHide: true,
            encoding: 'utf8',
            timeout: 30000,
            maxBuffer: 10 * 1024 * 1024,
        },
    );
    assert.ifError(browser.error);
    assert.equal(browser.status, 0, browser.stderr);
    const report = browser.stdout.match(
        /<pre id="question-paste-results">([\s\S]*?)<\/pre>/,
    )?.[1];
    assert.ok(
        report,
        `Browser did not produce a paste test report: ${browser.stdout.slice(0, 2000)}`,
    );
    const decoded = report
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
    const results = JSON.parse(decoded);
    assert.equal(
        results.passed,
        results.total,
        JSON.stringify(
            results.results.filter((item) => !item.passed),
            null,
            2,
        ),
    );
    assert.ok(
        results.total >= 14,
        'Expected the full paste and hydration regression suite',
    );
});
