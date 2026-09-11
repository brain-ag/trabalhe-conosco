#!/usr/bin/env node
/**
 * Story 4.1 — minimal fullstack API smoke (no browser E2E).
 *
 * Usage:
 *   node tests/smoke/fullstack-smoke.mjs
 *   SMOKE_SKIP_CLEANUP=1 node tests/smoke/fullstack-smoke.mjs
 *   SMOKE_BASE_URL=http://localhost:3000/api/v1 node tests/smoke/fullstack-smoke.mjs
 */

const BASE_URL = (process.env.SMOKE_BASE_URL ?? 'http://localhost:3000/api/v1').replace(
  /\/$/,
  ''
);
const SKIP_CLEANUP = process.env.SMOKE_SKIP_CLEANUP === '1';
const PRODUCER_NAME = 'SMOKE 4.1 Disposable Producer';
const FARM_NAME = 'SMOKE 4.1 Disposable Farm';
const HARVEST_LABEL = 'SMOKE Safra 4.1';
const CROP_NAME = 'Soja';

/** Deterministic synthetic documents already used in repo tests (valid CPF/CNPJ). */
const SMOKE_DOCUMENTS = ['390.533.447-05', '11144477735', '11.222.333/0001-81'];

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) {
    fail(message);
  }
}

function requestIdFor(step) {
  return `smoke-41-${step}`;
}

