/**
 * AI agent discovery endpoints.
 *
 * - GET /.well-known/ai-plugin.json  — plugin-style manifest for agent frameworks
 * - GET /api/agent-info              — the same manifest under the API namespace
 * - GET /openapi.json                — OpenAPI 3.0 description of the public API
 *
 * All three are public, read-only and CORS-enabled (see server.js) so external
 * agents can discover and call RE:SOURCE without any setup.
 */

const APP_NAME = 'RE:SOURCE';
const APP_DESCRIPTION = 'AI-powered resource reuse & community sharing platform for Herat, Afghanistan.';
const MODEL_DESCRIPTION = `${APP_NAME} is an ${APP_DESCRIPTION.replace(/\.$/, '')}. It helps individuals, businesses and organisations give usable items a second life: browse community-shared items, share a new item with neighbours, browse available reuse listings, and generate practical second-life ideas for an item description.`;

function originFromReq(req) {
  const headers = (req && req.headers) || {};
  const host = String(headers['x-forwarded-host'] || headers.host || '').split(',')[0].trim();
  if (!host) return '';
  const forwarded = String(headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::|$)/i.test(host);
  const proto = forwarded || (local ? 'http' : 'https');
  return `${proto}://${host}`;
}

function absolute(origin, pathname) {
  return origin ? `${origin}${pathname}` : pathname;
}

export function buildAgentManifest(origin = '') {
  return {
    schema_version: 'v1',
    name_for_human: APP_NAME,
    name_for_model: 'resource_reuse_platform',
    description: APP_DESCRIPTION,
    description_for_human: APP_DESCRIPTION,
    description_for_model: MODEL_DESCRIPTION,
    auth: { type: 'none' },
    api: {
      type: 'openapi',
      url: absolute(origin, '/openapi.json'),
      is_user_authenticated: false,
    },
    capabilities: [
      {
        name: 'browse_community_resources',
        method: 'GET',
        path: '/api/resources',
        description: 'Browse items shared with the community. Filter with ?category=... and/or ?location=....',
      },
      {
        name: 'share_community_resource',
        method: 'POST',
        path: '/api/resources',
        description: 'Share a new item with neighbours by sending its title, category, condition, location, description and contact.',
      },
      {
        name: 'browse_reuse_listings',
        method: 'GET',
        path: '/api/listings',
        description: 'Browse available reuse listings for donation, exchange, sale, repair or recycling.',
      },
      {
        name: 'generate_second_life_ideas',
        method: 'POST',
        path: '/api/ai/second-life',
        description: 'Get practical second-life ideas for an item described in words.',
      },
    ],
    endpoints: {
      openapi: absolute(origin, '/openapi.json'),
      agent_info: absolute(origin, '/api/agent-info'),
      resources: absolute(origin, '/api/resources'),
      listings: absolute(origin, '/api/listings'),
      second_life: absolute(origin, '/api/ai/second-life'),
      categories: absolute(origin, '/api/categories'),
      health: absolute(origin, '/api/health'),
    },
  };
}

