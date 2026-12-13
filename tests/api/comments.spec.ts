import { test, expect } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { createLoginUser, ensureUser } from '../../helpers/ensure-user';

const apiUrl = 'https://api.realworld.show/api';

test.describe('API - Comments', () => {
  test('anonymous visitor cannot comment', async ({ playwright }) => {
    const authorRequest = await playwright.request.newContext();
    const visitorRequest = await playwright.request.newContext();

    try {
      const authorToken = await test.step('sign in the author', async () => {
        return ensureUser(authorRequest, createLoginUser());
      });
      const authorAuth = { Authorization: `Token ${authorToken}` };

      const created = await test.step('author creates an article', async () => {
        const title = faker.lorem.sentence( { min: 2, max: 3 } );
        const createResponse = await authorRequest.post(`${apiUrl}/articles`, {
          headers: authorAuth,
          data: {
            article: {
              title,
              description: 'Comments',
              body: 'Created through the API.',
              tagList: ['api'],
            },
          },
        });
        expect(createResponse.status()).toBe(201);
        return (await createResponse.json()).article;
      });

      const comment = 'Posted without a token.';
      await test.step('anonymous visitor tries to post a comment on the created article', async () => {
        const commentResponse = await visitorRequest.post(`${apiUrl}/articles/${created.slug}/comments`, {
          data: {
            comment: { body: comment },
          },
        });
        expect(commentResponse.status()).toBe(401);
      });

      await test.step('the comment is not stored', async () => {
        const listResponse = await authorRequest.get(`${apiUrl}/articles/${created.slug}/comments`, {
          headers: authorAuth,
        });
        expect(listResponse.status()).toBe(200);
        const comments: { body: string }[] = (await listResponse.json()).comments; // store as an array of objects with a body property
        expect(comments.map((entry) => entry.body)).not.toContain(comment); // checks if the comment is not in the array of comments
      });

      await test.step('author deletes the article', async () => {
        await authorRequest.delete(`${apiUrl}/articles/${created.slug}`, { headers: authorAuth });
      });
    } finally {
      await authorRequest.dispose();
      await visitorRequest.dispose();
    }
  });
});
