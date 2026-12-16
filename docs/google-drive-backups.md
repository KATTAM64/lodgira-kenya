# Encrypted Google Drive backups

The scheduled GitHub Actions workflow backs up the Supabase application database and every object in the `listing-photos` bucket daily. It encrypts the archive client-side using rclone's crypt remote, uploads it to Google Drive, verifies the uploaded filename, and removes encrypted backups older than 90 days. The job fails if a listing references a photo missing from Storage.

## One-time setup

Use a dedicated Google account or a dedicated Drive folder. The Drive connection is authorized by rclone using Google OAuth; do not use a service account for a personal Gmail Drive because service accounts do not have personal Drive storage quota.

1. In Google Cloud Console, create a project and enable the Google Drive API.
2. Configure an OAuth consent screen for your own use, add your account as a test user while setting it up, and create an OAuth client ID of type **Desktop app**. Use an account dedicated to backups if possible. For an unattended daily job, set the consent screen to **In production**; testing-mode refresh tokens can expire after seven days. Google may show an unverified-app warning for a personal OAuth client.
3. Install rclone on your computer and run `rclone config`. Create a Google Drive remote named `drive` and finish the browser authorization.
4. In `rclone config`, create a second remote of type **crypt**, named `lodgira-backup`, with remote path `drive:Lodgira Backups`. Enable filename and directory encryption and set strong encryption passwords. Keep these passwords safe: without them, Drive backups cannot be decrypted.
5. Run `rclone config file` and securely copy the entire configuration file contents.
6. In the Lodgira GitHub repository, open [Actions secrets](https://github.com/KATTAM64/lodgira-kenya/settings/secrets/actions) and add these repository secrets:
   - `SUPABASE_URL`: the Supabase project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: the server-only Supabase service-role/secret key.
   - `SUPABASE_DB_URL`: the PostgreSQL connection URI from Supabase Database settings. Use the direct connection or **Session pooler** connection, not the transaction pooler. Ensure the URI requires SSL (`sslmode=require`) and URL-encode special characters in the password.
   - `RCLONE_CONFIG`: the complete rclone configuration from step 5. This includes the Google OAuth token and encryption settings; never commit it or share it publicly.
7. Open the repository's **Actions** tab, choose **Daily encrypted data backup**, and click **Run workflow**. Confirm it completes successfully and that an encrypted archive appears in the Drive `Lodgira Backups` folder. Scheduled backups run daily at 02:17 UTC.

The runner only has read access to repository contents. Supabase and Drive credentials are provided as GitHub Actions secrets and are not written into the repository. Backups contain personal information and password hashes; keep the Drive account private and protect the rclone configuration and encryption passwords.

## Restore procedure

Restore into a new Supabase project first, rather than overwriting production. This protects the live data while you verify the recovery.

1. Install rclone and use the same rclone configuration and encryption passwords.
2. Copy the chosen encrypted archive from Drive and extract it:

   ```sh
   rclone copyto "lodgira-backup:BACKUP_ARCHIVE_NAME.tar.gz" ./lodgira-backup.tar.gz
   mkdir -p ./lodgira-restore
   tar -xzf ./lodgira-backup.tar.gz -C ./lodgira-restore
   ```

3. Create a Supabase project, run [`supabase/schema.sql`](../supabase/schema.sql) in its SQL Editor, and set `RESTORE_DB_URL` to its SSL-enabled direct or Session pooler database URI.
4. Restore the backed-up application data. Run each command once, in this order:

   ```sh
   pg_restore --data-only --no-owner --no-acl --table=public.users --dbname="$RESTORE_DB_URL" ./lodgira-restore/database.dump
   pg_restore --data-only --no-owner --no-acl --table=public.listings --dbname="$RESTORE_DB_URL" ./lodgira-restore/database.dump
   pg_restore --data-only --no-owner --no-acl --table=public.messages --dbname="$RESTORE_DB_URL" ./lodgira-restore/database.dump
   ```

5. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the new project's values, then restore image files and update listing URLs to the new project:

   ```sh
   BACKUP_DIRECTORY=./lodgira-restore node scripts/restore-supabase-storage.mjs
   ```

6. Configure the new project credentials in Vercel, deploy, and verify that users can log in, listings and conversations load, and listing images display before directing traffic to it.

Test this restore process occasionally. A backup is only dependable once a restore has been verified.
