-- ============================================================================
-- KULM Wholesale Bamboo Procurement Platform — Initial Supabase Schema & RPCs
-- ============================================================================
-- IMPORTANT:
-- - Express is the sole database gateway using the server-side service_role key.
-- - RLS is enabled on every table with ZERO anon/authenticated policies.
-- - Existing text IDs (e.g., 'moso-structural', 'KLM-2601', 'INT-904') are
--   preserved verbatim.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.products (
  id                text PRIMARY KEY,
  sku               text NOT NULL UNIQUE,
  name              text NOT NULL,
  botanical_name    text NOT NULL DEFAULT 'Bambusa spp.',
  category          text NOT NULL,
  origin            text NOT NULL DEFAULT 'Regional Grower Network',
  diameter_range    text NOT NULL DEFAULT '60 – 90 mm',
  wall_thickness    text NOT NULL DEFAULT '8 – 12 mm',
  moisture_content  text NOT NULL DEFAULT '12% Kiln-Dried',
  lengths           text[] NOT NULL DEFAULT ARRAY['3.0m', '6.0m']::text[],
  treatments        text[] NOT NULL DEFAULT ARRAY['Borate Pressure-Treated', 'Kiln-Dried']::text[],
  unit              text NOT NULL DEFAULT 'pole',
  moq               integer NOT NULL CHECK (moq >= 1),
  stock             integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  grade             text NOT NULL DEFAULT 'Commercial Grade-A',
  colorway          text NOT NULL DEFAULT 'golden-honey',
  image             text NOT NULL,
  description       text NOT NULL DEFAULT '',
  tiers             jsonb NOT NULL CHECK (
                      jsonb_typeof(tiers) = 'array'
                      AND jsonb_array_length(tiers) >= 1
                    ),
  active            boolean NOT NULL DEFAULT true,
  sort_order        integer NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id                  text PRIMARY KEY,
  created_at          timestamptz NOT NULL DEFAULT now(),
  status              text NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
                        status IN ('PENDING_APPROVAL', 'APPROVED', 'DISPATCHED', 'DECLINED')
                      ),
  buyer_company_name  text NOT NULL,
  buyer_contact_name  text NOT NULL,
  buyer_type          text NOT NULL DEFAULT 'Commercial Buyer',
  buyer_email         text NOT NULL,
  buyer_phone         text NOT NULL DEFAULT '',
  delivery_address    text NOT NULL,
  requested_date      date NULL,
  buyer_notes         text NOT NULL DEFAULT '',
  subtotal            numeric(12, 2) NOT NULL CHECK (subtotal >= 0),
  logistics_estimate  numeric(12, 2) NOT NULL CHECK (logistics_estimate >= 0),
  total_amount        numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  owner_notes         text NOT NULL DEFAULT '',
  reviewed_at         timestamptz NULL,
  tracking_ref        text NULL
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id    text NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id  text NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  sku         text NOT NULL,
  name        text NOT NULL,
  length      text NOT NULL,
  treatment   text NOT NULL,
  quantity    integer NOT NULL CHECK (quantity > 0),
  unit_price  numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
  line_total  numeric(12, 2) NOT NULL CHECK (line_total >= 0),
  unit        text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.grower_intakes (
  id            text PRIMARY KEY,
  intake_date   date NOT NULL DEFAULT CURRENT_DATE,
  grower_name   text NOT NULL,
  region        text NOT NULL DEFAULT 'Regional Farm',
  product_id    text NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name  text NOT NULL,
  quantity      integer NOT NULL CHECK (quantity > 0),
  cost_per_unit numeric(10, 2) NOT NULL CHECK (cost_per_unit >= 0),
  grade         text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Indexes
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_products_active_category
  ON public.products (active, category);

CREATE INDEX IF NOT EXISTS idx_products_catalog_order
  ON public.products (sort_order ASC NULLS FIRST, created_at DESC, id ASC);

CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc
  ON public.orders (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_status_created_at
  ON public.orders (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_id_lower
  ON public.orders (lower(id));

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON public.order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_product_id
  ON public.order_items (product_id);

CREATE INDEX IF NOT EXISTS idx_grower_intakes_date_desc
  ON public.grower_intakes (intake_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_grower_intakes_product_id
  ON public.grower_intakes (product_id);

-- ----------------------------------------------------------------------------
-- 3. Updated-At Trigger for Products
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_products_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_products_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Dynamic ID Sequences & Safe Sync Function
-- ----------------------------------------------------------------------------
-- Sequences are initialized and resynchronized dynamically from existing
-- 'KLM-<num>' and 'INT-<num>' primary keys rather than hardcoding offsets.

CREATE SEQUENCE IF NOT EXISTS public.order_num_seq AS bigint INCREMENT BY 1 MINVALUE 1;
CREATE SEQUENCE IF NOT EXISTS public.intake_num_seq AS bigint INCREMENT BY 1 MINVALUE 1;

CREATE OR REPLACE FUNCTION public.rpc_sync_id_sequences()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_max_order  bigint;
  v_next_order bigint;
  v_max_intake bigint;
  v_next_intake bigint;
BEGIN
  SELECT COALESCE(
    MAX((regexp_match(id, '^KLM-(\d+)$', 'i'))[1]::bigint),
    2600
  )
  INTO v_max_order
  FROM public.orders
  WHERE id ~* '^KLM-\d+$';

  v_next_order := GREATEST(2600, v_max_order) + 1;
  PERFORM setval('public.order_num_seq', v_next_order, false);

  SELECT COALESCE(
    MAX((regexp_match(id, '^INT-(\d+)$', 'i'))[1]::bigint),
    900
  )
  INTO v_max_intake
  FROM public.grower_intakes
  WHERE id ~* '^INT-\d+$';

  v_next_intake := GREATEST(900, v_max_intake) + 1;
  PERFORM setval('public.intake_num_seq', v_next_intake, false);

  RETURN jsonb_build_object(
    'nextOrderNumber', v_next_order,
    'nextIntakeNumber', v_next_intake
  );
END;
$$;

-- Sync once during migration in case tables already contain rows
SELECT public.rpc_sync_id_sequences();

-- ----------------------------------------------------------------------------
-- 5. Transactional Helper & RPC Functions
-- ----------------------------------------------------------------------------

-- Helper: resolve volume-tier unit price for a product & quantity
CREATE OR REPLACE FUNCTION public.resolve_tier_price(p_tiers jsonb, p_quantity integer)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, public
AS $$
  SELECT COALESCE(
    (
      SELECT (t->>'price')::numeric
      FROM jsonb_array_elements(p_tiers) AS t
      WHERE p_quantity >= (t->>'min')::integer
      ORDER BY (t->>'min')::integer DESC
      LIMIT 1
    ),
    (p_tiers->0->>'price')::numeric,
    0
  );
$$;

-- Helper: format a product row into the Express/React DTO shape
CREATE OR REPLACE FUNCTION public.format_product_dto(p_row public.products)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public
AS $$
  SELECT jsonb_build_object(
    'id', p_row.id,
    'sku', p_row.sku,
    'name', p_row.name,
    'botanicalName', p_row.botanical_name,
    'category', p_row.category,
    'origin', p_row.origin,
    'diameterRange', p_row.diameter_range,
    'wallThickness', p_row.wall_thickness,
    'moistureContent', p_row.moisture_content,
    'lengths', to_jsonb(p_row.lengths),
    'treatments', to_jsonb(p_row.treatments),
    'unit', p_row.unit,
    'moq', p_row.moq,
    'stock', p_row.stock,
    'grade', p_row.grade,
    'colorway', p_row.colorway,
    'image', p_row.image,
    'description', p_row.description,
    'tiers', p_row.tiers,
    'active', p_row.active
  );
$$;

-- Helper: format an order + items into the Express/React DTO shape
CREATE OR REPLACE FUNCTION public.format_order_dto(p_order public.orders)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public
AS $$
  SELECT jsonb_build_object(
    'id', p_order.id,
    'createdAt', to_char(p_order.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'status', p_order.status,
    'buyer', jsonb_build_object(
      'companyName', p_order.buyer_company_name,
      'contactName', p_order.buyer_contact_name,
      'buyerType', p_order.buyer_type,
      'email', p_order.buyer_email,
      'phone', p_order.buyer_phone,
      'deliveryAddress', p_order.delivery_address,
      'requestedDate', COALESCE(to_char(p_order.requested_date, 'YYYY-MM-DD'), ''),
      'notes', p_order.buyer_notes
    ),
    'items', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'productId', oi.product_id,
            'sku', oi.sku,
            'name', oi.name,
            'length', oi.length,
            'treatment', oi.treatment,
            'quantity', oi.quantity,
            'unitPrice', oi.unit_price::float8,
            'lineTotal', oi.line_total::float8,
            'unit', oi.unit
          )
          ORDER BY oi.id ASC
        )
        FROM public.order_items oi
        WHERE oi.order_id = p_order.id
      ),
      '[]'::jsonb
    ),
    'subtotal', p_order.subtotal::float8,
    'logisticsEstimate', p_order.logistics_estimate::float8,
    'totalAmount', p_order.total_amount::float8,
    'ownerNotes', p_order.owner_notes,
    'reviewedAt', CASE
      WHEN p_order.reviewed_at IS NULL THEN NULL
      ELSE to_char(p_order.reviewed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    END,
    'trackingRef', p_order.tracking_ref
  );
$$;

-- ----------------------------------------------------------------------------
-- RPC 1: Atomic Order Creation (server-verified pricing, MOQ & stock bounds)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_create_order(
  p_buyer jsonb,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_company_name      text;
  v_contact_name      text;
  v_email             text;
  v_delivery_address  text;
  v_req_date_raw      text;
  v_requested_date    date;
  v_item              jsonb;
  v_product           public.products%ROWTYPE;
  v_product_id        text;
  v_qty_raw           text;
  v_qty_bigint        bigint;
  v_qty               integer;
  v_unit_price        numeric(10, 2);
  v_line_total        numeric(12, 2);
  v_subtotal          numeric(12, 2) := 0;
  v_logistics         numeric(12, 2);
  v_total             numeric(12, 2);
  v_order_id          text;
  v_order_row         public.orders%ROWTYPE;
  v_requested_by_prod jsonb := '{}'::jsonb;
  v_agg_qty           bigint;
BEGIN
  v_company_name     := trim(COALESCE(p_buyer->>'companyName', ''));
  v_contact_name     := trim(COALESCE(p_buyer->>'contactName', ''));
  v_email            := trim(COALESCE(p_buyer->>'email', ''));
  v_delivery_address := trim(COALESCE(p_buyer->>'deliveryAddress', ''));

  IF v_company_name = '' OR v_contact_name = '' OR v_email = '' OR v_delivery_address = '' THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: Please complete all required buyer and delivery fields.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: Order must contain at least one bamboo lot.';
  END IF;

  v_req_date_raw := NULLIF(trim(COALESCE(p_buyer->>'requestedDate', '')), '');
  IF v_req_date_raw IS NOT NULL THEN
    IF v_req_date_raw !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Requested delivery date must be in YYYY-MM-DD format.';
    END IF;
    BEGIN
      v_requested_date := v_req_date_raw::date;
    EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Invalid requested delivery date.';
    END;
  ELSE
    v_requested_date := NULL;
  END IF;

  -- Lock all referenced products in deterministic id order to prevent deadlocks
  PERFORM 1
  FROM public.products p
  WHERE p.id IN (
    SELECT DISTINCT elem->>'productId'
    FROM jsonb_array_elements(p_items) AS elem
  )
  ORDER BY p.id
  FOR UPDATE;

  -- Validate every line item and aggregate demand per product
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := COALESCE(v_item->>'productId', '');
    SELECT * INTO v_product FROM public.products WHERE id = v_product_id;

    IF NOT FOUND OR v_product.active IS FALSE THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Unknown product %', v_product_id;
    END IF;

    v_qty_raw := trim(COALESCE(v_item->>'quantity', ''));
    IF v_qty_raw = '' OR v_qty_raw !~ '^\d+$' OR length(v_qty_raw) > 10 THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Invalid quantity for %.', v_product.name;
    END IF;

    v_qty_bigint := v_qty_raw::bigint;
    IF v_qty_bigint < 1 OR v_qty_bigint > 2147483647 THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Quantity for % is out of valid range.', v_product.name;
    END IF;

    v_qty := v_qty_bigint::integer;
    IF v_qty < v_product.moq THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: % requires a minimum order of % %s.',
        v_product.name, v_product.moq, v_product.unit;
    END IF;

    v_agg_qty := COALESCE((v_requested_by_prod->>v_product_id)::bigint, 0) + v_qty_bigint;
    IF v_agg_qty > v_product.stock THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: Requested % %s of % exceeds current yard stock (%).',
        v_agg_qty, v_product.unit, v_product.name, v_product.stock;
    END IF;
    v_requested_by_prod := jsonb_set(v_requested_by_prod, ARRAY[v_product_id], to_jsonb(v_agg_qty));

    v_unit_price := round(public.resolve_tier_price(v_product.tiers, v_qty), 2);
    v_line_total := round(v_unit_price * v_qty, 2);
    v_subtotal   := round(v_subtotal + v_line_total, 2);
  END LOOP;

  v_logistics := round(LEAST(850::numeric, GREATEST(95::numeric, v_subtotal * 0.065)), 2);
  v_total     := round(v_subtotal + v_logistics, 2);

  -- Generate a unique KLM-<num> order id safely above existing IDs
  LOOP
    v_order_id := 'KLM-' || nextval('public.order_num_seq');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.orders WHERE id = v_order_id);
  END LOOP;

  INSERT INTO public.orders (
    id,
    created_at,
    status,
    buyer_company_name,
    buyer_contact_name,
    buyer_type,
    buyer_email,
    buyer_phone,
    delivery_address,
    requested_date,
    buyer_notes,
    subtotal,
    logistics_estimate,
    total_amount,
    owner_notes,
    reviewed_at,
    tracking_ref
  )
  VALUES (
    v_order_id,
    now(),
    'PENDING_APPROVAL',
    v_company_name,
    v_contact_name,
    COALESCE(NULLIF(trim(p_buyer->>'buyerType'), ''), 'Commercial Buyer'),
    v_email,
    trim(COALESCE(p_buyer->>'phone', '')),
    v_delivery_address,
    v_requested_date,
    trim(COALESCE(p_buyer->>'notes', '')),
    v_subtotal,
    v_logistics,
    v_total,
    '',
    NULL,
    NULL
  )
  RETURNING * INTO v_order_row;

  -- Insert line items using server-resolved snapshots and prices
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := v_item->>'productId';
    SELECT * INTO v_product FROM public.products WHERE id = v_product_id;
    v_qty := (v_item->>'quantity')::integer;
    v_unit_price := round(public.resolve_tier_price(v_product.tiers, v_qty), 2);
    v_line_total := round(v_unit_price * v_qty, 2);

    INSERT INTO public.order_items (
      order_id,
      product_id,
      sku,
      name,
      length,
      treatment,
      quantity,
      unit_price,
      line_total,
      unit
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_product.sku,
      v_product.name,
      COALESCE(NULLIF(trim(v_item->>'length'), ''), v_product.lengths[1], 'Standard'),
      COALESCE(NULLIF(trim(v_item->>'treatment'), ''), v_product.treatments[1], 'Natural'),
      v_qty,
      v_unit_price,
      v_line_total,
      v_product.unit
    );
  END LOOP;

  RETURN public.format_order_dto(v_order_row);
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 2: Transactional Order Decision (Approve / Decline / Dispatch)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_decide_order(
  p_order_id     text,
  p_status       text,
  p_owner_notes  text DEFAULT NULL,
  p_tracking_ref text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_order       public.orders%ROWTYPE;
  v_prev_status text;
  v_line        RECORD;
  v_product     public.products%ROWTYPE;
  v_new_trk     text;
  v_products_json jsonb;
BEGIN
  IF p_status NOT IN ('APPROVED', 'DECLINED', 'DISPATCHED') THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: Invalid decision status.';
  END IF;

  -- Lock order row first
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Order not found.';
  END IF;

  v_prev_status := v_order.status;

  -- Lock all products referenced by this order in deterministic order
  PERFORM 1
  FROM public.products p
  WHERE p.id IN (
    SELECT DISTINCT oi.product_id
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
  )
  ORDER BY p.id
  FOR UPDATE;

  -- Deduct stock when transitioning into APPROVED from PENDING_APPROVAL or DECLINED
  IF p_status = 'APPROVED' AND v_prev_status NOT IN ('APPROVED', 'DISPATCHED') THEN
    FOR v_line IN
      SELECT oi.product_id, SUM(oi.quantity)::integer AS total_qty
      FROM public.order_items oi
      WHERE oi.order_id = p_order_id
      GROUP BY oi.product_id
      ORDER BY oi.product_id
    LOOP
      SELECT * INTO v_product FROM public.products WHERE id = v_line.product_id;
      IF NOT FOUND OR v_product.stock < v_line.total_qty THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK: Insufficient yard stock for %. Available: %.',
          COALESCE(v_product.name, v_line.product_id),
          COALESCE(v_product.stock, 0);
      END IF;
    END LOOP;

    FOR v_line IN
      SELECT oi.product_id, SUM(oi.quantity)::integer AS total_qty
      FROM public.order_items oi
      WHERE oi.order_id = p_order_id
      GROUP BY oi.product_id
      ORDER BY oi.product_id
    LOOP
      UPDATE public.products
      SET stock = stock - v_line.total_qty
      WHERE id = v_line.product_id;
    END LOOP;
  END IF;

  -- Restore stock if an already-approved or dispatched order is declined
  IF p_status = 'DECLINED' AND v_prev_status IN ('APPROVED', 'DISPATCHED') THEN
    FOR v_line IN
      SELECT oi.product_id, SUM(oi.quantity)::integer AS total_qty
      FROM public.order_items oi
      WHERE oi.order_id = p_order_id
      GROUP BY oi.product_id
      ORDER BY oi.product_id
    LOOP
      UPDATE public.products
      SET stock = stock + v_line.total_qty
      WHERE id = v_line.product_id;
    END LOOP;
  END IF;

  IF p_status = 'APPROVED' AND v_order.tracking_ref IS NULL THEN
    v_new_trk := COALESCE(
      NULLIF(trim(p_tracking_ref), ''),
      'TRK-' || v_order.id || '-' || (100 + floor(random() * 900))::integer::text
    );
  ELSIF p_status = 'DISPATCHED' THEN
    v_new_trk := COALESCE(
      NULLIF(trim(p_tracking_ref), ''),
      v_order.tracking_ref,
      'TRK-' || v_order.id || '-DSP'
    );
  ELSE
    v_new_trk := v_order.tracking_ref;
  END IF;

  UPDATE public.orders
  SET
    status       = p_status,
    owner_notes  = CASE
                     WHEN p_owner_notes IS NOT NULL THEN trim(p_owner_notes)
                     ELSE v_order.owner_notes
                   END,
    reviewed_at  = now(),
    tracking_ref = v_new_trk
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  SELECT COALESCE(
    jsonb_agg(
      public.format_product_dto(p)
      ORDER BY p.sort_order ASC NULLS FIRST, p.created_at DESC, p.id ASC
    ),
    '[]'::jsonb
  )
  INTO v_products_json
  FROM public.products p;

  RETURN jsonb_build_object(
    'order', public.format_order_dto(v_order),
    'products', v_products_json
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 3: Transactional Grower Intake & Yard Stock Increment
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_create_grower_intake(
  p_grower_name   text,
  p_region        text,
  p_product_id    text,
  p_quantity      integer,
  p_cost_per_unit numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_grower    text;
  v_region    text;
  v_product   public.products%ROWTYPE;
  v_cost      numeric(10, 2);
  v_intake_id text;
  v_intake    public.grower_intakes%ROWTYPE;
BEGIN
  v_grower := trim(COALESCE(p_grower_name, ''));
  v_region := COALESCE(NULLIF(trim(COALESCE(p_region, '')), ''), 'Regional Farm');

  IF v_grower = '' OR COALESCE(p_product_id, '') = '' OR p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: Grower name, bamboo species, and valid quantity are required.';
  END IF;

  -- Lock product row while updating stock
  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Selected bamboo species not found.';
  END IF;

  UPDATE public.products
  SET stock = stock + p_quantity
  WHERE id = p_product_id
  RETURNING * INTO v_product;

  IF p_cost_per_unit IS NOT NULL AND p_cost_per_unit > 0 THEN
    v_cost := round(p_cost_per_unit, 2);
  ELSE
    v_cost := round(COALESCE((v_product.tiers->0->>'price')::numeric, 0) * 0.5, 2);
  END IF;

  -- Generate a unique INT-<num> intake id safely above existing IDs
  LOOP
    v_intake_id := 'INT-' || nextval('public.intake_num_seq');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.grower_intakes WHERE id = v_intake_id);
  END LOOP;

  INSERT INTO public.grower_intakes (
    id,
    intake_date,
    grower_name,
    region,
    product_id,
    product_name,
    quantity,
    cost_per_unit,
    grade
  )
  VALUES (
    v_intake_id,
    CURRENT_DATE,
    v_grower,
    v_region,
    v_product.id,
    v_product.name,
    p_quantity,
    v_cost,
    v_product.grade
  )
  RETURNING * INTO v_intake;

  RETURN jsonb_build_object(
    'intake', jsonb_build_object(
      'id', v_intake.id,
      'date', to_char(v_intake.intake_date, 'YYYY-MM-DD'),
      'growerName', v_intake.grower_name,
      'region', v_intake.region,
      'productId', v_intake.product_id,
      'productName', v_intake.product_name,
      'quantity', v_intake.quantity,
      'costPerUnit', v_intake.cost_per_unit::float8,
      'grade', v_intake.grade
    ),
    'product', public.format_product_dto(v_product)
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) & Strict Role Grants
-- ----------------------------------------------------------------------------
-- Express is the sole database gateway via service_role.
-- No policies are created for anon or authenticated roles (deny-all default).

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grower_intakes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.products FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.orders FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.order_items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.grower_intakes FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.products TO service_role;
GRANT ALL ON TABLE public.orders TO service_role;
GRANT ALL ON TABLE public.order_items TO service_role;
GRANT ALL ON TABLE public.grower_intakes TO service_role;

REVOKE ALL ON SEQUENCE public.order_num_seq FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.intake_num_seq FROM PUBLIC, anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.order_num_seq TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.intake_num_seq TO service_role;

REVOKE ALL ON FUNCTION public.set_products_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_sync_id_sequences() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.resolve_tier_price(jsonb, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.format_product_dto(public.products) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.format_order_dto(public.orders) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_create_order(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_decide_order(text, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_create_grower_intake(text, text, text, integer, numeric) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.rpc_sync_id_sequences() TO service_role;
GRANT EXECUTE ON FUNCTION public.resolve_tier_price(jsonb, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.format_product_dto(public.products) TO service_role;
GRANT EXECUTE ON FUNCTION public.format_order_dto(public.orders) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_create_order(jsonb, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_decide_order(text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_create_grower_intake(text, text, text, integer, numeric) TO service_role;

COMMIT;
