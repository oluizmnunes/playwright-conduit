import { test, expect } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { createLoginUser, ensureUser } from '../../helpers/ensure-user';

const apiUrl = 'https://api.realworld.show/api';

test.describe('Articles API', () => {
  test('article lifecycle', async ({ request }) => {
    const user = createLoginUser();
    const token = await ensureUser(request, user);
    const auth = { Authorization: `Token ${token}` };

    const title = `${faker.lorem.words(3)} ${faker.string.alphanumeric(6)}`;
    const createResponse = await request.post(`${apiUrl}/articles`, {
      headers: auth,
      data: {
        article: {
          title,
          description: 'Lifecycle',
          body: 'Created through the API.',
          tagList: ['api'],
        },
      },
    });
    expect(createResponse.status()).toBe(201);

    const slug = (await createResponse.json()).article.slug;

    const getResponse = await request.get(`${apiUrl}/articles/${slug}`, { headers: auth });

    expect(getResponse.status()).toBe(200);
    expect((await getResponse.json()).article.title).toBe(title);

    const updatedTitle = `${title} updated`;
    const updateResponse = await request.put(`${apiUrl}/articles/${slug}`, {
      headers: auth,
      data: {
        article: { title: updatedTitle },
      },
    });
    expect(updateResponse.ok()).toBeTruthy();

    const updated = (await updateResponse.json()).article;

    expect(updated.title).toBe(updatedTitle);

    const deleteResponse = await request.delete(`${apiUrl}/articles/${updated.slug}`, {
      headers: auth,
    });
    expect(deleteResponse.status()).toBe(204);

    const missingResponse = await request.get(`${apiUrl}/articles/${updated.slug}`, { headers: auth });
    
    expect(missingResponse.status()).toBe(404);
  });
});
