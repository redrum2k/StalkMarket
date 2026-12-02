import math
import pytest
from fastapi.testclient import TestClient
from main.Code import server

client = TestClient(server.api)


def seed(name):
    response = client.post('/demo_seed', params={'season_id': name})
    assert response.status_code == 200
    return name


def test_app_and_api_share_origin_without_exposing_sources():
    for path in ['/', '/app.js', '/styles.css', '/utilities.css', '/health', '/macro', '/public/vendor/chart.umd.js']:
        assert client.get(path).status_code == 200, path
    for path in ['/server.py', '/model.pt', '/missing.js']:
        assert client.get(path).status_code == 404


def test_seasons_are_isolated_and_advance_once():
    a, b = seed('test-a'), seed('test-b')
    before_a = client.get(f'/season/{a}/prices').json()['prices']
    before_b = client.get(f'/season/{b}/prices').json()['prices']
    response = client.post(f'/season/{a}/advance', json={'steps': 1, 'seed': 7})
    assert response.status_code == 200
    rows = response.json()['prices']
    assert len(rows) == 4
    assert {row['ts'] for row in rows} == {max(row['ts'] for row in before_a) + 1}
    assert all(math.isfinite(row['price']) and row['price'] > 0 for row in rows)
    assert client.get(f'/season/{b}/prices').json()['prices'] == before_b


def test_forecast_cannot_see_future_steps():
    season = seed('test-forecast')
    body = {'season_id': season, 'horizon': 4, 'asof_step': 51}
    before = client.post('/forecast', json=body).json()
    client.post(f'/season/{season}/advance', json={'steps': 5, 'seed': 8})
    assert client.post('/forecast', json=body).json() == before
    for forecast in before['forecasts'].values():
        assert len(forecast['mean']) == 4
        assert all(math.isfinite(v) for v in forecast['mean'])


@pytest.mark.parametrize('weights,cash', [({'wheat': 0.0}, 1.0), ({'wheat': -0.5}, 1.5), ({'wheat': 0.5}, 0.5)])
def test_monte_carlo_preserves_cash_and_signed_exposures(monkeypatch, weights, cash):
    monkeypatch.setattr(server, 'step_price', lambda P, **kwargs: P)
    response = client.post('/montecarlo', json={
        'prices_now': {'wheat': 100}, 'weights': weights, 'cash_weight': cash,
        'crop_params': [{'crop_id': 'wheat', 'mu': 0, 'sigma': 0}], 'N': 10, 'horizon_steps': 1,
    })
    assert response.status_code == 200
    assert response.json()['percentiles']['p5,p25,p50,p75,p95'] == [1.0] * 5


def test_monte_carlo_rejects_invalid_inputs():
    body = {'prices_now': {}, 'weights': {'wheat': 1}, 'crop_params': [{'crop_id': 'wheat', 'mu': 0, 'sigma': 0}], 'N': 10}
    assert client.post('/montecarlo', json=body).status_code == 422
    body['prices_now'] = {'wheat': 100}
    body['N'] = 0
    assert client.post('/montecarlo', json=body).status_code == 422


def test_report_serializes_when_no_downside_observations():
    season = seed('test-report')
    for row in server.DB.prices[season]:
        row['price'] = 100 * (1.01 ** row['ts'])
    response = client.post('/report', json={'season_id': season, 'asof_step': 3})
    assert response.status_code == 200
    metrics = response.json()['metrics']
    assert metrics['sortino'] is None
    assert all(value is None or math.isfinite(value) for value in metrics.values())


def test_educational_concentration_changes_the_next_step():
    a, b = seed('test-education-off'), seed('test-education-on')
    # Remove random events so this checks only the concentration adjustment.
    server.DB.event_engines[a] = server.EventEngine([])
    server.DB.event_engines[b] = server.EventEngine([])
    # Both paths start at the same prices.
    server.DB.prices[b] = [dict(row) for row in server.DB.prices[a]]
    off = client.post(f'/season/{a}/advance', json={'steps': 1, 'seed': 11, 'diversification_hhi': 0}).json()['prices']
    on = client.post(f'/season/{b}/advance', json={'steps': 1, 'seed': 11, 'diversification_hhi': 1}).json()['prices']
    assert [row['price'] for row in off] != [row['price'] for row in on]
