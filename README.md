# ReplySpecimen v0.4

[**Open ReplySpecimen**](https://coolman099.github.io/ReplySpecimen/) · [Download ZIP](https://github.com/coolman099/ReplySpecimen/archive/refs/heads/main.zip) · [Report a wrong diagnosis](https://github.com/coolman099/ReplySpecimen/issues/new?template=diagnosis.md)

**Your API returned HTTP 200. Why is your chat window empty?**

Try the live app with its built-in examples, or extract the ZIP and open `index.html` offline. No install, API key or server required. Click **Token limit** and **Moved answer** to compare two cases. The first has no visible text. The second has an answer in the second output item, where a parser that only checks the first item would miss it.

## New in 0.4 · Diagnose an interrupted stream

1. Select **Replay sample stream** below the inspector. Use **Next** twice. The third event introduces visible text, yet the reply is still incomplete.
2. Select **Play** to reach the end. Move the slider back to see what a client would have received if the connection had dropped earlier. The main diagnosis always describes the whole capture.
3. Paste your own saved SSE or JSONL stream to inspect the same sequence locally. The strip samples up to 100 positions. Purple indicates reasoning, teal text, green a finish marker, orange a tool, red an error and grey metadata. The slider visits every parsed event. Playback uses a fixed interval, not original network timing. A malformed line is flagged at the end of the trace.

**Reduce a bug report.** Select **Minimize case**. The tool replaces free text, omits unrecognized fields and tries deleting fields and event groups. Every accepted deletion preserves the detected format family, stream mode, diagnosis, stop value and first text path. This is a bounded search, so the result may still contain unnecessary structure. A reduced capture is for reproducing an inspector result, not for replaying an actual provider request. It can change token counts and no longer reproduce a budget violation. Review its shape before sharing. If a safe reduction fails, no reduced file is offered.

**Replace a brittle reader.** Select **Generate portable reader**. Download the Python or JavaScript reader and replace fixed field access with `extract(parsed_response)` or `collect(parsed_events)`. These exact downloads are checked in CI against the examples in [readers.json](examples/readers.json). This is replacement code for text extraction only. It does not rewrite an application, detect hallucinations, recover lost events or guarantee that a response is safe to display.

## Read a response in Python, JavaScript or Rust

The Python module and JavaScript ES module have no external dependencies. Run these examples from the project directory.

```python
import json
from replyspecimen import extract

with open("examples/good.json", encoding="utf-8") as f:
    print(extract(json.load(f)))  # Four.
```

```js
import { extract } from "./reader.mjs";
console.log(extract({ content: [{ type: "text", text: "Four." }] }));
```

For Rust, use the local crate under `rust/`. From another project next to this repository, add these dependencies to Cargo.toml.

```toml
[dependencies]
replyspecimen = { path = "../ReplySpecimen/rust" }
serde_json = "1"
```

```rust
fn main() {
    let reply = serde_json::json!({"choices":[{"message":{"content":"Four."}}]});
    assert_eq!(replyspecimen::extract(&reply), "Four.");
}
```

All three readers accept complete objects or arrays of parsed deltas via separate functions. Remove SSE framing and [DONE] before using collect. The readers skip separate reasoning blocks. Inline thinking tags in plain text remain untouched. These libraries are distributed as source in this repository.

## Benchmark saved captures

Run `node bench.mjs` for a repeatable 10,000-capture workload cycling through 13 examples. Run `node bench.mjs captures/run.jsonl` for a local file. Put one full JSON response or one complete JSON array of events on each line. A stream split over multiple lines would be counted as multiple captures. The report includes counts by diagnosis, output totals where reported, invalid lines, elapsed time and local processing throughput. It never prints original text. This measures parsing and diagnosis on your computer, not API latency or model quality. Exit codes are 0 for valid captures, 1 for empty or partly invalid input and 2 for a file read failure.

## Will a provider change break my parser?

A parser that reads `choices[0].message.content` can work with plain Chat Completions and fail when the answer moves into an array of text parts. ReplySpecimen checks for this without sending any prompts or buying API credits.

1. Open [Compatibility lab](https://coolman099.github.io/ReplySpecimen/#lab) and click **Try a migration**. This sets a plain chat path and a 100-token cap.
2. With **Same text path**, 3 of 13 invented cases pass. Switch to **Any supported path** and 9 pass. The remaining cases include a broken stream, truncated text, a tool step and an answer over budget. These are designed test cases, not a provider ranking.
3. Load a row to inspect its JSON. To start from your own API, inspect a successful response, choose a mode and optional cap, then click **Use current result**. Inspect your next response to see the verdict. **Pin before** is separate and compares usage.
4. Download **Rules JSON** to reuse the check locally. It contains a schema version, an answer requirement, an optional field path and a token cap. Check it before sharing. Clear removes the active rule and pasted data.

Use **Estimate output cost** with your own price per million output tokens. For example, 1,200 output tokens × 1,000 requests × $2 per million = $2.40. This is an output-only estimate, with no input, cache, tool or volume pricing. A reasoning token is not necessarily wasted.

## Local command and CI

Download and extract the ZIP. In Git Bash, open the extracted project folder. Use Node.js 20 or newer. The checker has no runtime package dependencies.

```bash
node reply.mjs demo
node reply.mjs check examples/reply.rules.json examples/good.json
node reply.mjs check examples/reply.rules.json examples/cut.sse
```

The second command passes. The third intentionally exits with code 1. It reports an incomplete stream, a changed path and absent token usage. Try your own files locally with the following commands.

```bash
node reply.mjs learn good.json > my.rules.json
node reply.mjs check my.rules.json new.json stream.sse
```

Learning records the first visible path. Use the browser to export a portable rule or add a token cap. Check mode reads one capture per file and prints numbered JSON results in argument order. A cap fails closed if counts are missing. Exit codes are 0 for pass, 1 for failed checks or unreadable captures, and 2 for invalid setup. The demo prints all cases and exits successfully. Keep real responses outside your repository. CI logs include counts and structural paths. Use only reviewed synthetic captures in public workflows.

For another project, copy `core.mjs`, `reply.mjs`, your rules and synthetic examples. After checkout and Node setup, add this step to an existing GitHub Actions job.

```yaml
- name: Check reply compatibility
  run: node reply.mjs check examples/reply.rules.json examples/good.json
```

JavaScript users can also import the same functions directly.

```js
import { parseInput, contract, check } from './core.mjs';
const good = parseInput('{"choices":[{"message":{"content":"Four."},"finish_reason":"stop"}]}');
const rule = contract(good, true);
const next = parseInput('{"choices":[{"message":{"content":""},"finish_reason":"length"}]}');
console.log(check(rule, next).issues); // ['Output limit reached']
```

These checks compare recognized structure and completion signals. They do not execute your parser, verify answer accuracy, detect missing middle events or monitor live APIs. A tool step may be expected in your application. The included rules require a visible final answer.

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

Edit the shared parser in `index.html`, then run `node build.mjs` to refresh `core.mjs`, `replyspecimen.py` and `reader.mjs`. CI checks that both match. Run `node test.mjs` and `node lab.test.mjs` with Node 20+ and Python 3 on PATH. Set PYTHON to python3 if necessary. The tests execute the embedded parser and generated scripts, then simulate the page controls. GitHub Actions also checks all ten examples in Chrome at 375 and 1280 pixels wide, checks the portable downloads, replay controls and compatibility lab and verifies that Clear removes the input. To run these checks locally with Chrome installed, run `npm install --no-save --ignore-scripts playwright-core@1.56.1` followed by `node browser.test.mjs`.

Run `node trace.test.mjs` for replay, reduction, reader and benchmark tests. Use `cargo test --manifest-path rust/Cargo.toml` for Rust. The first Cargo build downloads serde_json and its dependencies.

## Publishing updates

The live page is served from the root of the `gh-pages` branch. After tests pass on `main`, copy the tested `index.html` to that branch and keep `.nojekyll`. Check the Pages deployment in Actions before announcing an update.

Please report issues with a synthetic example, expected and observed results, and browser version. Remove real prompts, account data and API credentials. For a new response format, include a failing synthetic test and a test that private text never reaches exports.

MIT licensed. First draft developed with AI assistance.
