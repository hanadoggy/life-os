-- Migrate any existing references (including soft-deleted rows) from POINT to PAY before deactivating POINT.
UPDATE transactions
SET payment_method_id = (SELECT id FROM payment_methods WHERE name = 'PAY')
WHERE payment_method_id = (SELECT id FROM payment_methods WHERE name = 'POINT')
  AND EXISTS (SELECT 1 FROM payment_methods WHERE name = 'PAY');

UPDATE expense_presets
SET default_payment_method_id = (SELECT id FROM payment_methods WHERE name = 'PAY')
WHERE default_payment_method_id = (SELECT id FROM payment_methods WHERE name = 'POINT')
  AND EXISTS (SELECT 1 FROM payment_methods WHERE name = 'PAY');

UPDATE recurring_rules
SET payment_method_id = (SELECT id FROM payment_methods WHERE name = 'PAY')
WHERE payment_method_id = (SELECT id FROM payment_methods WHERE name = 'POINT')
  AND EXISTS (SELECT 1 FROM payment_methods WHERE name = 'PAY');

UPDATE payment_methods
SET is_active = FALSE
WHERE name = 'POINT';
