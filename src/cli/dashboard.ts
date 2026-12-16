import { spawn } from 'node:child_process';
import { createDashboardServer } from '../dashboard/server';

const DEFAULT_PORT = 4317;

function parseArgs(argv: string[]): { port: number; noOpen: boolean } {
  let portValue: string | undefined = process.env.DASHBOARD_PORT;
  let noOpen = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--port') {
      const next = argv[i + 1];
      if (!next) throw new Error('Missing value for --port');
      portValue = next;
      i += 1;
    } else if (arg === '--no-open') {
      noOpen = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (portValue === undefined || portValue === '') {
    return { port: DEFAULT_PORT, noOpen };
  }
  if (!/^\d+$/.test(portValue)) {
    throw new Error(`Invalid port: ${portValue}`);
  }
  const port = Number(portValue);
  if (port < 1 || port > 65535) {
    throw new Error(`Invalid port: ${portValue}`);
  }
  return { port, noOpen };
}

function openBrowser(url: string): void {
  const platform = process.platform;
  const [command, args] =
    platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(command, args, { stdio: 'ignore', windowsHide: true });
    child.on('error', () => {});
  } catch {
    // opening the browser is best effort
  }
}

function main(): void {
  let parsed: { port: number; noOpen: boolean };
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  const { port, noOpen } = parsed;
  const server = createDashboardServer();

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Pass --port <n> to choose another.`);
    } else {
      console.error(error.message);
    }
    process.exit(1);
  });

  server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${port}`;
    console.log(`Dashboard: ${url}`);
    if (!noOpen) openBrowser(url);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
