import { execSync, spawn } from 'child_process';

const PORT = 3000;

// Build first if .next/standalone doesn't exist
try {
  const fs = require('fs');
  if (!fs.existsSync('.next/standalone/server.js')) {
    console.log('Building Next.js...');
    execSync('npx next build', { stdio: 'inherit', cwd: '/home/z/my-project' });
  }
} catch {
  console.log('Build check skipped');
}

// Spawn the standalone server
const server = spawn('bun', ['.next/standalone/server.js'], {
  cwd: '/home/z/my-project',
  stdio: 'inherit',
  env: { ...process.env, PORT: String(PORT) },
});

server.on('error', (err) => {
  console.error('Failed to start server:', err);
});

server.on('exit', (code) => {
  console.log(`Server exited with code ${code}, restarting in 2s...`);
  setTimeout(() => {
    const newServer = spawn('bun', ['.next/standalone/server.js'], {
      cwd: '/home/z/my-project',
      stdio: 'inherit',
      env: { ...process.env, PORT: String(PORT) },
    });
    newServer.on('error', (err) => console.error('Restart failed:', err));
  }, 2000);
});

process.on('SIGTERM', () => {
  server.kill('SIGTERM');
  process.exit(0);
});

process.on('SIGINT', () => {
  server.kill('SIGINT');
  process.exit(0);
});
