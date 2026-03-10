/**
 * Tests for Tool Types
 */

import { describe, it, expect } from 'vitest';
import type {
  JsonSchemaType,
  ToolParameter,
  ToolDefinition,
  Tool,
  ToolCall,
  ToolResultStatus,
  ToolResult
} from '../../src/types/tool';

describe('Tool Types', () => {
  describe('JsonSchemaType', () => {
    it('should create valid string schema', () => {
      const schema: JsonSchemaType = {
        type: 'string',
        description: 'A string value'
      };

      expect(schema.type).toBe('string');
      expect(schema.description).toBe('A string value');
    });

    it('should create valid number schema', () => {
      const schema: JsonSchemaType = {
        type: 'number',
        description: 'A number value'
      };

      expect(schema.type).toBe('number');
    });

    it('should create valid integer schema', () => {
      const schema: JsonSchemaType = {
        type: 'integer',
        description: 'An integer value'
      };

      expect(schema.type).toBe('integer');
    });

    it('should create valid boolean schema', () => {
      const schema: JsonSchemaType = {
        type: 'boolean'
      };

      expect(schema.type).toBe('boolean');
    });

    it('should create valid object schema with properties', () => {
      const schema: JsonSchemaType = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'integer' }
        },
        required: ['name']
      };

      expect(schema.type).toBe('object');
      expect(schema.properties).toBeDefined();
      expect(schema.required).toEqual(['name']);
    });

    it('should create valid array schema', () => {
      const schema: JsonSchemaType = {
        type: 'array',
        items: { type: 'string' }
      };

      expect(schema.type).toBe('array');
      expect(schema.items).toBeDefined();
    });

    it('should create valid null schema', () => {
      const schema: JsonSchemaType = {
        type: 'null'
      };

      expect(schema.type).toBe('null');
    });

    it('should support enum values', () => {
      const schema: JsonSchemaType = {
        type: 'string',
        enum: ['open', 'closed', 'pending']
      };

      expect(schema.enum).toEqual(['open', 'closed', 'pending']);
    });

    it('should support default values', () => {
      const schema: JsonSchemaType = {
        type: 'string',
        default: 'default-value'
      };

      expect(schema.default).toBe('default-value');
    });

    it('should support nested object schemas', () => {
      const schema: JsonSchemaType = {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' }
            }
          }
        }
      };

      expect(schema.type).toBe('object');
    });
  });

  describe('ToolParameter', () => {
    it('should create valid ToolParameter', () => {
      const param: ToolParameter = {
        name: 'filePath',
        type: { type: 'string', description: 'Path to the file' },
        required: true,
        description: 'The path to the file to read'
      };

      expect(param.name).toBe('filePath');
      expect(param.type.type).toBe('string');
      expect(param.required).toBe(true);
    });

    it('should support optional parameters', () => {
      const param: ToolParameter = {
        name: 'encoding',
        type: { type: 'string', enum: ['utf-8', 'ascii', 'binary'] },
        required: false,
        description: 'File encoding'
      };

      expect(param.required).toBe(false);
    });

    it('should support complex parameter types', () => {
      const param: ToolParameter = {
        name: 'options',
        type: {
          type: 'object',
          properties: {
            recursive: { type: 'boolean' },
            maxDepth: { type: 'integer' }
          }
        },
        required: false
      };

      expect(param.type.type).toBe('object');
    });
  });

  describe('ToolDefinition', () => {
    it('should create valid ToolDefinition', () => {
      const definition: ToolDefinition = {
        name: 'read_file',
        description: 'Read the contents of a file',
        parameters: {
          path: { type: 'string', description: 'File path' }
        },
        required: ['path']
      };

      expect(definition.name).toBe('read_file');
      expect(definition.description).toBe('Read the contents of a file');
      expect(definition.parameters).toBeDefined();
    });

    it('should support optional displayName', () => {
      const definition: ToolDefinition = {
        name: 'read_file',
        displayName: 'Read File',
        description: 'Read file contents',
        parameters: {}
      };

      expect(definition.displayName).toBe('Read File');
    });

    it('should support multiple parameters', () => {
      const definition: ToolDefinition = {
        name: 'write_file',
        description: 'Write content to a file',
        parameters: {
          path: { type: 'string' },
          content: { type: 'string' },
          encoding: { type: 'string' }
        },
        required: ['path', 'content']
      };

      expect(Object.keys(definition.parameters)).toHaveLength(3);
      expect(definition.required).toHaveLength(2);
    });

    it('should support empty parameters', () => {
      const definition: ToolDefinition = {
        name: 'ping',
        description: 'Ping the server',
        parameters: {}
      };

      expect(definition.parameters).toEqual({});
    });
  });

  describe('Tool', () => {
    it('should create valid Tool', () => {
      const tool: Tool = {
        name: 'execute_command',
        description: 'Execute a shell command',
        parameters: {
          command: { type: 'string', description: 'Command to execute' }
        },
        required: ['command'],
        enabled: true
      };

      expect(tool.name).toBe('execute_command');
      expect(tool.enabled).toBe(true);
    });

    it('should support optional category', () => {
      const tool: Tool = {
        name: 'read_file',
        category: 'file-operations',
        description: 'Read a file',
        parameters: {},
        enabled: true
      };

      expect(tool.category).toBe('file-operations');
    });

    it('should support disabled tool', () => {
      const tool: Tool = {
        name: 'dangerous_operation',
        description: 'A dangerous operation',
        parameters: {},
        enabled: false
      };

      expect(tool.enabled).toBe(false);
    });

    it('should support tool with complex parameters', () => {
      const tool: Tool = {
        name: 'search_files',
        description: 'Search for files matching a pattern',
        parameters: {
          pattern: { type: 'string' },
          options: {
            type: 'object',
            properties: {
              caseSensitive: { type: 'boolean' },
              maxResults: { type: 'integer' }
            }
          }
        },
        required: ['pattern'],
        enabled: true
      };

      expect(tool.parameters.options.type).toBe('object');
    });
  });

  describe('ToolCall', () => {
    it('should create valid ToolCall', () => {
      const call: ToolCall = {
        id: 'call-123',
        name: 'read_file',
        arguments: { path: '/test.txt' }
      };

      expect(call.id).toBe('call-123');
      expect(call.name).toBe('read_file');
      expect(call.arguments).toEqual({ path: '/test.txt' });
    });

    it('should support empty arguments', () => {
      const call: ToolCall = {
        id: 'call-456',
        name: 'ping',
        arguments: {}
      };

      expect(call.arguments).toEqual({});
    });

    it('should support complex arguments', () => {
      const call: ToolCall = {
        id: 'call-789',
        name: 'search',
        arguments: {
          query: 'test',
          options: {
            limit: 10,
            offset: 0
          }
        }
      };

      expect(call.arguments.query).toBe('test');
      expect(call.arguments.options).toBeDefined();
    });
  });

  describe('ToolResultStatus', () => {
    it('should accept success status', () => {
      const status: ToolResultStatus = 'success';
      expect(status).toBe('success');
    });

    it('should accept error status', () => {
      const status: ToolResultStatus = 'error';
      expect(status).toBe('error');
    });
  });

  describe('ToolResult', () => {
    it('should create successful ToolResult', () => {
      const result: ToolResult = {
        callId: 'call-123',
        name: 'read_file',
        status: 'success',
        output: 'File contents here'
      };

      expect(result.callId).toBe('call-123');
      expect(result.name).toBe('read_file');
      expect(result.status).toBe('success');
      expect(result.output).toBe('File contents here');
    });

    it('should create error ToolResult', () => {
      const result: ToolResult = {
        callId: 'call-456',
        name: 'read_file',
        status: 'error',
        error: 'File not found'
      };

      expect(result.status).toBe('error');
      expect(result.error).toBe('File not found');
    });

    it('should support complex output', () => {
      const result: ToolResult = {
        callId: 'call-789',
        name: 'list_files',
        status: 'success',
        output: {
          files: ['a.txt', 'b.txt', 'c.txt'],
          total: 3
        }
      };

      expect(result.output).toBeDefined();
    });

    it('should support array output', () => {
      const result: ToolResult = {
        callId: 'call-abc',
        name: 'get_tags',
        status: 'success',
        output: ['tag1', 'tag2', 'tag3']
      };

      expect(Array.isArray(result.output)).toBe(true);
    });

    it('should support null output', () => {
      const result: ToolResult = {
        callId: 'call-def',
        name: 'delete_file',
        status: 'success',
        output: null
      };

      expect(result.output).toBeNull();
    });

    it('should support undefined output on error', () => {
      const result: ToolResult = {
        callId: 'call-ghi',
        name: 'read_file',
        status: 'error',
        error: 'Permission denied'
      };

      expect(result.output).toBeUndefined();
    });
  });

  describe('Tool Workflow Scenarios', () => {
    it('should represent a complete tool call flow', () => {
      // Define tool
      const tool: Tool = {
        name: 'read_file',
        description: 'Read file contents',
        parameters: {
          path: { type: 'string', description: 'File path' }
        },
        required: ['path'],
        enabled: true
      };

      // Create call
      const call: ToolCall = {
        id: 'call-001',
        name: tool.name,
        arguments: { path: '/example.txt' }
      };

      // Return result
      const result: ToolResult = {
        callId: call.id,
        name: call.name,
        status: 'success',
        output: 'Hello, World!'
      };

      expect(result.callId).toBe(call.id);
      expect(result.name).toBe(call.name);
      expect(result.status).toBe('success');
    });

    it('should represent a failed tool call flow', () => {
      const call: ToolCall = {
        id: 'call-002',
        name: 'write_file',
        arguments: { path: '/readonly.txt', content: 'test' }
      };

      const result: ToolResult = {
        callId: call.id,
        name: call.name,
        status: 'error',
        error: 'Permission denied: file is read-only'
      };

      expect(result.status).toBe('error');
      expect(result.error).toBeDefined();
    });

    it('should represent multiple tools with categories', () => {
      const tools: Tool[] = [
        {
          name: 'read_file',
          category: 'file',
          description: 'Read a file',
          parameters: {},
          enabled: true
        },
        {
          name: 'write_file',
          category: 'file',
          description: 'Write a file',
          parameters: {},
          enabled: true
        },
        {
          name: 'execute_command',
          category: 'shell',
          description: 'Execute a command',
          parameters: {},
          enabled: false
        }
      ];

      const fileTools = tools.filter(t => t.category === 'file');
      const enabledTools = tools.filter(t => t.enabled);

      expect(fileTools).toHaveLength(2);
      expect(enabledTools).toHaveLength(2);
    });
  });
});