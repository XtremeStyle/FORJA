#!/bin/sh
set -eu
cd "$(dirname "$0")"
node preview/build.mjs
rm -rf preview/classes
mkdir -p preview/classes
find backend/src/main/java/dev/forja/auth backend/src/main/java/dev/forja/pilot backend/src/main/java/dev/forja/workshop backend/src/main/java/dev/forja/academy backend/src/main/java/dev/forja/career backend/src/main/java/dev/forja/equipment backend/src/main/java/dev/forja/championship backend/src/main/java/dev/forja/story preview/src -name '*.java' > preview/.sources
javac -encoding UTF-8 -d preview/classes @preview/.sources
jar --create --file preview/forja-preview.jar --manifest preview/manifest.mf -C preview/classes .
java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.DomainChecks .
java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.LoadoutChecks .
java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.WorkshopChecks .
java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.AcademyChecks .

java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.CareerChecks .

java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.EquipmentChecks .

java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.ModuleChecks .
java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.IntelligenceChecks .

node tests/intelligence/parity.mjs
java -cp 'preview/classes:preview/lib/hsqldb-local.jar' dev.forja.preview.ChampionshipChecks .
