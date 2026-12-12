"""AI provider registry. Add a provider by subclassing AIProvider and calling register()."""
from .base import AIProvider, AIProviderError, AIResult  # noqa: F401
from .disabled import DisabledProvider

_REGISTRY = {'disabled': DisabledProvider}


def register(name, provider_cls):
    _REGISTRY[name] = provider_cls


def get_provider(name):
    try:
        return _REGISTRY[name]()
    except KeyError:
        raise AIProviderError(f"Unknown AI provider '{name}'. Registered: {sorted(_REGISTRY)}")
