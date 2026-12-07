# Pay Now – backend contract (Outstation / Airport / Home destinations)

Frontend sends `POST /api/payments/booking-now` with `planA` + `vehicle_key`
(NO amount). The server must look up the price from its own table.

## Already supported (no backend change)
- Local: planA = `pkg8_80` | `pkg10_100`
- Tour : planA = tour id (`araku_1d`, `vizag_local_tour_package`, ...)
  -> Home "Araku Valley" and "Vizag Local Package" cards use these.

## NEW keys – add to the backend fare table
File `BACKEND_FARE_TABLE.json` (generated from `data/payFares.ts` + `data/destinationPayFares.ts`):
- `airport_oneway`
- `out_round:<route-slug>`  (8 outstation routes)
- `home:lambasingi`, `home:vanjangi`, `home:simhachalam`
- `dest:<destination-slug>`  (Destinations pages: araku-valley, lambasingi, vizag-local, simhachalam-temple, tirupati, annavaram-temple, arasavalli-temple, vanjangi-hills, vizag-airport)
  Only Dzire/Ertiga/Innova/Tempo are payable; "12 Seater" & "Urbania" stay Book Now.

Each key -> `{ sedan, suv, innova_crysta, tempo_traveller }` (rupees).
Response amount must equal the table value; the frontend refuses to open the
gateway if the amount differs from what was shown.
If a key is unknown the server should return 4xx – the site then tells the
customer to use Book Now (nothing is charged).

Keep `data/payFares.ts` and the backend table in sync when prices change.
