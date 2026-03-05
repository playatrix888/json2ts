# json2ts

A simple JSON to TypeScript interface generator CLI.

## Install

```bash
git clone <repo-url>
cd json2ts
```

No dependencies required!

## Usage

```bash
node index.js data.json
```

Or make it executable:

```bash
chmod +x index.js
./index.js data.json
```

### Example

Given `data.json`:

```json
{
  "name": "Alice",
  "age": 30,
  "active": true,
  "tags": ["admin", "user"],
  "profile": {
    "email": "alice@example.com",
    "verified": true
  }
}
```

Run:

```bash
node index.js data.json
```

Output:

```typescript
interface RootProfile {
  email: string;
  verified: boolean;
}

interface Root {
  name: string;
  age: number;
  active: boolean;
  tags: string[];
  profile: RootProfile;
}
```

## Features

- Infers types: `string`, `number`, `boolean`, `array`, `nested object`
- Generates nested interfaces automatically
- Zero dependencies
- Simple and focused

## License

MIT
