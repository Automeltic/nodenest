import fs from 'fs';
import path from 'path';

interface Credentials {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
    displayName: string;
    role: string;
    apiKey: string;
  };
}

export function getCredentials(): Credentials | null {
  const configDir = path.join(process.env.HOME || process.env.USERPROFILE || '/tmp', '.nodenest');
  const credPath = path.join(configDir, 'credentials.json');

  if (!fs.existsSync(credPath)) {
    return null;
  }

  try {
    return JSON.parse(fs.readFileSync(credPath, 'utf-8'));
  } catch {
    return null;
  }
}
