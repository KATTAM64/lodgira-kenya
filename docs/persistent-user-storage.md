# Persistent user accounts

The app's in-memory store is not persistent in Vercel serverless functions. User records now use Supabase Postgres, and login cookies are signed so they remain valid across function instances.

## Set up Supabase

1. Create a Supabase project.
2. In the SQL Editor, run [`supabase/schema.sql`](../supabase/schema.sql).
3. Copy the project's **Project URL** and **service_role key** from Project Settings → API.
4. In Vercel, set the Supabase URL and server-only secret for the Production environment. Use either pair:
   - `SUPABASE_URL`: the Project URL, and `SUPABASE_SERVICE_ROLE_KEY`: the service_role key; or
   - `SUPABASE_PROJECT_REF`: the project reference, and `SUPABASE_SECRET_KEY`: a Supabase secret key.
5. Redeploy the app.

Keep the service-role/secret key server-only: do not prefix it with `NEXT_PUBLIC_`, commit it, or expose it to client-side code.

After redeployment, users whose registrations were held only in the old in-memory store will need to register again; those records cannot be recovered.
