#!/bin/sh

# Exit immediately if a command exits with a non-zero status
set -e

# Generate static files (admin, DRF, Unfold). Idempotent; also fills a mounted static volume.
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Run database migrations
echo "Running database migrations..."
python manage.py migrate --noinput

# Start the application
echo "Starting application..."
exec "$@"
