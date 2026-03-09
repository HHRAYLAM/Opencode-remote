/**
 * Process runner for OpenCode CLI
 * Manages spawning and communicating with OpenCode processes
 */

import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';

/**
 * Options for running OpenCode
 */
export interface RunOptions {
  /** Path to OpenCode binary or command */
  binary?: string;
  /** Working directory for the process */
  cwd?: string;
  /** Environment variables */
  env?: NodeJS.ProcessEnv;
  /** Arguments to pass to OpenCode */
  args?: string[];
  /** Whether to capture stdout */
  captureStdout?: boolean;
  /** Whether to capture stderr */
  captureStderr?: boolean;
}

/**
 * Result of a process run
 */
export interface RunResult {
  /** Exit code of the process */
  exitCode: number | null;
  /** Captured stdout content */
  stdout: string;
  /** Captured stderr content */
  stderr: string;
  /** Whether the process completed successfully (exit code 0) */
  success: boolean;
}

/**
 * Events emitted by OpenCodeRunner
 */
export interface RunnerEvents {
  'spawn': (process: ChildProcess) => void;
  'stdout': (data: string) => void;
  'stderr': (data: string) => void;
  'exit': (code: number | null, signal: NodeJS.Signals | null) => void;
  'error': (error: Error) => void;
}

/**
 * OpenCode process runner
 * Spawns and manages OpenCode CLI processes
 */
export class OpenCodeRunner extends EventEmitter {
  private process: ChildProcess | null = null;
  private defaultBinary: string;

  constructor(binary: string = 'opencode') {
    super();
    this.defaultBinary = binary;
  }

  /**
   * Get the default binary path
   */
  getBinary(): string {
    return this.defaultBinary;
  }

  /**
   * Set the default binary path
   */
  setBinary(binary: string): void {
    this.defaultBinary = binary;
  }

  /**
   * Spawn an OpenCode process
   * @param options Run options
   * @returns The spawned child process
   */
  spawn(options: RunOptions = {}): ChildProcess {
    const binary = options.binary || this.defaultBinary;
    const args = options.args || [];

    this.process = spawn(binary, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: process.platform === 'win32'
    });

    // Set up event handlers
    this.process.on('error', (error: Error) => {
      this.emit('error', error);
    });

    this.process.on('exit', (code, signal) => {
      this.emit('exit', code, signal);
      this.process = null;
    });

    if (options.captureStdout !== false && this.process.stdout) {
      this.process.stdout.on('data', (data: Buffer) => {
        this.emit('stdout', data.toString());
      });
    }

    if (options.captureStderr !== false && this.process.stderr) {
      this.process.stderr.on('data', (data: Buffer) => {
        this.emit('stderr', data.toString());
      });
    }

    this.emit('spawn', this.process);
    return this.process;
  }

  /**
   * Run OpenCode and wait for completion
   * @param options Run options
   * @returns Promise resolving to run result
   */
  async run(options: RunOptions = {}): Promise<RunResult> {
    return new Promise((resolve, reject) => {
      const stdout: string[] = [];
      const stderr: string[] = [];

      const process = this.spawn({
        ...options,
        captureStdout: true,
        captureStderr: true
      });

      process.on('error', (error: Error) => {
        reject(error);
      });

      process.stdout?.on('data', (data: Buffer) => {
        stdout.push(data.toString());
      });

      process.stderr?.on('data', (data: Buffer) => {
        stderr.push(data.toString());
      });

      process.on('exit', (code) => {
        resolve({
          exitCode: code,
          stdout: stdout.join(''),
          stderr: stderr.join(''),
          success: code === 0
        });
      });
    });
  }

  /**
   * Send input to the process stdin
   * @param data Data to send
   */
  write(data: string | Buffer): void {
    if (this.process?.stdin) {
      this.process.stdin.write(data);
    } else {
      throw new Error('No active process to write to');
    }
  }

  /**
   * Terminate the current process
   * @param signal Signal to send (default: SIGTERM)
   */
  kill(signal: NodeJS.Signals = 'SIGTERM'): void {
    if (this.process) {
      this.process.kill(signal);
      this.process = null;
    }
  }

  /**
   * Check if a process is currently running
   */
  isRunning(): boolean {
    return this.process !== null;
  }

  /**
   * Get the current process
   */
  getProcess(): ChildProcess | null {
    return this.process;
  }
}

/**
 * Default runner instance
 */
export const defaultRunner = new OpenCodeRunner();

/**
 * Convenience function to run OpenCode
 * @param args Arguments to pass
 * @param options Run options
 * @returns Run result
 */
export async function runOpenCode(
  args: string[] = [],
  options: Omit<RunOptions, 'args'> = {}
): Promise<RunResult> {
  return defaultRunner.run({ ...options, args });
}

/**
 * Check if OpenCode is available in PATH
 * @returns True if OpenCode is available
 */
export async function isOpenCodeAvailable(): Promise<boolean> {
  try {
    const runner = new OpenCodeRunner();
    const result = await runner.run({ args: ['--version'] });
    return result.success;
  } catch {
    return false;
  }
}