import tomllib
from pathlib import Path


def test_pxxl_config():
    config = tomllib.loads((Path(__file__).parents[1] / "pxxl.toml").read_text())
    assert config["build"]["baseDirectory"] == "backend"
    assert "gunicorn presently.wsgi" in config["build"]["startCommand"]
    assert "celery" in config["services"]["worker"]["startCommand"]
