// delivagh.app sends people to www.delivagh.app, keeping the page and its query.
export default {
  fetch(request) {
    const url = new URL(request.url)
    return new Response(null, {
      status: 308,
      headers: {
        Location: `https://www.delivagh.app${url.pathname}${url.search}`,
        'Strict-Transport-Security': 'max-age=63072000',
      },
    })
  },
}
