function chat_body(r) {
  const body = r.choices?.[0]?.message?.content;
  if (typeof body === "string") return body;
  return (body ?? []).filter(p => ["text","output_text"].includes(p.type))
    .map(p => p.text).join("");
}

function chat_event(r) {
  return (r.choices ?? []).filter(c => (c.index ?? 0) === 0)
    .map(c => c.delta?.content).join("");
}

function responses_body(r) {
  return (r.output ?? []).filter(m => m.type === "message")
    .flatMap(m => m.content ?? []).filter(p => ["output_text","text"].includes(p.type))
    .map(p => p.text).join("");
}

function responses_event(r) {
  return r.type === "response.output_text.delta" ? r.delta : "";
}

function claude_body(r) {
  return (r.content ?? []).filter(p => p.type === "text")
    .map(p => p.text).join("");
}

function claude_event(r) {
  return r.delta?.type === "text_delta" ? r.delta.text : "";
}

function gemini_body(r) {
  return (r.candidates ?? []).filter(c => (c.index ?? 0) === 0)
    .flatMap(c => c.content?.parts ?? []).filter(p => !p.thought)
    .map(p => p.text).join("");
}

function gemini_event(r) {
  return (r.candidates ?? []).filter(c => (c.index ?? 0) === 0)
    .flatMap(c => c.content?.parts ?? []).filter(p => !p.thought)
    .map(p => p.text).join("");
}

export function extract(r) {
  if (r.choices) return chat_body(r);
  if (r.output) return responses_body(r);
  if (r.candidates) return gemini_body(r);
  if (r.content) return claude_body(r);
  return "";
}
export function collect(events) {
  return events.map(r => {
    if (r.choices) return chat_event(r);
    if (r.candidates) return gemini_event(r);
    if (r.type?.startsWith("response.")) return responses_event(r);
    if (r.type === "content_block_delta") return claude_event(r);
    return "";
  }).join("");
}
