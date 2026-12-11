"""Servicios externos opcionales: Sentry, Upstash Redis, Clerk y Pinecone.

Regla común: cada servicio queda APAGADO mientras falte su variable de entorno, y si falla en ejecución
la API sigue funcionando como antes (se registra el error, no se cae la petición).

| Servicio | Variables                                         | Para qué                                        |
|----------|---------------------------------------------------|-------------------------------------------------|
| Sentry   | SENTRY_DSN, SENTRY_TRACES_RATE                    | Errores del backend (sin datos personales)      |
| Upstash  | UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN  | Límite de intentos compartido entre servidores  |
| Clerk    | CLERK_ISSUER, CLERK_AUTHORIZED_PARTIES            | Inicio de sesión con Clerk → sesión E-Pakty     |
| Pinecone | PINECONE_API_KEY, PINECONE_INDEX_HOST, PINECONE_NAMESPACE | Búsqueda en la base de conocimiento     |
"""
from __future__ import annotations

import logging
import os
import re
import time
from collections import defaultdict, deque

import httpx

log = logging.getLogger('paktai.integraciones')


# ─────────────────────────────── Sentry ───────────────────────────────
_EMAIL = re.compile(r'[\w.+-]+@[\w-]+\.[\w.-]+')
_CEDULA = re.compile(r'\b\d{10}\b')


