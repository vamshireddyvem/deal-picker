CREATE TABLE IF NOT EXISTS listings (
  id                    text PRIMARY KEY,
  address               text NOT NULL,
  city                  text NOT NULL,
  state                 text NOT NULL,
  zip                   text NOT NULL,
  property_type         text NOT NULL,
  beds                  integer,
  baths                 double precision,
  sqft                  integer,
  year_built            integer,
  lot_sqft              integer,
  list_price            double precision,
  arv_estimate          double precision,
  repair_estimate       double precision,
  rent_estimate_monthly double precision,
  days_listed           integer,
  status                text NOT NULL,
  source                text
);

-- A visitor is an anonymous browser. There is no login.
CREATE TABLE IF NOT EXISTS picks (
  visitor_id uuid NOT NULL,
  listing_id text NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  note       text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visitor_id, listing_id)
);

CREATE TABLE IF NOT EXISTS assumptions (
  visitor_id uuid PRIMARY KEY,
  settings   jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
