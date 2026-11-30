-- Preserve existing territory when introducing district-level selections.
DO $$
BEGIN
  IF to_regclass('manufacturer_districts') IS NULL THEN
    CREATE TABLE manufacturer_districts (
      manufacturer_id UUID NOT NULL REFERENCES organizations(id),
      district_id UUID NOT NULL REFERENCES districts(id),
      PRIMARY KEY (manufacturer_id, district_id)
    );
    INSERT INTO manufacturer_districts (manufacturer_id, district_id)
    SELECT DISTINCT mb.manufacturer_id, b.district_id
    FROM manufacturer_blocks mb JOIN blocks b ON b.id = mb.block_id;
  END IF;
END $$;
