-- Garden City LLC. Admin — run in Supabase SQL Editor (project uohojwxeiadqdauycfio)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- site_settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_name text DEFAULT 'Garden City LLC.',
  logo_url text,
  hero_title_ar text,
  hero_title_en text,
  hero_subtitle_ar text,
  hero_subtitle_en text,
  hero_bg_url text,
  about_title_ar text,
  about_title_en text,
  about_text_ar text,
  about_text_en text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- facilities
CREATE TABLE IF NOT EXISTS public.facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  description_ar text,
  description_en text,
  icon text,
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- services
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_ar text NOT NULL,
  title_en text NOT NULL,
  description_ar text,
  description_en text,
  icon text,
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- gallery_items (canonical) + gallery mirror
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text DEFAULT '',
  category text DEFAULT 'general',
  image_url text NOT NULL,
  title_ar text,
  title_en text,
  category_ar text,
  category_en text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text DEFAULT '',
  category text DEFAULT 'general',
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.sync_gallery_items_to_gallery()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.gallery (id, title, category, image_url, created_at)
    VALUES (NEW.id, COALESCE(NEW.title, ''), COALESCE(NEW.category, 'general'), NEW.image_url, NEW.created_at)
    ON CONFLICT (id) DO UPDATE
      SET title = EXCLUDED.title,
          category = EXCLUDED.category,
          image_url = EXCLUDED.image_url;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE public.gallery
      SET title = COALESCE(NEW.title, ''),
          category = COALESCE(NEW.category, 'general'),
          image_url = NEW.image_url
      WHERE id = NEW.id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    DELETE FROM public.gallery WHERE id = OLD.id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_gallery_items ON public.gallery_items;
CREATE TRIGGER trg_sync_gallery_items
AFTER INSERT OR UPDATE OR DELETE ON public.gallery_items
FOR EACH ROW EXECUTE FUNCTION public.sync_gallery_items_to_gallery();

-- management_contacts
CREATE TABLE IF NOT EXISTS public.management_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label_ar text NOT NULL,
  label_en text NOT NULL,
  type text NOT NULL DEFAULT 'phone',
  value text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- contact_messages
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  subject text,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- admin_credentials
CREATE TABLE IF NOT EXISTS public.admin_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  password text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (site_name)
SELECT 'Garden City LLC.'
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings LIMIT 1);

INSERT INTO public.admin_credentials (username, password)
SELECT 'admin', '20262026'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_credentials LIMIT 1);

-- RLS
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.management_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_all_site_settings" ON public.site_settings;
CREATE POLICY "anon_all_site_settings" ON public.site_settings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_facilities" ON public.facilities;
CREATE POLICY "anon_all_facilities" ON public.facilities FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_services" ON public.services;
CREATE POLICY "anon_all_services" ON public.services FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_gallery_items" ON public.gallery_items;
CREATE POLICY "anon_all_gallery_items" ON public.gallery_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_gallery" ON public.gallery;
CREATE POLICY "anon_all_gallery" ON public.gallery FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_management_contacts" ON public.management_contacts;
CREATE POLICY "anon_all_management_contacts" ON public.management_contacts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_contact_messages" ON public.contact_messages;
CREATE POLICY "anon_all_contact_messages" ON public.contact_messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_admin_credentials" ON public.admin_credentials;
CREATE POLICY "anon_all_admin_credentials" ON public.admin_credentials FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Storage buckets
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read images" ON storage.objects;
CREATE POLICY "Public read images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('images', 'gallery'));

DROP POLICY IF EXISTS "Public upload images" ON storage.objects;
CREATE POLICY "Public upload images"
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id IN ('images', 'gallery'));

DROP POLICY IF EXISTS "Public update images" ON storage.objects;
CREATE POLICY "Public update images"
  ON storage.objects FOR UPDATE TO anon, authenticated
  USING (bucket_id IN ('images', 'gallery'))
  WITH CHECK (bucket_id IN ('images', 'gallery'));

DROP POLICY IF EXISTS "Public delete images" ON storage.objects;
CREATE POLICY "Public delete images"
  ON storage.objects FOR DELETE TO anon, authenticated
  USING (bucket_id IN ('images', 'gallery'));
