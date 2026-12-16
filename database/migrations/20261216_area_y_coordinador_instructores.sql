BEGIN;

ALTER TABLE public.instructores
    ADD COLUMN IF NOT EXISTS id_coordinador character varying;

ALTER TABLE public.instructores
    ADD COLUMN IF NOT EXISTS id_area integer;

-- Los instructores existentes heredan el área de su coordinador cuando es posible.
UPDATE public.instructores i
SET id_area = c.id_area
FROM public.coordinadores c
WHERE c.identi_user::text = i.id_coordinador::text
  AND i.id_area IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_instructores_areas'
    ) THEN
        ALTER TABLE public.instructores
            ADD CONSTRAINT fk_instructores_areas
            FOREIGN KEY (id_area) REFERENCES public.areas(id_area) NOT VALID;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_instructores_coordinadores'
    ) THEN
        ALTER TABLE public.instructores
            ADD CONSTRAINT fk_instructores_coordinadores
            FOREIGN KEY (id_coordinador)
            REFERENCES public.coordinadores(identi_user) NOT VALID;
    END IF;
END $$;

COMMIT;
