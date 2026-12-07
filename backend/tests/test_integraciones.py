"""Integraciones opcionales: apagadas sin variables y tolerantes a fallos."""
import time
import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from backend.production import integraciones as I


def test_limite_en_memoria_sin_upstash(monkeypatch):
    monkeypatch.delenv('UPSTASH_REDIS_REST_URL', raising=False)
    limite = I.LimiteIntentos()
    assert not limite.activo
    assert [limite.contar('ip') for _ in range(3)] == [1, 2, 3]


def test_limite_usa_upstash_y_cae_a_memoria():
    llamadas = []
    def responder(request):
        llamadas.append(request.read())
        return httpx.Response(200, json=[{'result': 7}, {'result': 1}])
    limite = I.LimiteIntentos('https://x.upstash.io', 'tk', client=httpx.Client(transport=httpx.MockTransport(responder)))
    assert limite.contar('ip') == 7 and b'INCR' in llamadas[0]
    roto = I.LimiteIntentos('https://x.upstash.io', 'tk', client=httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(500))))
    assert roto.contar('ip') == 1   # Upstash caído: no bloquea, cuenta en memoria


def test_sentry_quita_datos_personales():
    evento = {'message': 'fallo para ana@colegio.ec cedula 1712345678', 'user': {'ip_address': '1.2.3.4'},
              'request': {'data': {'clave': 'x'}, 'headers': {'Authorization': 'Bearer abc'}}}
    limpio = I._before_send(evento, None)
    assert 'user' not in limpio and 'data' not in limpio['request']
    assert limpio['request']['headers']['Authorization'] == '[filtrado]'
    assert '[correo]' in limpio['message'] and '[cedula]' in limpio['message']


def test_sentry_apagado_sin_dsn(monkeypatch):
    monkeypatch.delenv('SENTRY_DSN', raising=False)
    assert I.iniciar_sentry() is False


@pytest.fixture
def clerk():
    clave = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    v = I.VerificadorClerk('https://clerk.ejemplo.dev', 'https://ed.paktai-ec.com')
    v._clave = lambda token: clave.public_key()
    def firmar(**extra):
        ahora = int(time.time())
        claims = {'sub': 'user_1', 'iss': 'https://clerk.ejemplo.dev', 'iat': ahora, 'exp': ahora + 60,
                  'azp': 'https://ed.paktai-ec.com', 'metadata': {'role': 'dece', 'name': 'Ana'}, **extra}
        return jwt.encode(claims, clave, algorithm='RS256')
    return v, firmar


def test_clerk_lee_rol_de_metadata(clerk):
    v, firmar = clerk
    assert v.verificar(firmar()) == {'user': 'clerk:user_1', 'role': 'dece', 'name': 'Ana', 'course': None, 'parallel': None}


@pytest.mark.parametrize('cambio', [{'iss': 'https://otro.dev'}, {'azp': 'https://malo.com'}, {'exp': 1}])
def test_clerk_rechaza_tokens_ajenos_o_vencidos(clerk, cambio):
    v, firmar = clerk
    with pytest.raises(I.ClerkNoValido):
        v.verificar(firmar(**cambio))


def test_pinecone_busca_con_embeddings_integrados():
    vistos = []
    def responder(request):
        vistos.append((request.url.path, request.headers['Api-Key']))
        return httpx.Response(200, json={'result': {'hits': [{'_id': 'a', '_score': 0.91234, 'fields': {'texto': 'Guía DECE', 'fuente': 'docs'}}]}})
    c = I.Conocimiento('key', 'idx.svc.pinecone.io', 'conocimiento', client=httpx.Client(transport=httpx.MockTransport(responder)))
    assert c.buscar('¿cómo acompañar?') == [{'id': 'a', 'puntaje': 0.9123, 'texto': 'Guía DECE', 'fuente': 'docs'}]
    assert vistos == [('/records/namespaces/conocimiento/search', 'key')]
