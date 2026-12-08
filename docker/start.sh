#!/bin/sh
# Dijalankan setiap container preview menyala. Database SQLite dibuat baru dan diisi data demo,
# karena disk layanan gratis Render tidak permanen.
set -e

# Render membuat APP_KEY acak tanpa format Laravel; turunkan menjadi kunci 32 bita yang sah.
case "$APP_KEY" in
    base64:*) ;;
    *) APP_KEY="base64:$(php -r 'echo base64_encode(hash("sha256", getenv("APP_KEY") ?: random_bytes(32), true));')" ;;
esac
export APP_KEY
export APP_URL="${APP_URL:-$RENDER_EXTERNAL_URL}"

# Jangan pernah memakai sandi demo bawaan di internet. Bila DEMO_ACCOUNT_PASSWORD belum diisi
# di tab Environment, buat sandi acak (berubah tiap layanan menyala) dan tulis ke log.
if [ -z "$DEMO_ACCOUNT_PASSWORD" ]; then
    DEMO_ACCOUNT_PASSWORD="$(php -r 'echo bin2hex(random_bytes(8));')"
    export DEMO_ACCOUNT_PASSWORD
    echo "DEMO_ACCOUNT_PASSWORD belum diisi. Sandi akun demo untuk sesi ini: $DEMO_ACCOUNT_PASSWORD"
fi

mkdir -p storage/app/public storage/framework/cache storage/framework/sessions storage/framework/views storage/logs
touch database/database.sqlite

php artisan migrate --force --seed --no-interaction
php artisan storage:link --no-interaction || true
php artisan optimize --no-interaction

exec php artisan serve --host=0.0.0.0 --port="${PORT:-10000}" --no-reload
