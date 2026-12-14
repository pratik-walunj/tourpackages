#!/usr/bin/env bash
# Prints the HTTP status of the main routes. Usage: bash scripts/smoke.sh [base-url]
B="${1:-http://localhost:3100}"
for u in / /destinations /destinations/kerala /destinations/kerala/munnar /tour-packages "/tour-packages?page=2" /tour-packages/kashmir \
  /tour-packages/north-east /tour-packages/kerala/from-ahmedabad /tour-packages/12-jyotirlinga/from-bengaluru /tour-packages/shirdi \
  /tour-packages/kashmir/5-nights-6-days /tour-packages/kashmir/kashmir-valley-family-holiday /pilgrimage-tours /pilgrimage-tours/12-jyotirlinga \
  /wildlife-tours /wildlife-tours/jim-corbett /honeymoon-packages /family-tour-packages /privacy-policy /about-us /fixed-departures /customized-tours \
  /travel-guides /contact-us "/search?q=munnar" /wishlist /image-credits /api/packages/kashmir-valley-family-holiday/itinerary \
  /sitemap.xml /robots.txt /llms.txt /login /account /admin /nope /destinations/nope /destinations/kerala/nope /tour-packages/kerala/nope; do
  echo "$(curl -s -o /dev/null -w '%{http_code} %{time_total}s' "$B$u") $u"
done
