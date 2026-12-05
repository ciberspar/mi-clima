import importlib.util
import subprocess
from pathlib import Path

import pytest


BUILD_SCRIPT = Path(__file__).resolve().parents[1] / "packaging" / "build.py"
SPEC = importlib.util.spec_from_file_location("clima_g_packaging_build", BUILD_SCRIPT)
BUILD = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(BUILD)


def test_create_disk_image_retries_resource_busy(monkeypatch, capsys):
    command = ["hdiutil", "create"]
    results = iter(
        [
            subprocess.CompletedProcess(
                command,
                1,
                stderr="hdiutil: create failed - Resource busy\n",
            ),
            subprocess.CompletedProcess(command, 0, stdout="created\n"),
        ]
    )
    run_calls = []
    sleep_calls = []

    def fake_run(*args, **kwargs):
        run_calls.append((args, kwargs))
        return next(results)

    monkeypatch.setattr(BUILD.subprocess, "run", fake_run)
    monkeypatch.setattr(BUILD.time, "sleep", sleep_calls.append)

    BUILD.create_disk_image(command)

    assert len(run_calls) == 2
    assert sleep_calls == [1]
    captured = capsys.readouterr()
    assert "reintentando" in captured.err
    assert captured.out == "created\n"


def test_create_disk_image_does_not_retry_other_errors(monkeypatch):
    command = ["hdiutil", "create"]
    run_calls = []

    def fake_run(*args, **kwargs):
        run_calls.append((args, kwargs))
        return subprocess.CompletedProcess(
            command,
            1,
            stderr="hdiutil: invalid argument\n",
        )

    monkeypatch.setattr(BUILD.subprocess, "run", fake_run)

    with pytest.raises(subprocess.CalledProcessError) as error:
        BUILD.create_disk_image(command)

    assert len(run_calls) == 1
    assert error.value.stderr == "hdiutil: invalid argument\n"
