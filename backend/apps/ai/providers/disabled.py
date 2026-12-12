from .base import AIProvider, AIProviderError


class DisabledProvider(AIProvider):
    name = 'disabled'

    def complete(self, prompt, *, system='', max_tokens=512):
        raise AIProviderError('AI is disabled. Set AI_ENABLED=True and AI_PROVIDER in .env.')
