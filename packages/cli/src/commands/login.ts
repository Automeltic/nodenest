import { Command } from 'commander';
import axios from 'axios';
import inquirer from 'inquirer';
import fs from 'fs';
import path from 'path';

const REGISTRY_URL = process.env.NODENEST_REGISTRY || 'http://localhost:4000';

export const loginCommand = new Command('login')
  .description('Login to NodeNest registry')
  .action(async () => {
    const answers = await inquirer.prompt([
      { type: 'input', name: 'email', message: 'Email:' },
      { type: 'password', name: 'password', message: 'Password:' },
    ]);

    try {
      const { data } = await axios.post(`${REGISTRY_URL}/api/auth/login`, {
        email: answers.email,
        password: answers.password,
      });

      const configDir = path.join(process.env.HOME || process.env.USERPROFILE || '/tmp', '.nodenest');
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }
      fs.writeFileSync(
        path.join(configDir, 'credentials.json'),
        JSON.stringify({ token: data.token, user: data.user }, null, 2)
      );

      console.log(`Logged in as ${data.user.displayName} (${data.user.email})`);
    } catch (err: any) {
      console.error('Login failed:', err.response?.data?.error || err.message);
    }
  });
