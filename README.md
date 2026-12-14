# ReplySpecimen v0.2

[**Open ReplySpecimen**](https://coolman099.github.io/ReplySpecimen/) · [Download ZIP](https://github.com/coolman099/ReplySpecimen/archive/refs/heads/main.zip) · [Report a wrong diagnosis](https://github.com/coolman099/ReplySpecimen/issues/new?template=diagnosis.md)

**Your API returned HTTP 200. Why is your chat window empty?**

Try the live app with its built-in examples, or extract the ZIP and open `index.html` offline. No install, API key or server required. Click **Token limit** and **Moved answer** to compare two cases. The first has no visible text. The second has an answer in the second output item, where a parser that only checks the first item would miss it.

## Try a comparison in 20 seconds

Select **Token limit**, click **Pin before**, then select **SenseNova**. The first example has no answer and uses all 512 reported output tokens for reasoning. The second contains an answer and reports 44 reasoning tokens out of 52. The difference is 15.38 percentage points. These are separate examples, so the comparison does not show that a particular change caused an improvement.

## Supported inputs

| Format | Full response | Pasted stream |
| --- | --- | --- |
| OpenAI Chat Completions, DeepSeek and SenseNova compatible JSON | First message, separate reasoning fields and usage when available | Chat deltas, finish reason or `[DONE]` |
| OpenAI Responses | Message parts in the output list | Output text deltas and final response events |
| Claude Messages | Text, thinking and tool blocks | Text and thinking deltas, message stop |
| Gemini generateContent | First candidate, skipping thought parts | Candidate chunks and finish reason |

Paste a complete body, one JSON object per line, a JSON array of events, or server-sent events with one JSON value per `data:` line. Use **Cut stream** to try a capture with no ending. The inspector works with saved text, without calling a provider. Limit inputs to one million characters and 10,000 events. Compare separate requests with **Pin before**. Do not mix different requests in the same capture.

The calculator divides reported reasoning tokens by reported output tokens. For Gemini, the denominator is candidate tokens plus thought tokens when both are supplied. Missing or inconsistent counts show an unknown share. Other output can include tool calls. Reasoning share alone cannot establish waste, price or answer quality.

## Use the generated readers

Under **Extraction code**, download Python or JavaScript. Use `extract(r)` for a parsed JSON object. For streams, pass parsed JSON events in order to `collect(events)` after removing framing and `[DONE]`. The helpers concatenate text deltas and skip separate thinking fields. They assume ordinary text events and do not handle inline reasoning tags, assemble tool arguments, or restore missing chunks. Always check finish status and refusals separately. A final Responses snapshot may contain text even if the captured deltas are missing.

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

The fixture is a reduced parser example. It is not a complete provider response or a replay of the model. Tests check the first nonblank answer string, or an empty string if missing. They do not certify safe display, tool execution, refusal handling or completeness. Filtered or truncated responses may include partial text. Claude, Gemini and streams without a final response object are reduced to a Chat Completions example. The exported test exercises that simplified structure. Use the separate extraction code for native provider formats. Synthetic examples omit event order and exact counts. Provider support is tested with example payloads, without live API credentials.

## Contributing

Run `node test.mjs` with Node 20+ and Python 3 on PATH. Set PYTHON to python3 if necessary. The tests execute the embedded parser and generated scripts, then simulate the page controls. GitHub Actions also checks all ten examples in Chrome at 375 and 1280 pixels wide, tests all four downloads and verifies that Clear removes the input. To run these checks locally with Chrome installed, run `npm install --no-save --ignore-scripts playwright-core@1.56.1` followed by `node browser.test.mjs`.

## Publishing updates

The live page is served from the root of the `gh-pages` branch. After tests pass on `main`, copy the tested `index.html` to that branch and keep `.nojekyll`. Check the Pages deployment in Actions before announcing an update.

Please report issues with a synthetic example, expected and observed results, and browser version. Remove real prompts, account data and API credentials. For a new response format, include a failing synthetic test and a test that private text never reaches exports.

MIT licensed. First draft developed with AI assistance.
