
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const token = process.env.HARDCOVER_API_TOKEN;

  if (!token) {
    return res.status(503).json({
      error: 'Hardcover API token is not configured.'
    });
  }

  async function graphql(query, variables = {}) {

    const response = await fetch(
      'https://api.hardcover.app/v1/graphql',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization:
            'Bearer ' +
            token.trim().replace(/^Bearer\s+/i, '')
        },
        body: JSON.stringify({
          query,
          variables
        }),
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!response.ok) {
      throw new Error(
        `Hardcover API returned ${response.status}`
      );
    }

    const result = await response.json();

    if (result.errors?.length) {
      throw new Error(result.errors[0].message);
    }

    if (!result.data) {
      throw new Error('No data returned.');
    }

    return result.data;
  }

  try {

    // Identify the Hardcover account

    const account = await graphql(`
      query {
        me {
          id
          username
        }
      }
    `);

    const user = account.me?.[0];

    if (!user || user.username !== 'spike49') {
      throw new Error('Incorrect Hardcover account.');
    }

    const shelfNames = {
      1: 'to-read',
      2: 'currently-reading',
      3: 'read'
    };

    const books = [];
    const pageSize = 100;

    // Retrieve public books

    for (let page = 0; page < 20; page++) {

      const data = await graphql(`
        query Library($id: Int!, $offset: Int!) {
          user_books(
            where: {
              user_id: { _eq: $id }
              status_id: { _in: [1, 2, 3] }
              privacy_setting_id: { _eq: 1 }
            }
            order_by: { id: desc }
            limit: 100
            offset: $offset
          ) {
            id
            status_id
            rating
            book {
              title
              slug
              cached_contributors
              image {
                url
              }
            }
          }
        }
      `, {
        id: user.id,
        offset: page * pageSize
      });

      const rows = data.user_books || [];

      for (const row of rows) {

        if (!row.book?.title) continue;

        const contributors = Array.isArray(
          row.book.cached_contributors
        )
          ? row.book.cached_contributors
          : [];

        const author = contributors
          .map(person =>
            person.author?.name || person.name
          )
          .filter(Boolean)
          .join(', ');

        books.push({
          id: row.id,
          title: row.book.title,
          author: author || 'Unknown author',
          cover: row.book.image?.url || '',
          slug: row.book.slug,
          shelf: shelfNames[row.status_id],
          rating: row.rating || 0
        });

      }

      if (rows.length < pageSize) break;
    }

    res.setHeader(
      'Cache-Control',
      'public, max-age=0, s-maxage=300'
    );

    return res.status(200).json({
      books,
      updatedAt: new Date().toISOString()
    });

  } catch (error) {

    console.error(
      'Hardcover integration failed:',
      error.message
    );

    return res.status(502).json({
      error: 'Unable to retrieve Hardcover books.'
    });

  }
}
