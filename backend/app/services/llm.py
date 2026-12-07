"""Provider-agnostic LLM client. Real providers: Gemini (REST) and any OpenAI-compatible API.
'mock' is the offline demo mode and is never used silently when a real provider is configured and healthy."""
import httpx

from ..config import get_settings


class LLMError(Exception):
    """Raised when the configured provider cannot produce an answer."""


def active_mode() -> str:
    """Returns 'gemini' | 'openai' | 'demo'. A real provider without a key degrades to demo mode."""
    s = get_settings()
    p = s.llm_provider.lower()
    if p == "gemini" and s.gemini_api_key:
        return "gemini"
    if p == "openai" and s.openai_api_key:
        return "openai"
    return "demo"


def config_warning() -> str | None:
    """Explains why demo mode is active although a real provider was requested (never silent)."""
    s = get_settings()
    p = s.llm_provider.lower()
    if p == "gemini" and not s.gemini_api_key:
        return "LLM_PROVIDER=gemini but GEMINI_API_KEY is empty - running in demo mode. Add the key to .env and restart the backend."
    if p == "openai" and not s.openai_api_key:
        return "LLM_PROVIDER=openai but OPENAI_API_KEY is empty - running in demo mode. Add the key to .env and restart the backend."
    if p not in ("gemini", "openai", "mock"):
        return f"Unknown LLM_PROVIDER '{s.llm_provider}' - running in demo mode (use gemini, openai or mock)."
    return None


def generate(system: str, history: list[dict], user_prompt: str) -> str:
    """history: [{'role': 'user'|'assistant', 'content': str}]. Returns the model text."""
    s = get_settings()
    mode = active_mode()
    try:
        if mode == "gemini":
            contents = [{"role": "user" if h["role"] == "user" else "model", "parts": [{"text": h["content"]}]}
                        for h in history]
            contents.append({"role": "user", "parts": [{"text": user_prompt}]})
            r = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{s.gemini_model}:generateContent",
                headers={"x-goog-api-key": s.gemini_api_key, "Content-Type": "application/json"},
                json={"system_instruction": {"parts": [{"text": system}]}, "contents": contents,
                      "generationConfig": {"temperature": 0.4, "maxOutputTokens": 900}},
                timeout=s.llm_timeout_seconds)
            r.raise_for_status()
            parts = r.json()["candidates"][0]["content"]["parts"]
            text = "".join(p.get("text", "") for p in parts).strip()
        elif mode == "openai":
            msgs = [{"role": "system", "content": system}, *history, {"role": "user", "content": user_prompt}]
            r = httpx.post(f"{s.openai_base_url.rstrip('/')}/chat/completions",
                           headers={"Authorization": f"Bearer {s.openai_api_key}"},
                           json={"model": s.openai_model, "messages": msgs, "temperature": 0.4},
                           timeout=s.llm_timeout_seconds)
            r.raise_for_status()
            text = r.json()["choices"][0]["message"]["content"].strip()
        else:
            raise LLMError("demo mode: no real provider configured")
    except LLMError:
        raise
    except httpx.HTTPStatusError as exc:
        raise LLMError(f"AI provider returned HTTP {exc.response.status_code}") from exc
    except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
        raise LLMError("AI provider is unreachable or returned an unexpected response") from exc
    if not text:
        raise LLMError("AI provider returned an empty answer")
    return text
