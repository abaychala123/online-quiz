
-- ============================================================
-- GRADE 9-12 SECONDARY SCHOOL QUIZ APPLICATION
-- PostgreSQL / Supabase
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- 1. STUDENT AND ADMIN PROFILES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    grade SMALLINT CHECK (grade BETWEEN 9 AND 12),
    role TEXT NOT NULL DEFAULT 'student'
        CHECK (role IN ('admin', 'student')),
    account_status TEXT NOT NULL DEFAULT 'pending_payment'
        CHECK (account_status IN (
            'pending_payment',
            'pending_review',
            'approved',
            'rejected',
            'suspended'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. REMOVE OLD REGISTRATION TRIGGERS
-- ============================================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
DROP TRIGGER IF EXISTS on_quiz_user_created ON auth.users;

-- ============================================================
-- 3. ONE REGISTRATION FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_quiz_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        phone,
        grade,
        role,
        account_status
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data->>'full_name',
            split_part(NEW.email, '@', 1)
        ),
        NEW.email,
        NEW.raw_user_meta_data->>'phone',
        NULLIF(NEW.raw_user_meta_data->>'grade', '')::SMALLINT,
        'student',
        'pending_payment'
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

CREATE TRIGGER on_quiz_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_quiz_user();

-- ============================================================
-- 4. ADMIN CHECK FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_quiz_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    );
$$;

-- ============================================================
-- 5. SUBJECTS FOR GRADES 9-12
-- ============================================================

CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grade SMALLINT NOT NULL CHECK (grade BETWEEN 9 AND 12),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (grade, name)
);

INSERT INTO public.subjects (grade, name)
SELECT g.grade, s.name
FROM generate_series(9, 12) AS g(grade)
CROSS JOIN (
    VALUES
        ('English'),
        ('Mathematics'),
        ('Physics'),
        ('Chemistry'),
        ('Biology'),
        ('Geography'),
        ('History'),
        ('Citizenship Education'),
        ('Economics'),
        ('Information Technology (IT)'),
        ('Health and Physical Education (HPE)'),
        ('Agriculture')
) AS s(name)
ON CONFLICT (grade, name) DO NOTHING;

-- ============================================================
-- 6. STUDENT PAYMENTS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC(10,2) NOT NULL DEFAULT 200
        CHECK (amount = 200),
    currency TEXT NOT NULL DEFAULT 'ETB'
        CHECK (currency = 'ETB'),
    method TEXT NOT NULL DEFAULT 'CBE'
        CHECK (method = 'CBE'),
    transaction_ref TEXT NOT NULL,
    paid_at DATE NOT NULL,
    receipt_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_note TEXT,
    reviewed_by UUID REFERENCES public.profiles(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (method, transaction_ref)
);

-- ============================================================
-- 7. QUESTIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL
        REFERENCES public.subjects(id) ON DELETE CASCADE,
    grade SMALLINT NOT NULL CHECK (grade BETWEEN 9 AND 12),
    question TEXT NOT NULL,
    options JSONB NOT NULL
        CHECK (
            jsonb_typeof(options) = 'array'
            AND jsonb_array_length(options) = 4
        ),
    correct_index SMALLINT NOT NULL
        CHECK (correct_index BETWEEN 0 AND 3),
    explanation TEXT NOT NULL,
    topic TEXT,
    difficulty TEXT NOT NULL DEFAULT 'medium'
        CHECK (difficulty IN ('easy', 'medium', 'hard')),
    marks NUMERIC(6,2) NOT NULL DEFAULT 1
        CHECK (marks > 0),
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS questions_subject_grade_idx
ON public.questions(subject_id, grade);

CREATE INDEX IF NOT EXISTS questions_created_idx
ON public.questions(created_at);

-- ============================================================
-- 8. QUIZ ATTEMPTS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL
        REFERENCES public.subjects(id),
    score NUMERIC(10,2) NOT NULL,
    total NUMERIC(10,2) NOT NULL,
    question_count INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS quiz_attempts_student_idx
ON public.quiz_attempts(student_id, created_at DESC);

-- ============================================================
-- 9. APPLICATION SETTINGS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.app_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL
);

INSERT INTO public.app_settings(key, value)
VALUES
    ('practice_question_count', '20'::JSONB),
    ('practice_duration_minutes', '20'::JSONB),
    ('registration_fee_etb', '200'::JSONB)
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- 10. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 11. PROFILE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "profile self or admin read"
ON public.profiles;

CREATE POLICY "profile self or admin read"
ON public.profiles
FOR SELECT TO authenticated
USING (
    id = auth.uid()
    OR public.is_quiz_admin()
);

DROP POLICY IF EXISTS "admin manage profiles"
ON public.profiles;

CREATE POLICY "admin manage profiles"
ON public.profiles
FOR UPDATE TO authenticated
USING (public.is_quiz_admin())
WITH CHECK (public.is_quiz_admin());

