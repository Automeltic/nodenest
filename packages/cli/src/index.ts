import { Command } from 'commander';
import dotenv from 'dotenv';
import path from 'path';
import { publishCommand } from './commands/publish';
import { pullCommand } from './commands/pull';
import { searchCommand } from './commands/search';
import { versionCommand } from './commands/version';
import { loginCommand } from './commands/login';
import { initCommand } from './commands/init';
import { infoCommand } from './commands/info';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const program = new Command();

program
  .name('nodenest')
  .description('NodeNest CLI - Publish and manage micro-components')
  .version('1.0.0');

program.addCommand(initCommand);
program.addCommand(loginCommand);
program.addCommand(publishCommand);
program.addCommand(pullCommand);
program.addCommand(searchCommand);
program.addCommand(versionCommand);
program.addCommand(infoCommand);

program.parse(process.argv);
