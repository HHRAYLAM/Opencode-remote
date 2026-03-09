#!/usr/bin/env node

/**
 * @opencode/remote-cli
 * CLI wrapper for OpenCode Remote SDK
 */

import { Command } from 'commander';
import { OpenCodeRunner, runOpenCode, isOpenCodeAvailable } from './runner.js';

// Package version
const VERSION = '0.0.0';

// Create CLI program
const program = new Command();

program
  .name('opencode-remote')
  .description('CLI wrapper for OpenCode Remote SDK')
  .version(VERSION);

/**
 * Start command - Start an OpenCode process
 */
program
  .command('start')
  .description('Start an OpenCode process')
  .option('-b, --binary <path>', 'Path to OpenCode binary', 'opencode')
  .option('-c, --cwd <directory>', 'Working directory')
  .option('--no-stdout', 'Do not capture stdout')
  .option('--no-stderr', 'Do not capture stderr')
  .argument('[args...]', 'Additional arguments to pass to OpenCode')
  .action(async (args: string[], options: {
    binary: string;
    cwd?: string;
    stdout: boolean;
    stderr: boolean;
  }) => {
    console.log(`Starting OpenCode with binary: ${options.binary}`);
    
    const runner = new OpenCodeRunner(options.binary);
    
    // Set up event handlers
    runner.on('spawn', (process) => {
      console.log(`Process started with PID: ${process.pid}`);
    });
    
    runner.on('stdout', (data) => {
      if (options.stdout) {
        process.stdout.write(data);
      }
    });
    
    runner.on('stderr', (data) => {
      if (options.stderr) {
        process.stderr.write(data);
      }
    });
    
    runner.on('error', (error) => {
      console.error(`Process error: ${error.message}`);
      process.exit(1);
    });
    
    runner.on('exit', (code, signal) => {
      if (signal) {
        console.log(`Process terminated by signal: ${signal}`);
      } else {
        console.log(`Process exited with code: ${code}`);
      }
    });
    
    // Spawn the process
    runner.spawn({
      binary: options.binary,
      cwd: options.cwd,
      args,
      captureStdout: options.stdout,
      captureStderr: options.stderr
    });
  });

/**
 * Run command - Run OpenCode and wait for completion
 */
program
  .command('run')
  .description('Run OpenCode and wait for completion')
  .option('-b, --binary <path>', 'Path to OpenCode binary', 'opencode')
  .option('-c, --cwd <directory>', 'Working directory')
  .argument('[args...]', 'Arguments to pass to OpenCode')
  .action(async (args: string[], options: {
    binary: string;
    cwd?: string;
  }) => {
    try {
      const result = await runOpenCode(args, {
        binary: options.binary,
        cwd: options.cwd
      });
      
      if (result.stdout) {
        process.stdout.write(result.stdout);
      }
      
      if (result.stderr) {
        process.stderr.write(result.stderr);
      }
      
      process.exit(result.exitCode ?? 1);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error running OpenCode: ${message}`);
      process.exit(1);
    }
  });

/**
 * Check command - Check if OpenCode is available
 */
program
  .command('check')
  .description('Check if OpenCode is available in PATH')
  .option('-b, --binary <path>', 'Path to OpenCode binary', 'opencode')
  .action(async (_options: { binary: string }) => {
    const available = await isOpenCodeAvailable();
    
    if (available) {
      console.log('✓ OpenCode is available');
      process.exit(0);
    } else {
      console.log('✗ OpenCode is not available');
      process.exit(1);
    }
  });

/**
 * Version command - Show detailed version information
 */
program
  .command('version')
  .description('Show version information')
  .option('-b, --binary <path>', 'Path to OpenCode binary', 'opencode')
  .action(async (options: { binary: string }) => {
    console.log(`@opencode/remote-cli v${VERSION}`);
    
    try {
      const result = await runOpenCode(['--version'], {
        binary: options.binary
      });
      
      if (result.success && result.stdout) {
        console.log(`OpenCode: ${result.stdout.trim()}`);
      }
    } catch (error) {
      console.log('OpenCode: not available');
    }
  });

// Export for programmatic use
export { OpenCodeRunner, runOpenCode, isOpenCodeAvailable, VERSION };
export type { RunOptions, RunResult, RunnerEvents } from './runner.js';

// Export WebSocket module
export * from './websocket/index.js';
// Run CLI if executed directly
program.parse();

export default program;