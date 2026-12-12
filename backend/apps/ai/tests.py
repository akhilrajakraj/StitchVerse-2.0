from django.test import SimpleTestCase, override_settings

from . import services
from .providers import AIProvider, AIProviderError, AIResult, register


class EchoProvider(AIProvider):
    name = 'echo'

    def complete(self, prompt, *, system='', max_tokens=512):
        return AIResult(text=prompt.upper(), model='echo-1')


class AIServiceTests(SimpleTestCase):
    @override_settings(AI_ENABLED=False, AI_PROVIDER='disabled')
    def test_disabled_by_default(self):
        self.assertFalse(services.is_enabled())
        with self.assertRaises(AIProviderError):
            services.complete('hi')

    @override_settings(AI_ENABLED=True, AI_PROVIDER='echo')
    def test_registered_provider_is_used(self):
        register('echo', EchoProvider)
        self.assertEqual(services.complete('hi').text, 'HI')
        self.assertTrue(services.status()['enabled'])
