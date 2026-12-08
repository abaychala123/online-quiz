# Grade 9–12 Secondary School Quiz Academy

A static HTML/CSS/JavaScript frontend backed by Supabase Auth and **Supabase PostgreSQL**.

## Features
- Student registration with grade selection and 200 ETB one-time fee.
- Manual CBE payment-reference submission and admin approval.
- Admin and student roles enforced by PostgreSQL RLS and security-definer RPCs.
- Grade 9–12 subject catalogue (12 configurable subjects per grade).
- Unlimited question-bank rows at the application level; CSV import is chunked in batches of 500.
- Questions have four options, correct answer, topic, difficulty, marks and a required explanation.
- Secure practice-question retrieval and server-side grading; answer keys are not returned before submission.
- Student results and recent attempt history.

## 1. Create Supabase project
Create a project at https://supabase.com. Open SQL Editor and run `sql/schema.sql` in full.

## 2. Configure frontend
Edit `assets/js/config.js` and replace:
- `https://zhffxmjirswydezlrxsq.supabase.co`
- `sb_publishable_KWxwWAx69QFcGxBEOwTb8A_bqDUVYOy`

Use the Project URL and anon/public key from Project Settings → API. **Never place the service_role key in browser code.**

Optionally set `window.CBE_ACCOUNT_DISPLAY` in `assets/js/config.js` to your official CBE account display text. Do not collect or publish a personal account number without confirming it is the institution's intended payment account.

## 3. Create the first admin
Register your own account using the website. Confirm your email if Supabase email confirmation is enabled. Then run this SQL in Supabase SQL Editor, replacing the email:
```sql
update public.profiles set role='admin', account_status='approved'
where email='admin@example.com';
```
Never expose admin registration on the public website. Admin role assignment is a trusted SQL operation.

## 4. Configure CBE payment
Set the school's verified CBE account details in the payment page display. Students pay 200 ETB externally and submit the CBE transaction reference/date. Admin checks the CBE statement/receipt independently and clicks Approve or Reject. This website does not initiate or verify CBE transactions automatically.

## 5. Run the website
Serve the folder with any static web server (for example VS Code Live Server) or deploy it to a static host. Open `index.html` through the local server, not `file://`.

## 6. Upload questions
Sign in as admin → Admin console → select grade and subject → upload CSV. Required headers:
`question,option_a,option_b,option_c,option_d,correct,explanation`
Optional headers: `topic,difficulty,marks`.

The importer validates the file and inserts batches of 500. It does not impose a fixed question limit. Supabase/database plan limits, storage, network request size, and browser memory still apply. For very large datasets, upload multiple CSV files.

## 7. About the 14,400-question target
The database is prepared for 14,400+ questions (4 grades × 12 subjects × 300 questions), and does not cap the count. The supplied CSV is a format example, **not 14,400 curriculum-reviewed questions**. The question bank must be populated with accurate, grade-specific questions and explanations based on the approved Ethiopian curriculum. Do not use fabricated placeholder questions as examination content.

## Security notes
- RLS controls student/admin access.
- Students cannot change their role or approval state.
- Admin review is performed by a PostgreSQL function that verifies the caller is an admin.
- Correct answers are hidden from the question retrieval function and returned only after server-side grading.
- CBE payment verification is manual and must be checked against the official bank record.


## 8. Profile pictures (student and admin)
The student and admin dashboards show a profile image beside the account name at the top-right. Users can choose a JPG, PNG, or WebP image up to 3 MB and replace it later. Images are stored in the public-read `profile-pictures` Supabase Storage bucket; each signed-in user can upload/update/delete only their own avatar object.

If you already ran an older version of `sql/schema.sql`, run the updated full schema again in Supabase SQL Editor. It adds `profiles.avatar_url`, the Storage bucket, and its access policies.
