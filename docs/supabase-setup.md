# Supabase setup

You need this once. It creates the database, the file storage and your admin login.

## 1. Create the project

1. Sign in at [supabase.com](https://supabase.com) and choose **New project**.
2. Pick a region near your visitors and create a strong database password. Keep it private.

## 2. Create the database

Open **SQL Editor**. For each file below, in this order, paste the whole file into a new query and choose **Run**:

1. [`supabase/migrations/20261229000001_schema.sql`](../supabase/migrations/20261229000001_schema.sql): tables
2. [`supabase/migrations/20261229000002_security.sql`](../supabase/migrations/20261229000002_security.sql): who can read and change what
3. [`supabase/migrations/20261229000003_storage.sql`](../supabase/migrations/20261229000003_storage.sql): image and document storage
4. [`supabase/seed.sql`](../supabase/seed.sql): your current website content

Each file should finish without an error. If one fails, stop there and fix it before you run the next.

## 3. Create your admin login

1. In **Authentication**, open the sign-in settings and turn off **Allow new users to sign up**.
2. In **Authentication > Users**, choose **Add user > Create new user**. Enter your email and a new, strong password, and tick **Auto Confirm User**.
3. In **SQL Editor**, run this with your own email address:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'YOUR_ADMIN_EMAIL';
   ```

4. Check it with `select count(*) from public.admin_users;`. The answer should be 1. If it is 0, the email address did not match.

To remove an admin, delete their row from `admin_users` in the SQL Editor. This can't be done through the website, on purpose.

## 4. Connect the website

In the project's API settings, copy these two values:

- **Project URL**, such as `https://abcd.supabase.co`
- **Publishable key**, which starts with `sb_publishable_`

Put them in [`assets/js/supabase-config.js`](../assets/js/supabase-config.js):

```js
window.SUPABASE_CONFIG = {
  url: 'https://abcd.supabase.co',
  publishableKey: 'sb_publishable_...',
};
```

Both are safe in website code, because the database rules decide what they can do. Never put a **secret** key, a **service_role** key or the database password in this repository.

## 5. Open the admin

Run `npm start`, open http://127.0.0.1:4173/admin/login.html and log in with the user from step 3. If you forget the password, set a new one in the Supabase dashboard.

## Good to know

- New items start as drafts. Visitors only see published ones.
- Uploaded files are public to anyone who has the address, even when the item using them is a draft.
- The contact form accepts up to 3 messages an hour from one email address, and 30 an hour in total.

## Test the database and admin on your own computer

With Docker running:

```
npm run db:start
npm run test:database
npm run db:stop
```

The tests reset the **local** database each time. They never connect to your real project.
