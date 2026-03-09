/**
 * Tool related type definitions
 */

/**
 * JSON Schema type for tool parameters
 */
export interface JsonSchemaType {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array' | 'null';
  description?: string;
  enum?: unknown[];
  properties?: Record<string, JsonSchemaType>;
  items?: JsonSchemaType;
  required?: string[];
  default?: unknown;
}

/**
 * Tool parameter definition
 */
export interface ToolParameter {
  /** Parameter name */
  name: string;
  /** Parameter type */
  type: JsonSchemaType;
  /** Whether parameter is required */
  required: boolean;
  /** Parameter description */
  description?: string;
}

/**
 * Tool definition interface
 */
export interface ToolDefinition {
  /** Unique tool identifier */
  name: string;
  /** Tool display name */
  displayName?: string;
  /** Tool description */
  description: string;
  /** Tool parameters schema */
  parameters: Record<string, JsonSchemaType>;
  /** Required parameters */
  required?: string[];
}

/**
 * Tool interface - represents a registered tool
 */
export interface Tool extends ToolDefinition {
  /** Tool category/group */
  category?: string;
  /** Whether tool is enabled */
  enabled: boolean;
}

/**
 * Tool call interface - represents a tool invocation request
 */
export interface ToolCall {
  /** Unique call identifier */
  id: string;
  /** Tool name to call */
  name: string;
  /** Tool arguments */
  arguments: Record<string, unknown>;
}

/**
 * Tool result status
 */
export type ToolResultStatus = 'success' | 'error';

/**
 * Tool result interface - represents a tool execution result
 */
export interface ToolResult {
  /** Tool call identifier */
  callId: string;
  /** Tool name */
  name: string;
  /** Result status */
  status: ToolResultStatus;
  /** Tool output */
  output?: unknown;
  /** Error message if status is 'error' */
  error?: string;
}
