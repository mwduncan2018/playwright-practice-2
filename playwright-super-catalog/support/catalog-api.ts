import type { APIRequestContext, APIResponse } from 'our-test-package';

import type { TestProduct } from '../test-data';
import { ApiRequestError } from './errors/api-request.error';

interface NamedRecord {
  id: number;
  name: string;
}

async function checkedResponse(response: APIResponse, action: string): Promise<APIResponse> {
  if (!response.ok()) {
    throw new ApiRequestError(action, response.status(), await response.text());
  }
  return response;
}

async function idOfNamedRecord(request: APIRequestContext, path: string, name: string): Promise<number> {
  const response = await checkedResponse(await request.get(path), `list ${path}`);
  const namedRecords = (await response.json()) as NamedRecord[];
  const namedRecord = namedRecords.find((listedRecord) => listedRecord.name === name);
  if (!namedRecord) {
    throw new ApiRequestError(`find ${name} in ${path}`, response.status(), 'it is not listed');
  }
  return namedRecord.id;
}

async function productBody(request: APIRequestContext, testProduct: TestProduct) {
  return {
    sku: testProduct.sku,
    name: testProduct.name,
    category_id: await idOfNamedRecord(request, '/api/categories', testProduct.category),
    supplier_id: await idOfNamedRecord(request, '/api/suppliers', testProduct.supplier),
    price: Number(testProduct.price),
    stock: Number(testProduct.stock),
    reorder_level: 10,
    status: 'Draft',
  };
}

export async function addCategory(request: APIRequestContext, name: string): Promise<void> {
  await checkedResponse(await request.post('/api/categories', { data: { name } }), `add the category ${name}`);
}

export async function addProduct(request: APIRequestContext, testProduct: TestProduct): Promise<number> {
  const response = await checkedResponse(await request.post('/api/products', { data: await productBody(request, testProduct) }), `add the product ${testProduct.sku}`);
  return ((await response.json()) as NamedRecord).id;
}

export async function changeProduct(request: APIRequestContext, productId: number, testProduct: TestProduct): Promise<void> {
  await checkedResponse(await request.put(`/api/products/${productId}`, { data: await productBody(request, testProduct) }), `change the product ${testProduct.sku}`);
}