async function api(method, path, { body, step } = {}) {
  const headers = {
    Accept: 'application/json',
    'x-request-id': requestIdFor(step ?? method.toLowerCase())
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const text = await response.text();
  let json = null;
  if (text.length > 0) {
    try {
      json = JSON.parse(text);
    } catch {
      fail(`${method} ${path}: non-JSON body (status ${response.status})`);
    }
  }

  return {
    status: response.status,
    headers: response.headers,
    json,
    requestId: response.headers.get('x-request-id')
  };
}

async function listAllProducers() {
  const items = [];
  let page = 1;
  for (;;) {
    const res = await api('GET', `/producers?page=${page}&pageSize=50`, {
      step: `list-producers-${page}`
    });
    assert(res.status === 200, `list producers expected 200, got ${res.status}`);
    const pageItems = res.json?.items ?? [];
    items.push(...pageItems);
    const totalPages = res.json?.meta?.totalPages ?? 1;
    if (page >= totalPages || pageItems.length === 0) {
      break;
    }
    page += 1;
  }
  return items;
}

function normalizeDigits(document) {
  return String(document).replace(/\D/g, '');
}

async function deleteProducer(producerId, step) {
  const res = await api('DELETE', `/producers/${producerId}`, { step });
  assert(
    res.status === 204,
    `DELETE producer ${producerId} expected 204, got ${res.status}`
  );
}

/** Remove leftover SMOKE producers from prior runs (safe, name-scoped). */
async function cleanupPriorSmokeProducers() {
  const items = await listAllProducers();
  const leftovers = items.filter((item) => item.name === PRODUCER_NAME);
  for (const item of leftovers) {
    console.log(`cleanup prior SMOKE producer id=${item.id}`);
    await deleteProducer(item.id, `cleanup-prior-${item.id.slice(0, 8)}`);
  }
}

/**
 * Create producer with first free known synthetic document.
 * First successful POST must be 201 (happy path).
 */
async function createSmokeProducer() {
  for (const document of SMOKE_DOCUMENTS) {
    const digits = normalizeDigits(document);
    const existing = (await listAllProducers()).find(
      (item) => item.document === digits
    );
    if (existing) {
      if (existing.name === PRODUCER_NAME) {
        console.log(
          `document busy by prior SMOKE producer; deleting id=${existing.id}`
        );
        await deleteProducer(existing.id, `cleanup-doc-${digits.slice(0, 6)}`);
      } else {
        console.log(
          `document ${digits.slice(0, 3)}*** in use by non-SMOKE producer; trying next`
        );
        continue;
      }
    }

    const res = await api('POST', '/producers', {
      step: 'create-producer',
      body: { document, name: PRODUCER_NAME }
    });

    if (res.status === 201) {
      console.log(
        `producer created id=${res.json.id} requestId=${res.requestId} document=${digits.slice(0, 3)}***`
      );
      return { producer: res.json, document, createResponse: res };
    }

    if (res.status === 409) {
      console.log(`create collided (409) for ${digits.slice(0, 3)}***; trying next document`);
      continue;
    }

    fail(
      `create producer expected 201, got ${res.status}: ${JSON.stringify(res.json)}`
    );
  }

  fail('no free synthetic document available for smoke producer create');
}

async function main() {
  console.log(`Smoke base URL: ${BASE_URL}`);
  console.log(`SKIP_CLEANUP=${SKIP_CLEANUP ? '1' : '0'}`);

  const health = await api('GET', '/health', { step: 'health' });
  assert(health.status === 200, `health expected 200, got ${health.status}`);
  console.log(`health OK requestId=${health.requestId}`);

  await cleanupPriorSmokeProducers();

  const { producer, createResponse } = await createSmokeProducer();
  assert(createResponse.status === 201, 'happy-path create must be 201');

  const farmRes = await api('POST', `/producers/${producer.id}/farms`, {
    step: 'create-farm',
    body: {
      name: FARM_NAME,
      city: 'Ribeirão Preto',
      state: 'SP',
      totalArea: '100.50',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    }
  });
  assert(farmRes.status === 201, `create farm expected 201, got ${farmRes.status}`);
  const farm = farmRes.json;
  console.log(`farm created id=${farm.id} requestId=${farmRes.requestId}`);

  const harvestRes = await api('POST', `/farms/${farm.id}/harvests`, {
    step: 'create-harvest',
    body: { label: HARVEST_LABEL }
  });
  assert(
    harvestRes.status === 201,
    `create harvest expected 201, got ${harvestRes.status}`
  );
  const harvest = harvestRes.json;
  console.log(`harvest created id=${harvest.id} requestId=${harvestRes.requestId}`);

  const cropRes = await api('POST', `/harvests/${harvest.id}/crops`, {
    step: 'associate-crop',
    body: { name: CROP_NAME }
  });
  assert(
    cropRes.status === 201 || cropRes.status === 200,
    `associate crop expected 2xx, got ${cropRes.status}`
  );
  console.log(`crop associated requestId=${cropRes.requestId}`);

  const dashboard = await api('GET', '/dashboard', { step: 'dashboard' });
  assert(dashboard.status === 200, `dashboard expected 200, got ${dashboard.status}`);
  assert(
    typeof dashboard.json?.totals?.farms === 'number' && dashboard.json.totals.farms >= 1,
    'dashboard totals.farms must be >= 1'
  );
  assert(
    typeof dashboard.json?.totals?.hectares === 'string',
    'dashboard totals.hectares must be a string'
  );
  console.log(
    `dashboard OK farms=${dashboard.json.totals.farms} hectares=${dashboard.json.totals.hectares} requestId=${dashboard.requestId}`
  );

  const conflictRes = await api('POST', '/producers', {
    step: 'duplicate-producer',
    body: { document: producer.document, name: `${PRODUCER_NAME} Dup` }
  });
  assert(
    conflictRes.status === 409,
    `duplicate producer expected 409, got ${conflictRes.status}: ${JSON.stringify(conflictRes.json)}`
  );
  assert(
    conflictRes.json?.error?.code === 'DOCUMENT_ALREADY_EXISTS',
    `expected DOCUMENT_ALREADY_EXISTS, got ${conflictRes.json?.error?.code}`
  );
  assert(
    typeof conflictRes.json?.error?.requestId === 'string' &&
      conflictRes.json.error.requestId.length > 0,
    '409 body must include error.requestId'
  );
  console.log(
    `409 OK code=${conflictRes.json.error.code} requestId=${conflictRes.requestId}`
  );

  // Evidence lines for Completion Notes (no full document digits).
  console.log('--- requestId evidence ---');
  console.log(
    JSON.stringify({
      message: 'request.completed',
      requestId: createResponse.requestId,
      method: 'POST',
      route: '/api/v1/producers',
      statusCode: 201
    })
  );
  console.log(
    JSON.stringify({
      message: 'request.completed',
      requestId: conflictRes.requestId,
      method: 'POST',
      route: '/api/v1/producers',
      statusCode: 409,
      errorCode: 'DOCUMENT_ALREADY_EXISTS'
    })
  );
  console.log('--- end evidence ---');

  if (SKIP_CLEANUP) {
    console.log(`SMOKE_SKIP_CLEANUP=1 — leaving producer id=${producer.id} for manual FE`);
    console.log('PASS (cleanup deferred)');
    return;
  }

  await deleteProducer(producer.id, 'cleanup-final');
  const gone = await api('GET', `/producers/${producer.id}`, { step: 'verify-deleted' });
  assert(gone.status === 404, `producer after delete expected 404, got ${gone.status}`);
  console.log('cleanup OK (producer subtree removed)');
  console.log('PASS');
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exitCode = 1;
});
