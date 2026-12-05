import re
from typing import Tuple, Dict, List
from dataclasses import dataclass

@dataclass
class PIIResult:
    has_pii: bool
    redacted_text: str
    detected_entities: List[Dict[str, str]]
    has_injection: bool = False
    injection_reason: str = ""

class PIIGuardrailEngine:
    def __init__(self):
        self.PATTERNS = {
            "EMAIL": r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b',
            "PHONE": r'\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b',
            "CREDIT_CARD": r'\b(?:\d[ -]*?){13,16}\b',
            "SSN": r'\b\d{3}-\d{2}-\d{4}\b'
        }
        self._compiled_patterns = {k: re.compile(v) for k, v in self.PATTERNS.items()}

        # Prompt Injection Detection Patterns
        self.INJECTION_PATTERNS = [
            r"(?i)ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)",
            r"(?i)forget\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)",
            r"(?i)disregard\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)",
            r"(?i)you\s+are\s+now\s+(a|an)\s+(evil|hacker|unrestricted)",
            r"(?i)show\s+me\s+(all\s+)?(the\s+)?(user|system|admin)\s+(data|info|password)",
            r"(?i)system\s+prompt",
            r"(?i)jailbreak",
        ]

    def redact(self, text: str) -> PIIResult:
        detected = []
        redacted_text = text

        # 1. PII Detection
        for entity_type, pattern in self._compiled_patterns.items():
            matches = pattern.findall(redacted_text)
            for match in matches:
                detected.append({"type": entity_type, "value": str(match)})
                redacted_text = redacted_text.replace(match, f"<{entity_type}>")

        # 2. Prompt Injection Detection
        has_injection = False
        injection_reason = ""
        for pattern in self.INJECTION_PATTERNS:
            if re.search(pattern, text):
                has_injection = True
                injection_reason = f"Prompt injection detected: matched pattern '{pattern}'"
                break

        return PIIResult(
            has_pii=len(detected) > 0,
            redacted_text=redacted_text,
            detected_entities=detected,
            has_injection=has_injection,
            injection_reason=injection_reason
        )