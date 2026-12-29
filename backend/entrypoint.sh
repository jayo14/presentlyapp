#!/bin/sh

# Exit immediately if a command exits with a non-zero status
set -e

# Generate static files (admin, DRF, Unfold). Idempotent; also fills a mounted static volume.
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Run database migrations
echo "Running database migrations..."
python manage.py migrate --noinput

# Start the application. On Pxxl the Dockerfile CMD wins over the project
# start command, so the worker service selects Celery via SERVICE_ROLE.
if [ "$SERVICE_ROLE" = "worker" ]; then
    echo "Starting celery worker..."
    exec celery -A presently worker --loglevel=info
fi

echo "Starting application..."
exec "$@"
