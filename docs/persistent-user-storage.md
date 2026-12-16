# Persistent user accounts

The app's in-memory store is not persistent in Vercel serverless functions. User accounts and property listings use Supabase Postgres, listing photos use Supabase Storage, and login cookies are signed so they remain valid across function instances.

## Set up Supabase

1. Create a Supabase project.
2. In the SQL Editor, run the full contents of [`supabase/schema.sql`](../supabase/schema.sql). If you already created `public.users`, it is safe to run again; it also creates the listings table and public listing-photo bucket.
3. Copy the project's **Project URL** and **service_role key** from Project Settings → API.
4. In Vercel, set the Supabase URL and server-only secret for the Production environment. Use either pair:
   - `SUPABASE_URL`: the Project URL, and `SUPABASE_SERVICE_ROLE_KEY`: the service_role key; or
   - `SUPABASE_PROJECT_REF`: the project reference, and `SUPABASE_SECRET_KEY`: a Supabase secret key.
5. Redeploy the app.

Keep the service-role/secret key server-only: do not prefix it with `NEXT_PUBLIC_`, commit it, or expose it to client-side code.

Accounts and listings created before persistent storage was configured existed only in server memory and cannot be recovered after that instance ended; users will need to register again and recreate those listings.
