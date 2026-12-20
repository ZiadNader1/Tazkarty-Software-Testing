# FR09 • agreed test-team examples before implementation
Optional subtotal_cents on POST /api/promocodes/apply for otherwise eligible offers. Preserve the legacy response when omitted. Quote only, no charge.
1. Given 10000 cents and 20% off, when quoted, then total_cents is 8000.
2. Given 101 cents and 50% off, when quoted, then total_cents is 51 (round net half up).
3. Given negative cents, when quoted, then reject with 400. The helper also rejects invalid percentages.
