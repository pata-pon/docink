#!/usr/bin/env python3
"""Local visual validation helper for DocInk.

Sends one or more images to a local Ollama vision-language model and prints the
model's response. Defaults to the locally benchmarked qwen3.5:9b. No account,
API key, or hosted service.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import NoReturn

DEFAULT_ENDPOINT = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434").rstrip("/")
DEFAULT_MODEL = os.environ.get("VISION_MODEL", "qwen3.5:9b")


def die(message: str) -> NoReturn:
    print(f"vision-check.py: {message}", file=sys.stderr)
    raise SystemExit(2)


def encode_images(paths: list[str]) -> list[str]:
    encoded: list[str] = []
    for raw in paths:
        path = Path(raw).expanduser()
        if not path.is_file():
            die(f"image not found: {path}")
        encoded.append(base64.b64encode(path.read_bytes()).decode("ascii"))
    return encoded


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", action="append", required=True, help="image path; repeat for multiple images")
    parser.add_argument("--prompt", required=True, help="question to ask about the image(s)")
    parser.add_argument("--model", default=DEFAULT_MODEL, help="local vision model")
    parser.add_argument("--endpoint", default=DEFAULT_ENDPOINT + "/api/generate", help="Ollama generate endpoint")
    parser.add_argument(
        "--think",
        action="store_true",
        help="allow model thinking; disabled by default for faster visual checks",
    )
    args = parser.parse_args()

    body = {
        "model": args.model,
        "prompt": args.prompt,
        "images": encode_images(args.image),
        "stream": False,
        "think": args.think,
    }
    req = urllib.request.Request(
        args.endpoint,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        die(f"vision request failed (HTTP {exc.code}): {detail}")
    except urllib.error.URLError as exc:
        die(f"vision request failed: {exc.reason}")
    except json.JSONDecodeError as exc:
        die(f"invalid JSON response: {exc}")

    print(payload.get("response", "").strip())


if __name__ == "__main__":
    main()
