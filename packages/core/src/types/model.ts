/**
 * Model related type definitions
 */

/**
 * Model provider enumeration
 */
export type ModelProvider = 
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'meta'
  | 'mistral'
  | 'cohere'
  | 'local';

/**
 * Model capabilities interface
 */
export interface ModelCapabilities {
  /** Supports tool/function calling */
  tools: boolean;
  /** Supports vision/image input */
  vision: boolean;
  /** Supports JSON mode output */
  jsonMode: boolean;
  /** Maximum context window size in tokens */
  maxContextTokens: number;
  /** Maximum output tokens */
  maxOutputTokens: number;
}

/**
 * Model information interface
 */
export interface ModelInfo {
  /** Model identifier */
  id: string;
  /** Model display name */
  name: string;
  /** Model provider */
  provider: ModelProvider;
  /** Model version */
  version?: string;
  /** Model capabilities */
  capabilities: ModelCapabilities;
  /** Model description */
  description?: string;
  /** Whether the model is currently available */
  available: boolean;
}

/**
 * Model interface - represents a configured model instance
 */
export interface Model extends ModelInfo {
  /** Current model configuration */
  config: {
    /** Temperature for sampling */
    temperature?: number;
    /** Top-p sampling parameter */
    topP?: number;
    /** Top-k sampling parameter */
    topK?: number;
    /** Stop sequences */
    stopSequences?: string[];
  };
}
