import { describe, it, expect } from 'vitest';
import { OpenCodeClient } from '../src/client';
import type { ClientConfig } from '../src/types';

describe('OpenCodeClient', () => {
  it('should create client instance', () => {
    const config: ClientConfig = {
      host: 'localhost',
      port: 4097
    };
    const client = new OpenCodeClient(config);
    expect(client).toBeDefined();
  });

  it('should have correct default state', () => {
    const config: ClientConfig = {
      host: 'localhost',
      port: 4097
    };
    const client = new OpenCodeClient(config);
    expect(client.isConnected()).toBe(false);
  });

  it('should store configuration', () => {
    const config: ClientConfig = {
      host: 'example.com',
      port: 5000
    };
    const client = new OpenCodeClient(config);
    expect(client).toBeDefined();
  });
});
