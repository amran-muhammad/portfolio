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
4. [`supabase/migrations/20261229000004_site_content.sql`](../supabase/migrations/20261229000004_site_content.sql): what the home page reads
5. [`supabase/seed.sql`](../supabase/seed.sql): your current website content

If you already ran the first three files and the content file, run only the fourth one now.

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

## 6. Publish the website

The website is served by GitHub Pages from the `master` branch.

1. Check the site on your own computer first: `npm start`, then open http://127.0.0.1:4173. Change something small in the admin and reload the page. The change should appear.
2. Commit `assets/js/supabase-config.js` and merge your branch into `master`. GitHub Pages publishes it within a few minutes.
3. On GitHub, open **Settings > Actions > General > Workflow permissions** and allow **Read and write permissions**.
4. Open **Actions > Save content > Run workflow** once. After that it runs every day.
5. Go through the checklist below on the live site.

### What happens when you edit content

- **Visitors** see a change as soon as they load the page. You don't need to publish the site again.
- **Search engines and link previews** read a copy saved in the page. The **Save content** job refreshes it every day, and you can run it by hand at any time. To do it on your own computer, run `npm run save-content` and commit the changed files.
- **If Supabase is down**, visitors see the saved copy of the home page, and the contact form sends an email instead. The project and blog pages show a message with a **Try again** button.

GitHub turns off scheduled jobs after 60 days without activity in a repository. If that happens, open the job in **Actions** and turn it on again. The daily visit should also keep a free Supabase project from being paused for inactivity.

## 7. Testing checklist

Automatic tests cover most of this on a local copy. These are the checks to do by hand on the live site.

**Content**
- [ ] The home page shows your name, projects, experience, education and skills.
- [ ] A project saved as a draft does not appear. After you publish it, it does.
- [ ] A project with a description or gallery has a **Details** link, and its page opens.
- [ ] Search, categories and sorting work together.
- [ ] The first published certificate, testimonial or blog post makes its section appear.
- [ ] Bangla and English, and the dark and light themes, look right on a phone and a computer.

**Contact form**
- [ ] A test message appears in the admin under **Messages**.
- [ ] The email alert arrives in your inbox.

**Security**
- [ ] `/admin/` sends you to the login page when you are logged out.
- [ ] Creating a new account is turned off in Supabase.
- [ ] In a private window, `https://YOUR-PROJECT.supabase.co/rest/v1/contact_messages?apikey=YOUR_PUBLISHABLE_KEY` shows no messages.
- [ ] The repository has no secret key, `service_role` key or password.

## Good to know

- New items start as drafts. Visitors only see published ones.
- Uploaded files are public to anyone who has the address, even when the item using them is a draft.
- The contact form accepts up to 3 messages an hour from one email address, and 30 an hour in total.

## Test everything on your own computer

With Docker running:

```
npm run db:start
npm run test:database
npm run db:stop
```

The tests reset the **local** database each time. They never connect to your real project.