-- ============================================================
-- 12. PROFILE PICTURE FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.set_my_profile_avatar(
    p_avatar_url TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_avatar_url IS NULL
       OR LENGTH(p_avatar_url) > 2048 THEN
        RAISE EXCEPTION 'Invalid avatar URL';
    END IF;

    UPDATE public.profiles
    SET avatar_url = p_avatar_url
    WHERE id = auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Profile not found';
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_my_profile_avatar(TEXT)
TO authenticated;

-- ============================================================
-- 13. PROFILE PICTURE STORAGE
-- ============================================================

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'profile-pictures',
    'profile-pictures',
    TRUE,
    3145728,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id)
DO UPDATE SET
    public = TRUE,
    file_size_limit = 3145728,
    allowed_mime_types =
        ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Avatar images are publicly readable"
ON storage.objects;

CREATE POLICY "Avatar images are publicly readable"
ON storage.objects
FOR SELECT
USING (bucket_id = 'profile-pictures');

DROP POLICY IF EXISTS "Users upload own avatar"
ON storage.objects;

CREATE POLICY "Users upload own avatar"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

DROP POLICY IF EXISTS "Users update own avatar"
ON storage.objects;

CREATE POLICY "Users update own avatar"
ON storage.objects
FOR UPDATE TO authenticated
USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
)
WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

DROP POLICY IF EXISTS "Users delete own avatar"
ON storage.objects;

CREATE POLICY "Users delete own avatar"
ON storage.objects
FOR DELETE TO authenticated
USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

-- ============================================================
-- 14. SUBJECT POLICIES
-- ============================================================

DROP POLICY IF EXISTS "subjects authenticated read"
ON public.subjects;

CREATE POLICY "subjects authenticated read"
ON public.subjects
FOR SELECT TO authenticated
USING (TRUE);

DROP POLICY IF EXISTS "admin manage subjects"
ON public.subjects;

CREATE POLICY "admin manage subjects"
ON public.subjects
FOR ALL TO authenticated
USING (public.is_quiz_admin())
WITH CHECK (public.is_quiz_admin());

-- ============================================================
-- 15. PAYMENT POLICIES
-- ============================================================

DROP POLICY IF EXISTS "student own payments read"
ON public.payments;

CREATE POLICY "student own payments read"
ON public.payments
FOR SELECT TO authenticated
USING (
    student_id = auth.uid()
    OR public.is_quiz_admin()
);

DROP POLICY IF EXISTS "student submit own pending payment"
ON public.payments;

CREATE POLICY "student submit own pending payment"
ON public.payments
FOR INSERT TO authenticated
WITH CHECK (
    student_id = auth.uid()
    AND status = 'pending'
    AND amount = 200
    AND method = 'CBE'
);

DROP POLICY IF EXISTS "admin manage payments"
ON public.payments;

CREATE POLICY "admin manage payments"
ON public.payments
FOR UPDATE TO authenticated
USING (public.is_quiz_admin())
WITH CHECK (public.is_quiz_admin());

-- ============================================================
-- 16. QUESTION POLICIES
-- ============================================================

DROP POLICY IF EXISTS "admin manage questions"
ON public.questions;

CREATE POLICY "admin manage questions"
ON public.questions
FOR ALL TO authenticated
USING (public.is_quiz_admin())
WITH CHECK (public.is_quiz_admin());

-- ============================================================
-- 17. QUIZ ATTEMPT POLICIES
-- ============================================================

DROP POLICY IF EXISTS "student own attempts read"
ON public.quiz_attempts;

CREATE POLICY "student own attempts read"
ON public.quiz_attempts
FOR SELECT TO authenticated
USING (
    student_id = auth.uid()
    OR public.is_quiz_admin()
);

-- ============================================================
-- 18. SETTINGS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "settings read"
ON public.app_settings;

CREATE POLICY "settings read"
ON public.app_settings
FOR SELECT TO authenticated
USING (TRUE);

DROP POLICY IF EXISTS "settings admin manage"
ON public.app_settings;

CREATE POLICY "settings admin manage"
ON public.app_settings
FOR ALL TO authenticated
USING (public.is_quiz_admin())
WITH CHECK (public.is_quiz_admin());

-- ============================================================
-- 19. ADMIN PAYMENT APPROVAL
-- ============================================================

