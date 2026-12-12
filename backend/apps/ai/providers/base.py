from dataclasses import dataclass, field


class AIProviderError(Exception):
    pass


@dataclass
class AIResult:
    text: str
    model: str = ''
    usage: dict = field(default_factory=dict)


class AIProvider:
    """Interface every AI backend implements. Keep features independent of any one vendor."""
    name = 'base'

    def complete(self, prompt: str, *, system: str = '', max_tokens: int = 512) -> AIResult:
        raise NotImplementedError
