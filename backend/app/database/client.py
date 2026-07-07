"""
Supabase client singleton — lazily initialised on first use.

The client is NOT created at import time so that:
  • Tests can import `app` and apply repository mocks before any Supabase
    connection is attempted.
  • The app fails fast with a clear error only if a real DB call is made
    without valid credentials.

All existing call sites (`supabase.table(...)`, etc.) work unchanged.
"""

from __future__ import annotations
from typing import TYPE_CHECKING

from supabase import create_client

if TYPE_CHECKING:
    from supabase import Client

_client: "Client | None" = None


def _get_client() -> "Client":
    global _client
    if _client is None:
        from app.config.settings import get_settings
        s = get_settings()
        _client = create_client(s.SUPABASE_URL, s.SUPABASE_KEY)
    return _client


class _LazySupabaseProxy:
    """Transparent proxy that forwards every attribute access to the real client."""

    def __getattr__(self, name: str):
        return getattr(_get_client(), name)

    def __repr__(self) -> str:
        return f"<LazySupabaseProxy wrapping {_get_client()!r}>"


supabase: "Client" = _LazySupabaseProxy()  # type: ignore[assignment]

