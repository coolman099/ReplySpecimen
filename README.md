# ReplySpecimen

[**Open ReplySpecimen**](https://coolman099.github.io/ReplySpecimen/) · [Download ZIP](https://github.com/coolman099/ReplySpecimen/archive/refs/heads/main.zip) · [Report a wrong diagnosis](https://github.com/coolman099/ReplySpecimen/issues/new?template=diagnosis.md)

**Your API returned HTTP 200. Why is your chat window empty?**

Try the live app with its built-in examples, or extract the ZIP and open `index.html` offline. No install, API key or server required. Click **Token limit** and **Moved answer** to compare two cases. The first has no visible text. The second has an answer in the second output item, where a parser that only checks the first item would miss it.

## Turn a failure into a bug report

1. Paste one raw JSON response body without headers. Never paste a key. Select **Inspect response**.
2. Read the diagnosis and first visible text path. A token limit alone cannot prove why the budget was exhausted.
3. Review the synthetic data. Download the JSON to attach to an issue, or download the Python test. Avoid screenshots containing the original input.
4. Run `python check_reply.py` in the download folder. This checks the included reference reader. To test your own function, save the following deliberately incomplete reader as `reader.py` beside it.

```python
def extract(reply):
    first = reply.get("output", [{}])[0]
    return first.get("content", [{}])[0].get("text", "")
```

Run `python check_reply.py reader:extract` with the **Moved answer** example. Expect FAIL. The reader skipped the message after the reasoning item. Replace the function with the reference reader from the downloaded file, renamed to extract, and run again. Expect PASS. Only import your own trusted Python modules.

## Scope and privacy

The browser builds a new example using recognized fields and fixed sample values. It discards original free text, IDs, tool arguments and exact counts. Structure, the presence of tools and the broad failure category remain visible. The app makes no network calls and uses no persistent storage. Browser extensions or session restore may still see inputs. Use Clear after inspection.

The fixture is a reduced parser example. It is not a complete provider response or a replay of the model. Tests check the first nonblank answer string, or an empty string if missing. They do not certify safe display, tool execution, refusal handling or completeness. Filtered or truncated responses may include partial text. The app supports common non-streaming Chat Completions and Responses shapes, first chat choice only, up to one million characters. Unknown parts become placeholders. No streaming, SDK wrappers or provider-specific guarantees.

## Contributing

Run `node test.mjs` with Node 20+ and Python 3 on PATH. Set PYTHON to python3 if necessary. The tests execute the embedded parser and generated scripts, then simulate the page controls. GitHub Actions also checks all five examples in Chrome at 375 and 1280 pixels wide, tests both downloads and verifies that Clear removes the input. To run these checks locally with Chrome installed, run `npm install --no-save --ignore-scripts playwright-core@1.56.1` followed by `node browser.test.mjs`.

## Publishing updates

The live page is served from the root of the `gh-pages` branch. After tests pass on `main`, copy the tested `index.html` to that branch and keep `.nojekyll`. Check the Pages deployment in Actions before announcing an update.

Please report issues with a synthetic example, expected and observed results, and browser version. Remove real prompts, account data and API credentials. For a new response format, include a failing synthetic test and a test that private text never reaches exports.

MIT licensed. First draft developed with AI assistance.
