import EventEmitter, { once } from 'node:events';
import * as readline from 'node:readline/promises';

const emitter = new EventEmitter();

/**
 * We intentionally will not close this interface to keep stdin open for the lifetime of the
 * application.
 */
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ExitEvents = ['SIGINT', 'SIGTERM', 'SIGHUP', 'close', 'disconnect'] as const;

ExitEvents.forEach((event) => {
  rl.on(event, () => {
    emitter.emit('exit', 0);
  });

  process.on(event, () => {
    emitter.emit('exit', 0);
  });
});

process.on('message', (msg) => {
  console.log(`Received message: ${msg}`);

  if (msg === 'writer:exit') {
    emitter.emit('exit', 0);
  }
});

async function main(): Promise<void> {
  try {
    await once(emitter, 'exit');

    await new Promise((res) => setTimeout(res, 2 * 1000));

    if (!process.send?.('writer:closed')) {
      console.error('Failed to send writer:closed message to parent process');
    }
  } catch (err) {
    console.error(
      `Failed to start servers: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }
}

main().catch((err) => {
  console.error(`Error in main: ${err instanceof Error ? err.message : 'Unknown error'}`);
});