CREATE OR REPLACE FUNCTION public.admin_review_payment(
    p_payment_id UUID,
    p_approve BOOLEAN,
    p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_student UUID;
BEGIN
    IF NOT public.is_quiz_admin() THEN
        RAISE EXCEPTION 'Administrator permission required';
    END IF;

    SELECT student_id
    INTO v_student
    FROM public.payments
    WHERE id = p_payment_id
      AND status = 'pending'
    FOR UPDATE;

    IF v_student IS NULL THEN
        RAISE EXCEPTION 'Pending payment not found';
    END IF;

    UPDATE public.payments
    SET
        status = CASE
            WHEN p_approve THEN 'approved'
            ELSE 'rejected'
        END,
        admin_note = p_note,
        reviewed_by = auth.uid(),
        reviewed_at = NOW()
    WHERE id = p_payment_id;

    UPDATE public.profiles
    SET account_status = CASE
        WHEN p_approve THEN 'approved'
        ELSE 'rejected'
    END
    WHERE id = v_student
      AND role = 'student';
END;
$$;

GRANT EXECUTE ON FUNCTION
public.admin_review_payment(UUID, BOOLEAN, TEXT)
TO authenticated;

-- ============================================================
-- 20. GET PRACTICE QUESTIONS
-- Correct answers are not returned here.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_practice_questions(
    p_subject_id UUID,
    p_limit INTEGER DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_grade INTEGER;
    v_status TEXT;
    v_count INTEGER;
    v_result JSONB;
BEGIN
    SELECT grade, account_status
    INTO v_grade, v_status
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'student';

    IF v_grade IS NULL OR v_status <> 'approved' THEN
        RAISE EXCEPTION 'Approved student account required';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.subjects
        WHERE id = p_subject_id
          AND grade = v_grade
    ) THEN
        RAISE EXCEPTION 'Subject is not available for your grade';
    END IF;

    SELECT COALESCE(
        (value #>> '{}')::INTEGER,
        20
    )
    INTO v_count
    FROM public.app_settings
    WHERE key = 'practice_question_count';

    v_count := GREATEST(
        1,
        LEAST(COALESCE(p_limit, v_count), 100)
    );

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', q.id,
                'question', q.question,
                'options', q.options,
                'topic', q.topic,
                'marks', q.marks
            )
            ORDER BY random()
        ),
        '[]'::JSONB
    )
    INTO v_result
    FROM (
        SELECT *
        FROM public.questions
        WHERE subject_id = p_subject_id
          AND grade = v_grade
        ORDER BY random()
        LIMIT v_count
    ) q;

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION
public.get_practice_questions(UUID, INTEGER)
TO authenticated;

-- ============================================================
-- 21. SUBMIT AND GRADE ANSWERS
-- ============================================================

CREATE OR REPLACE FUNCTION public.submit_practice_answers(
    p_subject_id UUID,
    p_answers JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_grade INTEGER;
    v_status TEXT;
    q RECORD;
    v_idx INTEGER;
    v_score NUMERIC := 0;
    v_total NUMERIC := 0;
    v_review JSONB := '[]'::JSONB;
    v_count INTEGER := 0;
BEGIN
    SELECT grade, account_status
    INTO v_grade, v_status
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'student';

    IF v_grade IS NULL OR v_status <> 'approved' THEN
        RAISE EXCEPTION 'Approved student account required';
    END IF;

    IF jsonb_typeof(p_answers) <> 'object' THEN
        RAISE EXCEPTION 'Answers must be an object';
    END IF;

    FOR q IN
        SELECT
            id,
            question,
            options,
            correct_index,
            explanation,
            marks
        FROM public.questions
        WHERE subject_id = p_subject_id
          AND grade = v_grade
          AND id IN (
              SELECT key::UUID
              FROM jsonb_each(p_answers)
          )
    LOOP
        v_count := v_count + 1;
        v_total := v_total + q.marks;

        BEGIN
            v_idx := (p_answers->>q.id::TEXT)::INTEGER;
        EXCEPTION WHEN OTHERS THEN
            v_idx := -1;
        END;

        IF v_idx = q.correct_index THEN
            v_score := v_score + q.marks;
        END IF;

        v_review := v_review || jsonb_build_array(
            jsonb_build_object(
                'question', q.question,
                'options', q.options,
                'correct_index', q.correct_index,
                'is_correct', (v_idx = q.correct_index),
                'explanation', q.explanation,
                'marks', q.marks
            )
        );
    END LOOP;

    IF v_count = 0 THEN
        RAISE EXCEPTION 'No valid answers were submitted';
    END IF;

    INSERT INTO public.quiz_attempts (
        student_id,
        subject_id,
        score,
        total,
        question_count
    )
    VALUES (
        auth.uid(),
        p_subject_id,
        v_score,
        v_total,
        v_count
    );

    RETURN jsonb_build_object(
        'score', v_score,
        'total', v_total,
        'question_count', v_count,
        'review', v_review
    );
END;
$$;

GRANT EXECUTE ON FUNCTION
public.submit_practice_answers(UUID, JSONB)
TO authenticated;

-- ============================================================
-- 22. FIRST ADMIN ACCOUNT
-- Run separately after registering your admin account.
-- ============================================================

-- UPDATE public.profiles
-- SET role = 'admin',
--     account_status = 'approved'
-- WHERE email = 'YOUR_ADMIN_EMAIL';
