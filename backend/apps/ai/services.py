"""
Single entry point for AI features. Domain apps call these functions; they never talk to a vendor SDK.

Planned features (see docs/AI.md): design recommendations, measurement-from-photo, request-to-quote
suggestions, review moderation, support auto-replies.
"""
from django.conf import settings

from .providers import AIProviderError, AIResult, get_provider


def is_enabled() -> bool:
    return bool(settings.AI_ENABLED) and settings.AI_PROVIDER != 'disabled'


def complete(prompt: str, *, system: str = '', max_tokens: int = 512) -> AIResult:
    if not is_enabled():
        raise AIProviderError('AI is disabled.')
    return get_provider(settings.AI_PROVIDER).complete(prompt, system=system, max_tokens=max_tokens)


def status() -> dict:
    return {'enabled': is_enabled(), 'provider': settings.AI_PROVIDER, 'model': settings.AI_MODEL}
