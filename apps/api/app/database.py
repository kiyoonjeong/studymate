from supabase import create_client, Client
from app.config import settings

# Anon client (respects RLS — used for user-scoped reads when passing JWT)
def get_anon_client() -> Client:
    return create_client(settings.supabase_url, settings.supabase_anon_key)

# Service role client (bypasses RLS — used for admin writes, e.g. inserting AI-generated questions)
def get_service_client() -> Client:
    return create_client(settings.supabase_url, settings.supabase_service_role_key)
