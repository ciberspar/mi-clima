from clima_g.services.location import Location
from clima_g.ui import main_window


def test_location_worker_emits_reverse_geocoded_location(monkeypatch):
    class Manager:
        errors = []

        def locate(self, timeout):
            return Location(
                latitude=-31.4135,
                longitude=-64.181,
                name="GPS",
                source="geoclue",
            )

    class Environment:
        def __init__(self, timeout):
            assert timeout == 8

        def reverse_geocode(self, latitude, longitude):
            assert latitude == -31.4135
            assert longitude == -64.181
            return "Córdoba, Argentina"

    monkeypatch.setattr(main_window, "EnvironmentService", Environment)

    worker = main_window.LocationWorker(Manager(), request_id=4)
    locations = []
    worker.location_ready.connect(
        lambda request_id, location:
        locations.append((request_id, location))
    )

    worker.run()

    assert locations[0][0] == 4
    assert locations[0][1]["name"] == "Córdoba, Argentina"
    assert locations[0][1]["source"] == "geoclue"
