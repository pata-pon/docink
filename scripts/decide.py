#!/usr/bin/env python3
"""Ask a local Ollama System One decision model typed questions.

Cross-platform: Windows, Linux, macOS. No account, API key, or hosted service.
Defaults to the locally installed d1-omni model.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from typing import Any, NoReturn

DEFAULT_ENDPOINT = os.environ.get(
    "DECIDE_ENDPOINT", "http://127.0.0.1:11434/v1/systemone"
)
DEFAULT_MODEL = os.environ.get("DECIDE_MODEL", "d1-omni")


def die(message: str) -> NoReturn:
    print(f"decide.py: {message}", file=sys.stderr)
    raise SystemExit(2)


def load_request(args: argparse.Namespace) -> dict[str, Any]:
    raw = args.request_json_opt or args.request_json_pos
    if args.stdin or raw is None:
        raw = sys.stdin.read()
    if not raw or not raw.strip():
        die("no request JSON supplied (use --request-json, a positional JSON argument, or --stdin)")
    try:
        request = json.loads(raw)
    except json.JSONDecodeError as exc:
        die(f"Request JSON is not valid: {exc}")
    if not isinstance(request, dict):
        die("Request JSON must be an object")
    for field in ("state", "questions"):
        if field not in request:
            die(f"Request must include a '{field}' field")
    if not isinstance(request["questions"], dict):
        die("'questions' must be an object")
    return request


def build_body(request: dict[str, Any]) -> dict[str, Any]:
    body: dict[str, Any] = {
        "model": str(request.get("model") or DEFAULT_MODEL),
        "state": request["state"],
        "questions": request["questions"],
    }
    if "keep_alive" in request:
        body["keep_alive"] = request["keep_alive"]
    return body


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("request_json_pos", nargs="?", metavar="JSON", help="request JSON string")
    parser.add_argument("--request-json", dest="request_json_opt", help="request JSON string")
    parser.add_argument("--stdin", action="store_true", help="read request JSON from stdin")
    parser.add_argument("--endpoint", default=DEFAULT_ENDPOINT, help="System One endpoint")
    parser.add_argument("--model", help="override model (also overridable in request JSON)")
    args = parser.parse_args()

    request = load_request(args)
    if args.model:
        request["model"] = args.model

    payload = json.dumps(build_body(request), ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        args.endpoint,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as response:
            raw_response = response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        die(f"Ollama decision request failed (HTTP {exc.code}): {detail}")
    except urllib.error.URLError as exc:
        die(f"Ollama decision request failed: {exc.reason}")

    try:
        parsed = json.loads(raw_response)
    except json.JSONDecodeError:
        print(raw_response)
        return
    print(json.dumps(parsed, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
