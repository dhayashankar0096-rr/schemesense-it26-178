"""Lightweight, cached Indian-language translation & TTS audio proxy service.

Uses Python stdlib urllib so it runs identically on local Python AND lightweight Vercel serverless
without adding heavy pip dependencies. Gracefully falls back when offline/rate-limited.
"""

from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from typing import Any

from app.core.languages import get_language

_CACHE: dict[tuple[str, str, str], tuple[float, str]] = {}
_CACHE_TTL = 60 * 60 * 6  # 6 hours
_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"


def _get_cached(src: str, tgt: str, text: str) -> str | None:
    key = (src, tgt, text)
    item = _CACHE.get(key)
    if not item:
        return None
    ts, val = item
    if time.time() - ts > _CACHE_TTL:
        _CACHE.pop(key, None)
        return None
    return val


def _set_cached(src: str, tgt: str, text: str, val: str) -> None:
    if len(_CACHE) > 2500:
        _CACHE.clear()
    _CACHE[(src, tgt, text)] = (time.time(), val)


def translate_text(text: str, target_lang: str, source_lang: str = "auto") -> tuple[str, bool]:
    """Translate text into `target_lang` (22 scheduled Indian languages + English).

    Returns (translated_text, did_translate).
    """
    if not text or not text.strip():
        return text, False
    tgt_meta = get_language(target_lang)
    tgt = tgt_meta["translate_code"]
    src = source_lang if source_lang == "auto" else get_language(source_lang)["translate_code"]

    if src == tgt:
        return text, False

    cached = _get_cached(src, tgt, text)
    if cached is not None:
        return cached, True

    # Chunk long texts safely around sentence/newline boundaries (<1800 chars per request)
    chunks = _split_for_translate(text, max_len=1600)
    translated_parts: list[str] = []
    any_ok = False
    for chunk in chunks:
        try:
            url = (
                "https://translate.googleapis.com/translate_a/single"
                f"?client=gtx&sl={urllib.parse.quote(src)}&tl={urllib.parse.quote(tgt)}&dt=t"
                f"&q={urllib.parse.quote(chunk)}"
            )
            req = urllib.request.Request(url, headers={"User-Agent": _USER_AGENT})
            with urllib.request.urlopen(req, timeout=7) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            segs = payload[0] if isinstance(payload, list) and payload else []
            piece = "".join(seg[0] for seg in segs if seg and seg[0])
            if piece:
                translated_parts.append(piece)
                any_ok = True
            else:
                translated_parts.append(chunk)
        except Exception:
            translated_parts.append(chunk)

    joined = "".join(translated_parts) if any_ok else text
    if any_ok:
        _set_cached(src, tgt, text, joined)
    return joined, any_ok


def translate_batch(texts: list[str], target_lang: str, source_lang: str = "en") -> dict[str, Any]:
    tgt_meta = get_language(target_lang)
    if tgt_meta["translate_code"] == "en" or not texts:
        return {"language": tgt_meta["code"], "translated": False, "items": texts}

    # Join with rare delimiter to minimize upstream roundtrips while preserving alignment
    delim = "\n<<<SS_SEP>>>\n"
    unique_texts = list(dict.fromkeys(t for t in texts if t and t.strip()))
    mapping: dict[str, str] = {}

    # Check cache first
    missing = []
    for t in unique_texts:
        c = _get_cached(source_lang, tgt_meta["translate_code"], t)
        if c is not None:
            mapping[t] = c
        else:
            missing.append(t)

    ok = bool(mapping)
    # Process in small batches so delimiter stays aligned
    for i in range(0, len(missing), 12):
        batch = missing[i : i + 12]
        joined = delim.join(batch)
        tr_joined, did_ok = translate_text(joined, target_lang, source_lang)
        parts = re.split(r"\s*<<<\s*SS_SEP\s*>>>\s*", tr_joined)
        if did_ok and len(parts) == len(batch):
            ok = True
            for orig, tr in zip(batch, parts):
                cleaned = tr.strip() or orig
                mapping[orig] = cleaned
                _set_cached(source_lang, tgt_meta["translate_code"], orig, cleaned)
        else:
            for orig in batch:
                tr, single_ok = translate_text(orig, target_lang, source_lang)
                mapping[orig] = tr
                ok = ok or single_ok

    return {
        "language": tgt_meta["code"],
        "translated": ok,
        "items": [mapping.get(t, t) for t in texts],
    }


def _split_for_translate(text: str, max_len: int = 1600) -> list[str]:
    if len(text) <= max_len:
        return [text]
    lines = text.splitlines(keepends=True)
    chunks: list[str] = []
    cur = ""
    for line in lines:
        if len(cur) + len(line) > max_len and cur:
            chunks.append(cur)
            cur = line
        else:
            cur += line
    if cur:
        chunks.append(cur)
    return chunks


def fetch_tts_mp3(text: str, lang_code: str) -> bytes | None:
    """Fetch natural MP3 speech bytes for any Indian language (max ~190 chars per chunk)."""
    clean = re.sub(r"\s+", " ", re.sub(r"[*_`#•]+", " ", text)).strip()
    if not clean:
        return None
    meta = get_language(lang_code)
    tl = meta["tts_code"]

    # Split cleanly at punctuation/word boundaries
    chunks: list[str] = []
    while len(clean) > 180:
        cut = max(clean.rfind(". ", 0, 180), clean.rfind("। ", 0, 180), clean.rfind(", ", 0, 180), clean.rfind(" ", 0, 180))
        if cut < 40:
            cut = 180
        chunks.append(clean[:cut].strip())
        clean = clean[cut:].strip()
    if clean:
        chunks.append(clean)

    audio = bytearray()
    for ch in chunks[:10]:  # Cap per-call audio cleanly (~25–40s detailed speech)
        try:
            url = (
                "https://translate.google.com/translate_tts"
                f"?ie=UTF-8&client=tw-ob&tl={urllib.parse.quote(tl)}&q={urllib.parse.quote(ch)}"
            )
            req = urllib.request.Request(url, headers={"User-Agent": _USER_AGENT})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = resp.read()
                if data:
                    audio.extend(data)
        except Exception:
            if not audio:
                return None
            break
    return bytes(audio) if audio else None
