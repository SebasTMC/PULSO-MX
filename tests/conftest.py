"""Las pruebas, incluidos los rechazos intencionales, usan una bitácora temporal."""

import pytest

from pipelines import common


@pytest.fixture(scope="session", autouse=True)
def separate_test_log(tmp_path_factory):
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(common, "DATA", tmp_path_factory.mktemp("test-log"))
        yield
