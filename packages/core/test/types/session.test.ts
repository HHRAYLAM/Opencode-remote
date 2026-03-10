/**
 * Tests for Session Types
 */

import { describe, it, expect } from 'vitest';
import type {
  SessionStatus,
  SessionState,
  SessionConfig,
  Session
} from '../../src/types/session';

describe('Session Types', () => {
  describe('SessionStatus', () => {
    it('should accept all valid status values', () => {
      const statuses: SessionStatus[] = ['idle', 'busy', 'error', 'closed'];
      expect(statuses).toHaveLength(4);
    });
  });

  describe('SessionState', () => {
    it('should create valid SessionState with required fields', () => {
      const state: SessionState = {
        status: 'idle'
      };

      expect(state.status).toBe('idle');
    });

    it('should support optional model', () => {
      const state: SessionState = {
        status: 'busy',
        model: 'gpt-4-turbo'
      };

      expect(state.model).toBe('gpt-4-turbo');
    });

    it('should support optional tools', () => {
      const state: SessionState = {
        status: 'busy',
        tools: ['read_file', 'write_file', 'execute_command']
      };

      expect(state.tools).toHaveLength(3);
    });

    it('should support error state with message', () => {
      const state: SessionState = {
        status: 'error',
        error: 'Connection lost'
      };

      expect(state.status).toBe('error');
      expect(state.error).toBe('Connection lost');
    });

    it('should support all status values', () => {
      const statusValues: SessionStatus[] = ['idle', 'busy', 'error', 'closed'];
      
      statusValues.forEach(status => {
        const state: SessionState = { status };
        expect(state.status).toBe(status);
      });
    });

    it('should support full state with all fields', () => {
      const state: SessionState = {
        status: 'busy',
        model: 'claude-3-opus',
        tools: ['tool1', 'tool2'],
        error: undefined
      };

      expect(state.status).toBe('busy');
      expect(state.model).toBe('claude-3-opus');
      expect(state.tools).toHaveLength(2);
    });
  });

  describe('SessionConfig', () => {
    it('should create empty config', () => {
      const config: SessionConfig = {};

      expect(config).toEqual({});
    });

    it('should support model selection', () => {
      const config: SessionConfig = {
        model: 'gpt-4-turbo'
      };

      expect(config.model).toBe('gpt-4-turbo');
    });

    it('should support system prompt', () => {
      const config: SessionConfig = {
        systemPrompt: 'You are a helpful coding assistant.'
      };

      expect(config.systemPrompt).toBe('You are a helpful coding assistant.');
    });

    it('should support max turns limit', () => {
      const config: SessionConfig = {
        maxTurns: 10
      };

      expect(config.maxTurns).toBe(10);
    });

    it('should support tools toggle', () => {
      const configWithTools: SessionConfig = {
        enableTools: true
      };

      const configWithoutTools: SessionConfig = {
        enableTools: false
      };

      expect(configWithTools.enableTools).toBe(true);
      expect(configWithoutTools.enableTools).toBe(false);
    });

    it('should support custom headers', () => {
      const config: SessionConfig = {
        headers: {
          'X-Custom-Header': 'value',
          'Authorization': 'Bearer token'
        }
      };

      expect(config.headers).toBeDefined();
      expect(config.headers!['X-Custom-Header']).toBe('value');
    });

    it('should support timeout configuration', () => {
      const config: SessionConfig = {
        timeout: 30000
      };

      expect(config.timeout).toBe(30000);
    });

    it('should support full configuration', () => {
      const config: SessionConfig = {
        model: 'claude-3-opus',
        systemPrompt: 'You are an AI assistant.',
        maxTurns: 50,
        enableTools: true,
        headers: {
          'X-Request-ID': '12345'
        },
        timeout: 60000
      };

      expect(config.model).toBe('claude-3-opus');
      expect(config.systemPrompt).toBe('You are an AI assistant.');
      expect(config.maxTurns).toBe(50);
      expect(config.enableTools).toBe(true);
      expect(config.timeout).toBe(60000);
    });
  });

  describe('Session', () => {
    it('should create valid Session with required fields', () => {
      const now = new Date();
      const session: Session = {
        id: 'session-123',
        config: {},
        state: { status: 'idle' },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.id).toBe('session-123');
      expect(session.config).toEqual({});
      expect(session.state.status).toBe('idle');
      expect(session.createdAt).toBe(now);
      expect(session.lastActivityAt).toBe(now);
    });

    it('should support session with model configuration', () => {
      const now = new Date();
      const session: Session = {
        id: 'session-456',
        config: {
          model: 'gpt-4-turbo',
          systemPrompt: 'Be helpful',
          enableTools: true
        },
        state: {
          status: 'busy',
          model: 'gpt-4-turbo',
          tools: ['read', 'write']
        },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.config.model).toBe('gpt-4-turbo');
      expect(session.state.model).toBe('gpt-4-turbo');
    });

    it('should track session activity', () => {
      const created = new Date('2024-01-01T10:00:00Z');
      const lastActivity = new Date('2024-01-01T10:30:00Z');
      
      const session: Session = {
        id: 'session-789',
        config: {},
        state: { status: 'idle' },
        createdAt: created,
        lastActivityAt: lastActivity
      };

      expect(session.createdAt).toEqual(created);
      expect(session.lastActivityAt).toEqual(lastActivity);
      expect(session.lastActivityAt.getTime()).toBeGreaterThan(session.createdAt.getTime());
    });

    it('should support error session', () => {
      const now = new Date();
      const session: Session = {
        id: 'error-session',
        config: { model: 'invalid-model' },
        state: {
          status: 'error',
          error: 'Model not found'
        },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.state.status).toBe('error');
      expect(session.state.error).toBe('Model not found');
    });

    it('should support closed session', () => {
      const created = new Date('2024-01-01T10:00:00Z');
      const closed = new Date('2024-01-01T11:00:00Z');
      
      const session: Session = {
        id: 'closed-session',
        config: {},
        state: { status: 'closed' },
        createdAt: created,
        lastActivityAt: closed
      };

      expect(session.state.status).toBe('closed');
    });

    it('should support busy session with tools', () => {
      const now = new Date();
      const session: Session = {
        id: 'busy-session',
        config: {
          model: 'claude-3-opus',
          enableTools: true
        },
        state: {
          status: 'busy',
          model: 'claude-3-opus',
          tools: ['read_file', 'write_file', 'execute']
        },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.state.status).toBe('busy');
      expect(session.state.tools).toHaveLength(3);
    });
  });

  describe('Session Lifecycle Scenarios', () => {
    it('should represent a new idle session', () => {
      const now = new Date();
      const session: Session = {
        id: 'new-session',
        config: {
          model: 'gpt-4-turbo'
        },
        state: { status: 'idle' },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.state.status).toBe('idle');
      expect(session.state.model).toBeUndefined();
      expect(session.state.tools).toBeUndefined();
    });

    it('should represent an active session', () => {
      const created = new Date(Date.now() - 3600000); // 1 hour ago
      const lastActivity = new Date();
      
      const session: Session = {
        id: 'active-session',
        config: {
          model: 'gpt-4-turbo',
          enableTools: true,
          maxTurns: 100
        },
        state: {
          status: 'busy',
          model: 'gpt-4-turbo',
          tools: ['read', 'write', 'execute']
        },
        createdAt: created,
        lastActivityAt: lastActivity
      };

      expect(session.state.status).toBe('busy');
    });

    it('should represent a session with custom headers', () => {
      const now = new Date();
      const session: Session = {
        id: 'custom-header-session',
        config: {
          headers: {
            'X-API-Key': 'secret-key',
            'X-User-ID': 'user-123'
          }
        },
        state: { status: 'idle' },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.config.headers).toBeDefined();
    });

    it('should represent a timed-out session', () => {
      const now = new Date();
      const session: Session = {
        id: 'timeout-session',
        config: {
          timeout: 5000
        },
        state: {
          status: 'error',
          error: 'Request timed out'
        },
        createdAt: now,
        lastActivityAt: now
      };

      expect(session.state.status).toBe('error');
      expect(session.config.timeout).toBe(5000);
    });
  });
});