import { test, expect } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { createLoginUser, ensureUser } from '../../helpers/ensure-user';

const apiUrl = 'https://api.realworld.show/api';

test.describe('Articles API', () => {
  test('user can create, read, update, and delete an article', async ({ playwright }) => {
    const request = await playwright.request.newContext();

    try {
      const token = await ensureUser(request, createLoginUser());
      const auth = { Authorization: `Token ${token}` };

      const title = faker.lorem.sentence( { min: 2, max: 3 } );
      const created = await test.step('user creates an article', async () => {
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

        return (await createResponse.json()).article;
      });

      await test.step('user reads the article', async () => {
        const getResponse = await request.get(`${apiUrl}/articles/${created.slug}`, { headers: auth });
        expect(getResponse.status()).toBe(200);
        const fetched = (await getResponse.json()).article;
        expect(fetched.title).toBe(title);
      });

      const updatedTitle = `${title} updated`;
      const updated = await test.step('user updates the article title', async () => {
        const updateResponse = await request.put(`${apiUrl}/articles/${created.slug}`, {
          headers: auth,
          data: {
            article: { title: updatedTitle },
          },
        });
        expect(updateResponse.status()).toBe(200);
        const updatedArticle = (await updateResponse.json()).article;
        expect(updatedArticle.title).toBe(updatedTitle);
        
        return updatedArticle;
      });

      await test.step('user deletes the article', async () => {
        const deleteResponse = await request.delete(`${apiUrl}/articles/${updated.slug}`, {
          headers: auth,
        });
        expect(deleteResponse.status()).toBe(204);
      });

      await test.step('user no longer gets the article', async () => {
        const missingResponse = await request.get(`${apiUrl}/articles/${updated.slug}`, { headers: auth });
        
        expect(missingResponse.status()).toBe(404);
      });
    } finally {
      await request.dispose();
    }
  });

  test('another user cannot update or delete an article', async ({ playwright }) => {
    const authorRequest = await playwright.request.newContext();
    const otherRequest = await playwright.request.newContext();

    try {
      const authorToken = await test.step('sign in the author', async () => {
        return ensureUser(authorRequest, createLoginUser());
      });
      const authorAuth = { Authorization: `Token ${authorToken}` };
      const otherToken = await test.step('sign in another user', async () => {
        return ensureUser(otherRequest, createLoginUser());
      });
      const otherAuth = { Authorization: `Token ${otherToken}` };

      const title = faker.lorem.sentence( { min: 2, max: 3 } );
      const created = await test.step('author creates an article', async () => {
        const createResponse = await authorRequest.post(`${apiUrl}/articles`, {
          headers: authorAuth,
          data: {
            article: {
              title,
              description: 'Authorization',
              body: 'Created through the API.',
              tagList: ['api'],
            },
          },
        });
        expect(createResponse.status()).toBe(201);
        return (await createResponse.json()).article;
      });

      await test.step('another user cannot update the article', async () => {
        const updateResponse = await otherRequest.put(`${apiUrl}/articles/${created.slug}`, {
          headers: otherAuth,
          data: {
            article: { title: `${title} updated` },
          },
        });
        expect(updateResponse.status()).toBe(404);
      });

      await test.step('another user cannot delete the article', async () => {
        const deleteResponse = await otherRequest.delete(`${apiUrl}/articles/${created.slug}`, {
          headers: otherAuth,
        });
        expect(deleteResponse.status()).toBe(404);
      });

      await test.step('author still gets the original article', async () => {
        const getResponse = await authorRequest.get(`${apiUrl}/articles/${created.slug}`, { headers: authorAuth });
        expect(getResponse.status()).toBe(200);
        const fetched = (await getResponse.json()).article;
        expect(fetched.title).toBe(title);
      });

      await test.step('author deletes the article', async () => {
        await authorRequest.delete(`${apiUrl}/articles/${created.slug}`, { headers: authorAuth });
      });
    } finally {
      await authorRequest.dispose();
      await otherRequest.dispose();
    }
  });
});
