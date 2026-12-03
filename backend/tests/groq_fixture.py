"""Offline browser adapter only: fixed fake key, MockTransport, no network fallback."""

import json
import os
from pathlib import Path
from typing import Literal

import httpx2

from dis_os.groq_contracts import MODEL
from dis_os.groq_provider import GroqBA, GroqConfig, create_allocation


def offline_provider(path: Path) -> GroqBA:
    create_allocation(path)
    os.environ["GROQ_API_KEY"] = "fictional-offline-key-not-a-credential"

    def respond(request: httpx2.Request) -> httpx2.Response:
        assert request.method == "POST" and request.url.host == "api.groq.com"
        inputs = json.loads(json.loads(request.content)["messages"][1]["content"])
        count = len(inputs["constraints"])
        output = {
            "options": [
                {
                    "option": i,
                    "benefits": [i % count] if count else [],
                    "risks": [(i + 1) % count] if count else [],
                    "assumptions": list(range(len(inputs["explicit_assumptions"]))),
                }
                for i in range(len(inputs["options"]))
            ],
            "questions": ["cost", "capacity", "evidence", "reversibility"],
        }
        return httpx2.Response(
            200,
            json={
                "model": MODEL,
                "choices": [
                    {
                        "finish_reason": "stop",
                        "message": {"role": "assistant", "content": json.dumps(output)},
                    }
                ],
                "usage": {"prompt_tokens": 120, "completion_tokens": 100},
            },
        )

    class Offline(GroqBA):
        label: Literal["groq", "offline_mock"] = "offline_mock"

    return Offline(
        GroqConfig(enabled=True, verified_free_account=True, allocation_path=str(path)),
        httpx2.MockTransport(respond),
    )
