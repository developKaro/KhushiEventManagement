-- Require a recorded positive client receipt before new event vendor payments.
CREATE OR REPLACE FUNCTION private.require_client_payment_for_vendor_expense()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE linked_event_id uuid;
BEGIN
  -- Other expenses (including general company vendor expenses) are unaffected.
  IF NEW.event_vendor_id IS NULL
     AND lower(btrim(coalesce(NEW.category, ''))) <> 'vendor payment'
     AND NOT (NEW.event_id IS NOT NULL AND lower(btrim(coalesce(NEW.category, ''))) = 'vendor')
  THEN RETURN NEW; END IF;

  -- Allow non-financial edits to existing historical expense rows.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.event_id IS NOT DISTINCT FROM OLD.event_id
       AND NEW.event_vendor_id IS NOT DISTINCT FROM OLD.event_vendor_id
       AND NEW.category IS NOT DISTINCT FROM OLD.category
       AND NEW.amount IS NOT DISTINCT FROM OLD.amount
    THEN RETURN NEW; END IF;
  END IF;

  IF NEW.event_vendor_id IS NOT NULL THEN
    SELECT ev.event_id INTO linked_event_id
    FROM public.event_vendors ev WHERE ev.id = NEW.event_vendor_id;
    IF linked_event_id IS NULL OR NEW.event_id IS DISTINCT FROM linked_event_id THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Vendor assignment must belong to the selected event.';
    END IF;
  END IF;

  IF NEW.event_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.payments p
    WHERE p.event_id = NEW.event_id AND p.amount > 0
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Record the first client payment for this event before recording a vendor payment.';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER require_client_payment_for_vendor_expense
BEFORE INSERT OR UPDATE OF event_id, event_vendor_id, category, amount ON public.expenses
FOR EACH ROW EXECUTE FUNCTION private.require_client_payment_for_vendor_expense();
