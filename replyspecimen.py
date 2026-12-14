def chat_body(r):
    choices = r.get("choices") or []
    if not choices:
        return ""
    body = choices[0]["message"].get("content")
    if isinstance(body, str):
        return body
    return "".join(p.get("text") or "" for p in body or []
                   if p.get("type") in ("text", "output_text"))


def chat_event(r):
    return "".join((c.get("delta") or {}).get("content") or ""
                   for c in r.get("choices", []) if c.get("index", 0) == 0)


def responses_body(r):
    return "".join(p.get("text") or "" for m in r.get("output", [])
                   if m.get("type") == "message" for p in m.get("content") or []
                   if p.get("type") in ("output_text", "text"))


def responses_event(r):
    return r.get("delta", "") if r.get("type") == "response.output_text.delta" else ""


def claude_body(r):
    return "".join(p.get("text") or "" for p in r.get("content", [])
                   if p.get("type") == "text")


def claude_event(r):
    delta = r.get("delta") or {}
    return delta.get("text", "") if delta.get("type") == "text_delta" else ""


def gemini_body(r):
    return "".join(p.get("text") or "" for c in r.get("candidates", [])
                   if c.get("index", 0) == 0
                   for p in c.get("content", {}).get("parts", [])
                   if not p.get("thought"))


def gemini_event(r):
    return "".join(p.get("text") or "" for c in r.get("candidates", [])
                   if c.get("index", 0) == 0
                   for p in c.get("content", {}).get("parts", [])
                   if not p.get("thought"))


def extract(r):
    """Read visible text from one parsed response. Check completion separately."""
    if 'choices' in r:
        return chat_body(r)
    if 'output' in r:
        return responses_body(r)
    if 'candidates' in r:
        return gemini_body(r)
    if 'content' in r:
        return claude_body(r)
    return ""


def collect(events):
    """Join text deltas from parsed events, excluding SSE framing."""
    parts = []
    for r in events:
        if 'choices' in r:
            parts.append(chat_event(r))
        elif 'candidates' in r:
            parts.append(gemini_event(r))
        elif r.get('type', '').startswith('response.'):
            parts.append(responses_event(r))
        elif r.get('type') == 'content_block_delta':
            parts.append(claude_event(r))
    return "".join(parts)