def _scrub(value):
    """Quita correos y números de cédula de cualquier texto que vaya a Sentry (LOPDP)."""
    if isinstance(value, str):
        return _CEDULA.sub('[cedula]', _EMAIL.sub('[correo]', value))
    if isinstance(value, dict):
        return {k: _scrub(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_scrub(v) for v in value]
    return value


def _before_send(event, _hint):
    request = event.get('request') or {}
    for key in ('data', 'cookies', 'query_string'):
        request.pop(key, None)
    headers = request.get('headers') or {}
    for key in list(headers):
        if key.lower() in ('authorization', 'cookie', 'x-forwarded-for', 'x-real-ip'):
            headers[key] = '[filtrado]'
    event.pop('user', None)
    return _scrub(event)


def iniciar_sentry(servicio: str = 'api') -> bool:
    dsn = os.getenv('SENTRY_DSN', '').strip()
    if not dsn:
        return False
    try:
        import sentry_sdk
    except ImportError:
        log.warning('SENTRY_DSN está definido pero falta el paquete sentry-sdk')
        return False
    sentry_sdk.init(
        dsn=dsn,
        environment=os.getenv('ENVIRONMENT', 'staging'),
        release=os.getenv('VERCEL_GIT_COMMIT_SHA') or None,
        server_name=servicio,
        send_default_pii=False,                     # nunca IP, cookies ni usuario
        traces_sample_rate=float(os.getenv('SENTRY_TRACES_RATE', '0.1')),
        before_send=_before_send,
    )
    return True


# ─────────────────────────── Upstash Redis ────────────────────────────
class LimiteIntentos:
    """Ventana fija de 60 s por clave. Con Upstash el conteo es compartido entre todas las instancias
    serverless de Vercel; sin Upstash (o si Upstash no responde) se cuenta en memoria como antes."""

    def __init__(self, url: str = '', token: str = '', client: httpx.Client | None = None, db=None):
        self.db = db   # contador compartido en la base (sql/13) cuando no hay Upstash
        self.url = (url or os.getenv('UPSTASH_REDIS_REST_URL', '')).rstrip('/')
        self.token = token or os.getenv('UPSTASH_REDIS_REST_TOKEN', '')
        self.client = client
        self.memoria = defaultdict(deque)

    @property
    def activo(self) -> bool:
        return bool(self.url and self.token)

    def _redis(self, clave: str) -> int:
        client = self.client or httpx.Client(timeout=2.0)
        try:
            r = client.post(self.url + '/pipeline', headers={'Authorization': 'Bearer ' + self.token},
                            json=[['INCR', clave], ['EXPIRE', clave, '60', 'NX']])
            r.raise_for_status()
            return int(r.json()[0]['result'])
        finally:
            if self.client is None:
                client.close()

    def _memoria(self, clave: str) -> int:
        now = time.monotonic()
        if len(self.memoria) > 1000:
            for k in [k for k, q in self.memoria.items() if not q or now - q[-1] > 60]:
                self.memoria.pop(k, None)
        ventana = self.memoria[clave]
        while ventana and now - ventana[0] > 60:
            ventana.popleft()
        ventana.append(now)
        return len(ventana)

    def contar(self, clave: str) -> int:
        """Registra un intento y devuelve cuántos van en el último minuto."""
        if self.activo:
            try:
                return self._redis('epakty:rl:' + clave)
            except Exception as exc:  # Upstash caído: no se bloquea a nadie por eso
                log.warning('Upstash no respondió (%s); se cuenta en memoria', type(exc).__name__)
        if self.db:
            try:
                return int(self.db(clave))
            except Exception as exc:  # tabla aún no creada o base caída: no se bloquea a nadie por eso
                log.warning('Contador en la base no disponible (%s); se cuenta en memoria', type(exc).__name__)
        return self._memoria(clave)


# ──────────────────────────────── Clerk ───────────────────────────────
class ClerkNoValido(Exception):
    pass


class VerificadorClerk:
    """Verifica el token de sesión de Clerk (JWT RS256) con las claves públicas JWKS del emisor.

    El rol de E-Pakty viene de `public_metadata` del usuario en Clerk. En Clerk → Sessions → Customize
    session token se agrega:  {"metadata": "{{user.public_metadata}}"}
    y en cada usuario, public_metadata: {"role": "dece"}  (tutor: {"role":"tutor","course":"8vo","parallel":"A"}).
    """

    def __init__(self, issuer: str = '', partes: str = ''):
        self.issuer = (issuer or os.getenv('CLERK_ISSUER', '')).rstrip('/')
        self.partes = [p.strip() for p in (partes or os.getenv('CLERK_AUTHORIZED_PARTIES', '')).split(',') if p.strip()]
        self._jwks = None

    @property
    def activo(self) -> bool:
        return bool(self.issuer)

    def _clave(self, token: str):
        import jwt
        if self._jwks is None:
            self._jwks = jwt.PyJWKClient(self.issuer + '/.well-known/jwks.json', cache_keys=True, lifespan=3600)
        return self._jwks.get_signing_key_from_jwt(token).key

    def verificar(self, token: str) -> dict:
        import jwt
        try:
            claims = jwt.decode(token, self._clave(token), algorithms=['RS256'], issuer=self.issuer,
                                options={'require': ['exp', 'iat', 'sub']}, leeway=5)
        except Exception as exc:
            raise ClerkNoValido('Token de Clerk inválido') from exc
        if self.partes and claims.get('azp') not in self.partes:
            raise ClerkNoValido('Origen no autorizado')
        meta = claims.get('metadata') or {}
        return {'user': 'clerk:' + str(claims['sub']), 'role': meta.get('role'), 'name': meta.get('name') or '',
                'course': meta.get('course'), 'parallel': meta.get('parallel')}


# ────────────────────────────── Pinecone ──────────────────────────────
class Conocimiento:
    """Base de conocimiento en Pinecone (índice con modelo de embeddings integrado).

    Sólo guarda textos de E-Pakty (metodología, guías DECE, preguntas frecuentes), NUNCA datos de
    estudiantes: así no salen datos personales del país (LOPDP). Se llena con scripts/indexar_conocimiento.py.
    """
    VERSION = '2025-01'

    def __init__(self, api_key: str = '', host: str = '', namespace: str = '', client: httpx.Client | None = None):
        self.api_key = api_key or os.getenv('PINECONE_API_KEY', '')
        host = (host or os.getenv('PINECONE_INDEX_HOST', '')).strip().rstrip('/')
        self.host = host if not host or host.startswith('https://') else 'https://' + host
        self.namespace = namespace or os.getenv('PINECONE_NAMESPACE', 'conocimiento')
        self.client = client

    @property
    def activo(self) -> bool:
        return bool(self.api_key and self.host)

    def _post(self, path: str, **kwargs):
        headers = {'Api-Key': self.api_key, 'X-Pinecone-API-Version': self.VERSION, **kwargs.pop('headers', {})}
        client = self.client or httpx.Client(timeout=10.0)
        try:
            r = client.post(self.host + path, headers=headers, **kwargs)
            r.raise_for_status()
            return r
        finally:
            if self.client is None:
                client.close()

    def subir(self, registros: list[dict]) -> int:
        """registros: [{"_id": "...", "texto": "...", "fuente": "..."}]. El índice debe usar field_map text→texto."""
        import json
        for i in range(0, len(registros), 90):
            lote = '\n'.join(json.dumps(r, ensure_ascii=False) for r in registros[i:i + 90])
            self._post(f'/records/namespaces/{self.namespace}/upsert', content=lote.encode(),
                       headers={'Content-Type': 'application/x-ndjson'})
        return len(registros)

    def buscar(self, pregunta: str, k: int = 5) -> list[dict]:
        cuerpo = {'query': {'inputs': {'text': pregunta[:2000]}, 'top_k': max(1, min(k, 10))},
                  'fields': ['texto', 'fuente']}
        hits = self._post(f'/records/namespaces/{self.namespace}/search', json=cuerpo).json().get('result', {}).get('hits', [])
        return [{'id': h.get('_id'), 'puntaje': round(h.get('_score', 0), 4), **(h.get('fields') or {})} for h in hits]
