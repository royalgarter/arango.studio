Deno.serve({ port: 8080 }, async (req) => {
	const url = new URL(req.url);
	const path = url.pathname;

	// CORS preflight
	if (req.method === 'OPTIONS') {
		return new Response(null, {
			status: 204,
			headers: {
				'Access-Control-Allow-Origin': '*',
				'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS',
				'Access-Control-Allow-Headers': '*',
			},
		});
	}

	// Proxy endpoint — forwards to ArangoDB server-to-server (CORS bypass)
	if (path === '/api/proxy') {
		const targetUrl = req.headers.get('x-arango-target-url');
		if (!targetUrl) {
			return new Response('Missing x-arango-target-url', { status: 400 });
		}

		try {
			const headers = new Headers({
				'Authorization': req.headers.get('authorization') || '',
				'Content-Type': req.headers.get('content-type') || 'application/json',
			});

			const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await req.text() : undefined;

			const response = await fetch(targetUrl, { method: req.method, headers, body });

			const resHeaders = new Headers(response.headers);
			['content-encoding', 'transfer-encoding', 'content-length'].forEach((h) => resHeaders.delete(h));

			return new Response(response.body, {
				status: response.status,
				headers: resHeaders,
			});
		} catch (error) {
			return new Response(error.message, { status: 500 });
		}
	}

	// Serve arango.html for all other routes
	const html = await Deno.readTextFile(new URL('./arango.html', import.meta.url));
	return new Response(html, {
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Access-Control-Allow-Origin': '*',
		},
	});
});
