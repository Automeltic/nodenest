# NodeNest

A modern web platform that turns front-end design into a reusable, version-controlled ecosystem of micro-components powered by Node.js.

## Overview

NodeNest enables developers to create a component once, expose it through a lightweight JSON-based API, and publish it to the NodeNest registry. Any front-end stack—React, Vue, Angular, or vanilla HTML—can pull the component at runtime via a declarative import, automatically receiving updates, hot-reload, and built-in unit tests.

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Registry   │────▶│     CDN     │────▶│   Runtime   │
│  (API + DB)  │     │  (Cache)    │     │  (Loader)   │
└──────┬───────┘     └─────────────┘     └──────┬──────┘
       │                                        │
       ▼                                        ▼
┌─────────────┐                        ┌────────────────┐
│  Collab     │                        │  SDK Adapters  │
│  Editor     │                        │ R│V│A│Vanilla  │
└─────────────┘                        └────────────────┘
```

## Packages

| Package | Description |
|---------|-------------|
| `@nodenest/registry` | Component registry API server with full CRUD, versioning, search, and auth |
| `@nodenest/cli` | CLI tool for publishing, pulling, searching, and managing components |
| `@nodenest/cdn` | Fast content delivery network with versioned caching |
| `@nodenest/runtime` | Client-side component loader with hot-reload support |
| `@nodenest/sdk` | Framework adapters for React, Vue, Angular, and Vanilla JS |
| `@nodenest/editor` | Real-time collaborative editor with WebSocket support |

## Quick Start

### Prerequisites

- Node.js 20+
- MongoDB 7+ (or Docker)
- Redis 7+ (or Docker)

### 1. Clone and Install

```bash
git clone https://github.com/nodenest/nodenest.git
cd nodenest
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your settings
```

### 3. Start Services

Using Docker (recommended):
```bash
docker-compose up
```

Or manually:
```bash
# Terminal 1: Registry
npm run start:registry

# Terminal 2: CDN
npm run start:cdn

# Terminal 3: Editor
npm run start:editor
```

### 4. Register and Login

```bash
# Register via API
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"myuser","email":"user@example.com","password":"securepass123","displayName":"My User"}'

# Login
nodenest login
```

### 5. Create and Publish a Component

```bash
# Initialize a new component
nodenest init my-button
cd my-button

# Publish to registry
nodenest publish
```

### 6. Use in Your App

**React:**
```tsx
import { NodeNestComponent } from '@nodenest/sdk';

function App() {
  return (
    <NodeNestComponent
      owner="myuser"
      name="my-button"
      props={{ text: "Click me!", color: "#0070f3" }}
      hotReload={true}
    />
  );
}
```

**Vue:**
```vue
<script>
import { createVueAdapter } from '@nodenest/sdk';
export default {
  mounted() {
    const adapter = createVueAdapter({
      owner: 'myuser',
      name: 'my-button',
      props: { text: 'Click me!', color: '#42b883' },
    });
    adapter.mounted.call(this);
  }
};
</script>
```

**Angular:**
```typescript
import { AngularNodeNestDirective } from '@nodenest/sdk';

const directive = new AngularNodeNestDirective(element, {
  owner: 'myuser',
  name: 'my-button',
  props: { text: 'Click me!', color: '#dd0031' },
});
directive.ngOnInit();
```

**Vanilla JS:**
```javascript
import { createVanillaComponent } from '@nodenest/sdk';

const component = createVanillaComponent({
  owner: 'myuser',
  name: 'my-button',
  props: { text: 'Click me!', color: '#f5a623' },
});
component.mount(document.getElementById('container'));
```

## CLI Commands

```bash
nodenest init [directory]    # Initialize a new component project
nodenest login               # Login to the registry
nodenest publish [dir]       # Publish a component
nodenest pull <owner/name>   # Pull a component from registry
nodenest search [query]      # Search for components
nodenest version <ref>       # List component versions
nodenest info <ref>          # Show component details
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/me` - Update profile
- `POST /api/auth/rotate-key` - Rotate API key

### Components
- `POST /api/components` - Create component
- `GET /api/components` - List components
- `GET /api/components/:id` - Get component
- `PUT /api/components/:id` - Update component
- `DELETE /api/components/:id` - Delete component
- `POST /api/components/:id/versions` - Publish version
- `GET /api/components/:id/versions` - List versions
- `GET /api/components/:id/versions/:version` - Get version
- `POST /api/components/:id/download` - Record download

### Search
- `GET /api/search?q=...` - Full-text search
- `GET /api/search/popular` - Popular components
- `GET /api/search/frameworks` - Framework distribution

### Resolve
- `GET /api/resolve/:owner/:name` - Resolve component
- `GET /api/resolve/:owner/:name/:version` - Resolve specific version

### CDN
- `GET /:owner/:name` - Latest version bundle
- `GET /:owner/:name/:version` - Specific version bundle

## Features

- **Version Control**: Semantic versioning with full history
- **Multi-Framework**: React, Vue, Angular, Svelte, Solid, Vanilla
- **Hot Reload**: Automatic component updates without page refresh
- **Collaborative Editor**: Real-time multi-user editing via WebSocket
- **CDN Distribution**: Fast, cached content delivery
- **CI/CD Pipeline**: Automated testing and deployment
- **API Key Auth**: Token and API key authentication
- **Full-Text Search**: Search components by name, description, keywords
- **Download Tracking**: Monitor component popularity
- **Docker Support**: One-command infrastructure setup

## Testing

```bash
npm test
```

## License

MIT
