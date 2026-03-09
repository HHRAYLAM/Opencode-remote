/**
 * Tests for Model Types
 */

import { describe, it, expect } from 'vitest';
import type {
  ModelProvider,
  ModelCapabilities,
  ModelInfo,
  Model
} from '../../src/types/model';

describe('Model Types', () => {
  describe('ModelProvider', () => {
    it('should accept all valid providers', () => {
      const providers: ModelProvider[] = [
        'openai',
        'anthropic',
        'google',
        'meta',
        'mistral',
        'cohere',
        'local'
      ];

      expect(providers).toHaveLength(7);
    });
  });

  describe('ModelCapabilities', () => {
    it('should create valid ModelCapabilities', () => {
      const capabilities: ModelCapabilities = {
        tools: true,
        vision: true,
        jsonMode: true,
        maxContextTokens: 128000,
        maxOutputTokens: 4096
      };

      expect(capabilities.tools).toBe(true);
      expect(capabilities.vision).toBe(true);
      expect(capabilities.jsonMode).toBe(true);
      expect(capabilities.maxContextTokens).toBe(128000);
      expect(capabilities.maxOutputTokens).toBe(4096);
    });

    it('should support models without tools', () => {
      const capabilities: ModelCapabilities = {
        tools: false,
        vision: false,
        jsonMode: false,
        maxContextTokens: 8192,
        maxOutputTokens: 1024
      };

      expect(capabilities.tools).toBe(false);
      expect(capabilities.vision).toBe(false);
    });

    it('should support various context window sizes', () => {
      const contextSizes = [4096, 8192, 32768, 128000, 200000];
      
      contextSizes.forEach(size => {
        const capabilities: ModelCapabilities = {
          tools: true,
          vision: false,
          jsonMode: true,
          maxContextTokens: size,
          maxOutputTokens: 4096
        };
        expect(capabilities.maxContextTokens).toBe(size);
      });
    });
  });

  describe('ModelInfo', () => {
    it('should create valid ModelInfo', () => {
      const modelInfo: ModelInfo = {
        id: 'gpt-4-turbo',
        name: 'GPT-4 Turbo',
        provider: 'openai',
        capabilities: {
          tools: true,
          vision: true,
          jsonMode: true,
          maxContextTokens: 128000,
          maxOutputTokens: 4096
        },
        available: true
      };

      expect(modelInfo.id).toBe('gpt-4-turbo');
      expect(modelInfo.name).toBe('GPT-4 Turbo');
      expect(modelInfo.provider).toBe('openai');
      expect(modelInfo.available).toBe(true);
    });

    it('should support optional version', () => {
      const modelInfo: ModelInfo = {
        id: 'claude-3-opus',
        name: 'Claude 3 Opus',
        provider: 'anthropic',
        version: '20240229',
        capabilities: {
          tools: true,
          vision: true,
          jsonMode: true,
          maxContextTokens: 200000,
          maxOutputTokens: 4096
        },
        available: true
      };

      expect(modelInfo.version).toBe('20240229');
    });

    it('should support optional description', () => {
      const modelInfo: ModelInfo = {
        id: 'gemini-pro',
        name: 'Gemini Pro',
        provider: 'google',
        description: 'Google\'s most capable AI model',
        capabilities: {
          tools: true,
          vision: true,
          jsonMode: true,
          maxContextTokens: 32000,
          maxOutputTokens: 2048
        },
        available: true
      };

      expect(modelInfo.description).toBe('Google\'s most capable AI model');
    });

    it('should support unavailable models', () => {
      const modelInfo: ModelInfo = {
        id: 'deprecated-model',
        name: 'Deprecated Model',
        provider: 'openai',
        capabilities: {
          tools: false,
          vision: false,
          jsonMode: false,
          maxContextTokens: 4096,
          maxOutputTokens: 1024
        },
        available: false
      };

      expect(modelInfo.available).toBe(false);
    });

    it('should support all providers', () => {
      const providers: ModelProvider[] = ['openai', 'anthropic', 'google', 'meta', 'mistral', 'cohere', 'local'];
      
      providers.forEach(provider => {
        const modelInfo: ModelInfo = {
          id: `${provider}-model`,
          name: `${provider} Model`,
          provider,
          capabilities: {
            tools: true,
            vision: false,
            jsonMode: true,
            maxContextTokens: 8192,
            maxOutputTokens: 1024
          },
          available: true
        };
        expect(modelInfo.provider).toBe(provider);
      });
    });
  });

  describe('Model', () => {
    it('should create valid Model with config', () => {
      const model: Model = {
        id: 'gpt-4-turbo',
        name: 'GPT-4 Turbo',
        provider: 'openai',
        capabilities: {
          tools: true,
          vision: true,
          jsonMode: true,
          maxContextTokens: 128000,
          maxOutputTokens: 4096
        },
        available: true,
        config: {
          temperature: 0.7,
          topP: 0.9,
          topK: 40,
          stopSequences: ['\n\n']
        }
      };

      expect(model.config.temperature).toBe(0.7);
      expect(model.config.topP).toBe(0.9);
      expect(model.config.topK).toBe(40);
      expect(model.config.stopSequences).toEqual(['\n\n']);
    });

    it('should support empty config', () => {
      const model: Model = {
        id: 'simple-model',
        name: 'Simple Model',
        provider: 'local',
        capabilities: {
          tools: false,
          vision: false,
          jsonMode: false,
          maxContextTokens: 2048,
          maxOutputTokens: 512
        },
        available: true,
        config: {}
      };

      expect(model.config).toEqual({});
    });

    it('should support partial config', () => {
      const model: Model = {
        id: 'partial-config-model',
        name: 'Partial Config Model',
        provider: 'openai',
        capabilities: {
          tools: true,
          vision: false,
          jsonMode: true,
          maxContextTokens: 8192,
          maxOutputTokens: 1024
        },
        available: true,
        config: {
          temperature: 0.5
        }
      };

      expect(model.config.temperature).toBe(0.5);
      expect(model.config.topP).toBeUndefined();
      expect(model.config.topK).toBeUndefined();
    });

    it('should validate temperature range conceptually', () => {
      const temperatures = [0, 0.5, 1.0, 1.5, 2.0];
      
      temperatures.forEach(temp => {
        const model: Model = {
          id: 'temp-test',
          name: 'Temperature Test',
          provider: 'openai',
          capabilities: {
            tools: false,
            vision: false,
            jsonMode: false,
            maxContextTokens: 4096,
            maxOutputTokens: 1024
          },
          available: true,
          config: {
            temperature: temp
          }
        };
        expect(model.config.temperature).toBe(temp);
      });
    });

    it('should support multiple stop sequences', () => {
      const model: Model = {
        id: 'stop-seq-model',
        name: 'Stop Sequence Model',
        provider: 'anthropic',
        capabilities: {
          tools: true,
          vision: true,
          jsonMode: true,
          maxContextTokens: 100000,
          maxOutputTokens: 4096
        },
        available: true,
        config: {
          stopSequences: ['\n\n\n', 'Human:', 'Assistant:']
        }
      };

      expect(model.config.stopSequences).toHaveLength(3);
    });
  });

  describe('Model Configuration Scenarios', () => {
    it('should create a creative writing model config', () => {
      const creativeModel: Model = {
        id: 'creative-model',
        name: 'Creative Writing Model',
        provider: 'openai',
        capabilities: {
          tools: false,
          vision: false,
          jsonMode: false,
          maxContextTokens: 8192,
          maxOutputTokens: 2048
        },
        available: true,
        config: {
          temperature: 1.2,
          topP: 0.95
        }
      };

      expect(creativeModel.config.temperature).toBeGreaterThan(1);
    });

    it('should create a deterministic model config', () => {
      const deterministicModel: Model = {
        id: 'deterministic-model',
        name: 'Deterministic Model',
        provider: 'openai',
        capabilities: {
          tools: true,
          vision: false,
          jsonMode: true,
          maxContextTokens: 4096,
          maxOutputTokens: 1024
        },
        available: true,
        config: {
          temperature: 0
        }
      };

      expect(deterministicModel.config.temperature).toBe(0);
    });

    it('should create a local model config', () => {
      const localModel: Model = {
        id: 'llama-2-7b',
        name: 'Llama 2 7B',
        provider: 'local',
        version: 'v2',
        capabilities: {
          tools: false,
          vision: false,
          jsonMode: false,
          maxContextTokens: 4096,
          maxOutputTokens: 1024
        },
        available: true,
        config: {
          temperature: 0.8,
          topK: 40,
          topP: 0.9
        }
      };

      expect(localModel.provider).toBe('local');
      expect(localModel.config.topK).toBeDefined();
    });
  });
});