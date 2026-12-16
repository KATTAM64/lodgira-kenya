# Persistent user accounts

The app's in-memory store is not persistent in Vercel serverless functions. User accounts, property listings, and messages use Supabase Postgres, listing photos use Supabase Storage, and login cookies are signed so they remain valid across function instances. Message conversations remain saved even if the related listing is removed.

## Set up Supabase

1. Create a Supabase project.
2. In the SQL Editor, run the full contents of [`supabase/schema.sql`](../supabase/schema.sql). It is safe to rerun; it creates any missing users, listings, and messages tables and the public listing-photo bucket.
3. Copy the project's **Project URL** and **service_role key** from Project Settings → API.
4. In Vercel, set the Supabase URL and server-only secret for the Production environment. Use either pair:
   - `SUPABASE_URL`: the Project URL, and `SUPABASE_SERVICE_ROLE_KEY`: the service_role key; or
   - `SUPABASE_PROJECT_REF`: the project reference, and `SUPABASE_SECRET_KEY`: a Supabase secret key.
5. Redeploy the app.

Keep the service-role/secret key server-only: do not prefix it with `NEXT_PUBLIC_`, commit it, or expose it to client-side code.

Accounts, listings, and messages created before persistent storage was configured existed only in server memory and cannot be recovered after that instance ended. Users will need to register again, recreate listings, and resend any lost messages.

For automated encrypted Google Drive backups and recovery instructions, see [`google-drive-backups.md`](./google-drive-backups.md).