const ERROR_RESPONSE = {
  description: 'Request could not be completed.',
  content: {
    'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
  },
};

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'RE:SOURCE API',
    version: '1.0.0',
    description: `${APP_NAME} — ${APP_DESCRIPTION} Public endpoints for browsing and sharing community resources, browsing reuse listings, and generating second-life ideas.`,
  },
  servers: [{ url: '/', description: 'Current RE:SOURCE host' }],
  tags: [
    { name: 'Community Resources', description: 'Share and browse free items with neighbours.' },
    { name: 'Listings', description: 'Browse available reuse listings.' },
    { name: 'AI', description: 'AI-assisted reuse suggestions.' },
    { name: 'Discovery', description: 'Agent discovery and service metadata.' },
  ],
  paths: {
    '/api/resources': {
      get: {
        tags: ['Community Resources'],
        operationId: 'listCommunityResources',
        summary: 'Browse shared community items',
        description: 'Returns community-shared items, newest first. Optional category, location and q filters are case-insensitive partial matches.',
        parameters: [
          {
            name: 'category',
            in: 'query',
            required: false,
            description: 'Filter by item category, for example "Books & paper" or "Electronics".',
            schema: { type: 'string' },
            example: 'Books & paper',
          },
          {
            name: 'location',
            in: 'query',
            required: false,
            description: 'Filter by collection location, for example "Herat" or "District 4".',
            schema: { type: 'string' },
            example: 'Herat',
          },
          {
            name: 'q',
            in: 'query',
            required: false,
            description: 'Optional keyword search across item title and description.',
            schema: { type: 'string' },
            example: 'desk lamp',
          },
        ],
        responses: {
          '200': {
            description: 'A list of shared community items matching the filters.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/CommunityResourcesResponse' } },
            },
          },
          '503': ERROR_RESPONSE,
        },
      },
      post: {
        tags: ['Community Resources'],
        operationId: 'createCommunityResource',
        summary: 'Share a new item with neighbours',
        description: 'Validates and saves a free item on the Community Resources board. No authentication is required.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CommunityResourceInput' } },
          },
        },
        responses: {
          '200': {
            description: 'The item was saved and is returned immediately.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/CommunityResourceCreatedResponse' } },
            },
          },
          '400': ERROR_RESPONSE,
          '503': ERROR_RESPONSE,
        },
      },
    },
    '/api/listings': {
      get: {
        tags: ['Listings'],
        operationId: 'listReuseListings',
        summary: 'Browse available reuse listings',
        description: 'Returns active reuse listings with optional search, category, type, condition, location and pagination filters.',
        parameters: [
          { name: 'q', in: 'query', required: false, description: 'Search title, description and AI label.', schema: { type: 'string' } },
          { name: 'category', in: 'query', required: false, description: 'Filter by category slug such as furniture, textiles or electronics.', schema: { type: 'string' } },
          { name: 'type', in: 'query', required: false, description: 'Filter by reuse type.', schema: { type: 'string', enum: ['donation', 'exchange', 'sale', 'repair', 'recycle'] } },
          { name: 'condition', in: 'query', required: false, description: 'Filter by item condition.', schema: { type: 'string', enum: ['new', 'good', 'fair', 'poor'] } },
          { name: 'city', in: 'query', required: false, description: 'Filter by city.', schema: { type: 'string', example: 'Herat' } },
          { name: 'district', in: 'query', required: false, description: 'Filter by district.', schema: { type: 'string' } },
          { name: 'sort', in: 'query', required: false, description: 'Result ordering.', schema: { type: 'string', enum: ['recent', 'popular', 'price_low', 'price_high'], default: 'recent' } },
          { name: 'limit', in: 'query', required: false, description: 'Maximum number of listings to return (1–60).', schema: { type: 'integer', minimum: 1, maximum: 60, default: 24 } },
          { name: 'offset', in: 'query', required: false, description: 'Number of listings to skip.', schema: { type: 'integer', minimum: 0, default: 0 } },
        ],
        responses: {
          '200': {
            description: 'A page of reuse listings.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ListingsResponse' } },
            },
          },
          '401': ERROR_RESPONSE,
        },
      },
    },
    '/api/ai/second-life': {
      post: {
        tags: ['AI'],
        operationId: 'generateSecondLifeIdeas',
        summary: 'Get second-life ideas for an item description',
        description: 'Uses the local reuse engine to suggest practical ways to repair, repurpose or pass on an item. No API key or authentication is required.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/SecondLifeRequest' } },
          },
        },
        responses: {
          '200': {
            description: 'Second-life ideas and practical next steps for the described item.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/SecondLifeResponse' } },
            },
          },
          '400': ERROR_RESPONSE,
        },
      },
    },
    '/api/agent-info': {
      get: {
        tags: ['Discovery'],
        operationId: 'getAgentInfo',
        summary: 'Get the AI agent manifest',
        description: 'Returns the same manifest as /.well-known/ai-plugin.json.',
        responses: {
          '200': {
            description: 'AI agent manifest describing RE:SOURCE and its endpoints.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AgentManifest' } },
            },
          },
        },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Listings'],
        operationId: 'listCategories',
        summary: 'List reuse categories',
        responses: {
          '200': {
            description: 'Available listing categories.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['items'],
                  properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Category' } } },
                },
              },
            },
          },
        },
      },
    },
    '/api/health': {
      get: {
        tags: ['Discovery'],
        operationId: 'getHealth',
        summary: 'Check service health',
        responses: {
          '200': {
            description: 'The service is running.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['ok', 'service'],
                  properties: {
                    ok: { type: 'boolean', example: true },
                    service: { type: 'string' },
                    time: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      ErrorResponse: {
        type: 'object',
        required: ['error'],
        properties: { error: { type: 'string', description: 'Human-readable error message.' } },
      },
      AgentManifest: {
        type: 'object',
        required: ['schema_version', 'name_for_human', 'name_for_model', 'description', 'api', 'capabilities', 'endpoints'],
        properties: {
          schema_version: { type: 'string' },
          name_for_human: { type: 'string' },
          name_for_model: { type: 'string' },
          description: { type: 'string' },
          description_for_human: { type: 'string' },
          description_for_model: { type: 'string' },
          auth: {
            type: 'object',
            properties: { type: { type: 'string', example: 'none' } },
          },
          api: {
            type: 'object',
            properties: {
              type: { type: 'string', example: 'openapi' },
              url: { type: 'string' },
              is_user_authenticated: { type: 'boolean' },
            },
          },
          capabilities: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                method: { type: 'string' },
                path: { type: 'string' },
                description: { type: 'string' },
              },
            },
          },
          endpoints: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
        },
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          slug: { type: 'string' },
          name: { type: 'string' },
          icon: { type: 'string' },
          blurb: { type: 'string' },
        },
      },
      CommunityResource: {
        type: 'object',
        required: ['id', 'title', 'category', 'condition', 'location', 'description', 'contact', 'createdAt'],
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string', example: 'Low wooden study table' },
          category: { type: 'string', example: 'Furniture & woodwork' },
          condition: { type: 'string', example: 'Like new' },
          location: { type: 'string', example: 'District 7, Herat' },
          description: { type: 'string' },
          contact: { type: 'string', example: 'Ahmad Reshad · 0700 000 102' },
          imageUrl: { type: 'string', nullable: true, description: 'Optional photo URL or inline image data URL.' },
          createdAt: { type: 'string', description: 'Creation timestamp.' },
        },
      },
      CommunityResourceInput: {
        type: 'object',
        required: ['title', 'category', 'condition', 'location', 'description', 'contact'],
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 120, example: 'Reading lamp for a student' },
          category: { type: 'string', minLength: 2, maxLength: 60, example: 'Electronics' },
          condition: { type: 'string', minLength: 2, maxLength: 40, example: 'Good' },
          location: { type: 'string', minLength: 2, maxLength: 120, example: 'District 4, Herat' },
          description: { type: 'string', minLength: 5, maxLength: 1500, example: 'A small working desk lamp, free to a student.' },
          contact: { type: 'string', minLength: 3, maxLength: 160, example: 'Phone 0700 000 000 or WhatsApp' },
          imageUrl: { type: 'string', nullable: true, description: 'Optional http(s) URL or JPG/PNG/WebP data URL.' },
        },
      },
      CommunityResourceCreatedResponse: {
        type: 'object',
        required: ['ok', 'item', 'storage'],
        properties: {
          ok: { type: 'boolean', example: true },
          item: { $ref: '#/components/schemas/CommunityResource' },
          storage: { type: 'string', enum: ['postgres', 'local'] },
        },
      },
      CommunityResourcesResponse: {
        type: 'object',
        required: ['items', 'total', 'storage'],
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/CommunityResource' } },
          total: { type: 'integer', example: 4 },
          storage: { type: 'string', enum: ['postgres', 'local'] },
        },
      },
      ListingOwner: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
          role: { type: 'string' },
          verified: { type: 'boolean' },
          orgName: { type: 'string', nullable: true },
          district: { type: 'string', nullable: true },
        },
      },
      Listing: {
        type: 'object',
        required: ['id', 'title', 'category', 'condition', 'listingType', 'city', 'status', 'owner'],
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string', example: 'Warm wool coat' },
          description: { type: 'string' },
          categoryId: { type: 'integer', nullable: true },
          category: { type: 'string', nullable: true, description: 'Category slug.', example: 'textiles' },
          categoryName: { type: 'string', example: 'Clothing & textiles' },
          condition: { type: 'string', enum: ['new', 'good', 'fair', 'poor'] },
          conditionLabel: { type: 'string', example: 'Like new' },
          listingType: { type: 'string', enum: ['donation', 'exchange', 'sale', 'repair', 'recycle'] },
          listingTypeLabel: { type: 'string', example: 'Free donation' },
          price: { type: 'number', nullable: true, description: 'Price in AFN for sale listings; null otherwise.' },
          city: { type: 'string', example: 'Herat' },
          district: { type: 'string', nullable: true, example: 'District 4' },
          imageUrl: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['active', 'reserved', 'completed', 'removed'] },
          views: { type: 'integer' },
          favoriteCount: { type: 'integer' },
          aiLabel: { type: 'string', nullable: true },
          aiConfidence: { type: 'number', nullable: true },
          aiSummary: { type: 'string', nullable: true },
          createdAt: { type: 'string' },
          owner: { $ref: '#/components/schemas/ListingOwner' },
        },
      },
      ListingsResponse: {
        type: 'object',
        required: ['items', 'total', 'limit', 'offset'],
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/Listing' } },
          total: { type: 'integer', example: 22 },
          limit: { type: 'integer', example: 24 },
          offset: { type: 'integer', example: 0 },
        },
      },
      SecondLifeRequest: {
        type: 'object',
        required: ['prompt'],
        properties: {
          prompt: { type: 'string', minLength: 3, maxLength: 400, description: 'Description of the item to reinvent.', example: 'old wooden pallet from a workshop' },
          condition: { type: 'string', enum: ['new', 'good', 'fair', 'poor'], default: 'good', description: 'Current condition of the item.' },
        },
      },
      SecondLifeIdea: {
        type: 'object',
        required: ['title', 'desc', 'difficulty', 'time', 'tools', 'steps', 'safety'],
        properties: {
          title: { type: 'string', example: 'Turn it into a compact work desk' },
          desc: { type: 'string' },
          difficulty: { type: 'string', example: 'easy' },
          time: { type: 'string', example: '1-2 hours' },
          tools: { type: 'array', items: { type: 'string' } },
          steps: { type: 'array', items: { type: 'string' } },
          safety: { type: 'string' },
        },
      },
      SecondLifeResult: {
        type: 'object',
        required: ['engine', 'itemLabel', 'category', 'categoryName', 'confidence', 'materials', 'ideas', 'safety', 'note', 'estimate', 'conditionLabel'],
        properties: {
          engine: { type: 'string', example: 'resource-heuristics-v1' },
          itemLabel: { type: 'string' },
          category: { type: 'string' },
          categoryName: { type: 'string' },
          confidence: { type: 'number' },
          materials: { type: 'array', items: { type: 'string' } },
          ideas: { type: 'array', items: { $ref: '#/components/schemas/SecondLifeIdea' } },
          safety: { type: 'array', items: { type: 'string' } },
          note: { type: 'string' },
          estimate: {
            type: 'object',
            properties: {
              weightKg: { type: 'number' },
              co2Kg: { type: 'number' },
              currency: { type: 'string', example: 'AFN' },
            },
          },
          conditionLabel: { type: 'string' },
        },
      },
      SecondLifeResponse: {
        type: 'object',
        required: ['result'],
        properties: { result: { $ref: '#/components/schemas/SecondLifeResult' } },
      },
    },
  },
};

/** Paths that receive public CORS headers and OPTIONS preflight handling. */
export function isCorsPath(pathname) {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return p === '/api'
    || p.startsWith('/api/')
    || p === '/.well-known/ai-plugin.json'
    || p === '/openapi.json';
}

export function register(router) {
  router.get('/.well-known/ai-plugin.json', ({ req }) => buildAgentManifest(originFromReq(req)));
  router.get('/api/agent-info', ({ req }) => buildAgentManifest(originFromReq(req)));
  router.get('/openapi.json', () => openApiSpec);
}
