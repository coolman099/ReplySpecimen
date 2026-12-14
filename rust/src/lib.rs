//! Visible text extraction for parsed responses. Check completion status separately.
use serde_json::Value;

fn parts(v: &Value, gemini: bool) -> String {
    if let Some(s) = v.as_str() { return s.to_owned(); }
    v.as_array().into_iter().flatten()
        .filter(|p| if gemini { p["thought"] != true }
            else { matches!(p["type"].as_str(), Some("text" | "output_text")) })
        .filter_map(|p| p["text"].as_str()).collect()
}

/// Extract text from one full JSON response.
pub fn extract(v: &Value) -> String {
    if v["choices"].is_array() {
        return parts(&v["choices"][0]["message"]["content"], false);
    }
    if let Some(items) = v["output"].as_array() {
        return items.iter().filter(|m| m["type"] == "message")
            .map(|m| parts(&m["content"], false)).collect();
    }
    if let Some(items) = v["candidates"].as_array() {
        return items.iter().filter(|c| c["index"].as_u64().unwrap_or(0) == 0)
            .map(|c| parts(&c["content"]["parts"], true)).collect();
    }
    parts(&v["content"], false)
}

/// Join only parsed text deltas. Do not include raw SSE framing.
pub fn collect(events: &[Value]) -> String {
    let mut text = String::new();
    for e in events {
        if let Some(choices) = e["choices"].as_array() {
            for c in choices.iter().filter(|c| c["index"].as_u64().unwrap_or(0)==0) {
                text.push_str(c["delta"]["content"].as_str().unwrap_or(""));
            }
        } else if e["candidates"].is_array() {
            text.push_str(&extract(e));
        } else if e["type"] == "response.output_text.delta" {
            text.push_str(e["delta"].as_str().unwrap_or(""));
        } else if e["type"] == "content_block_delta" && e["delta"]["type"] == "text_delta" {
            text.push_str(e["delta"]["text"].as_str().unwrap_or(""));
        }
    }
    text
}

#[test]
fn shared_examples() {
    let cases: Value = serde_json::from_str(include_str!("../../examples/readers.json")).unwrap();
    for case in cases.as_array().unwrap() {
        let actual = match case["input"].as_array() {
            Some(events) => collect(events),
            None => extract(&case["input"]),
        };
        assert_eq!(actual, case["expected"].as_str().unwrap());
    }
}
