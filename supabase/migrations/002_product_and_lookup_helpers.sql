-- ============================================================================
-- KULM Wholesale Bamboo Procurement Platform — Product Update & Order Lookup RPCs
-- ============================================================================
-- Run manually in Supabase SQL Editor after 001_initial_schema.sql.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- RPC 4: Atomic Product Update (stock, active, grade, proportional tier scaling)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_update_product(
  p_id         text,
  p_stock      integer DEFAULT NULL,
  p_active     boolean DEFAULT NULL,
  p_base_price numeric DEFAULT NULL,
  p_grade      text    DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_product     public.products%ROWTYPE;
  v_next_stock  integer;
  v_next_active boolean;
  v_next_grade  text;
  v_next_tiers  jsonb;
  v_first_price numeric;
  v_ratio       numeric;
BEGIN
  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Product not found';
  END IF;

  v_next_stock  := CASE WHEN p_stock IS NOT NULL THEN GREATEST(0, p_stock) ELSE v_product.stock END;
  v_next_active := COALESCE(p_active, v_product.active);
  v_next_grade  := CASE WHEN p_grade IS NOT NULL THEN p_grade ELSE v_product.grade END;
  v_next_tiers  := v_product.tiers;

  IF p_base_price IS NOT NULL THEN
    IF p_base_price <= 0 THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Base price must be greater than zero.';
    END IF;

    v_first_price := COALESCE((v_product.tiers->0->>'price')::numeric, 0);
    IF v_first_price <= 0 THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Existing base tier price is invalid for proportional scaling.';
    END IF;

    v_ratio := p_base_price / v_first_price;

    SELECT jsonb_agg(
      jsonb_build_object(
        'min', (t->>'min')::integer,
        'label', t->>'label',
        'price', round(((t->>'price')::numeric * v_ratio), 2)::float8
      )
      ORDER BY ord
    )
    INTO v_next_tiers
    FROM jsonb_array_elements(v_product.tiers) WITH ORDINALITY AS arr(t, ord);
  END IF;

  UPDATE public.products
  SET
    stock  = v_next_stock,
    active = v_next_active,
    grade  = v_next_grade,
    tiers  = v_next_tiers
  WHERE id = p_id
  RETURNING * INTO v_product;

  RETURN public.format_product_dto(v_product);
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 5: Exact Case-Insensitive Order Lookup (no SQL LIKE wildcard matching)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_get_order_by_id(p_id text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT public.format_order_dto(o)
  FROM public.orders o
  WHERE lower(o.id) = lower(trim(COALESCE(p_id, '')))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.rpc_update_product(text, integer, boolean, numeric, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_get_order_by_id(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.rpc_update_product(text, integer, boolean, numeric, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_get_order_by_id(text) TO service_role;

COMMIT;
