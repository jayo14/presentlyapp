import tomllib
from pathlib import Path


def test_pxxl_config():
    config = tomllib.loads((Path(__file__).parents[1] / "pxxl.toml").read_text())
    assert config["build"]["baseDirectory"] == "backend"
    assert "gunicorn presently.wsgi" in config["build"]["startCommand"]

    blueprint = config["blueprint"]
    web = blueprint["services"]["web"]
    worker = blueprint["services"]["worker"]
    assert web["root"] == "backend"
    assert worker["root"] == "backend"
    assert web["name"] == "presentlyapp"
    assert worker["private"] is True
    assert "celery" in worker["start"]
    assert blueprint["databases"]["main"]["engine"] == "postgres"
    assert blueprint["databases"]["cache"]["engine"] == "redis"
    assert "main.DATABASE_URL" in web["env"]["DATABASE_URL"]
    assert "cache.DATABASE_URL" in web["env"]["REDIS_URL"]
    assert "SECRET_KEY" not in blueprint["env"]
