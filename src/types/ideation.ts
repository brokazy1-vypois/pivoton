export type IdeationMessageRole = "user" | "assistant";

export type IdeationPricingModel = "free" | "freemium" | "pay-as-you-go" | "monthly";

export interface IdeationApiEnvVar {
  key: string;
  label: string;
  placeholder?: string;
  secret?: boolean;
}

export interface IdeationApiDefinition {
  id: string;
  name: string;
  provider: string;
  description: string;
  pricingModel: IdeationPricingModel;
  pricingLabel: string;
  logoEmoji: string;
  signupUrl: string;
  envVars: IdeationApiEnvVar[];
  keywords: string[];
}

export interface IdeationMessage {
  id: string;
  role: IdeationMessageRole;
  content: string;
  timestamp: number;
  recommendedApiIds?: string[];
  /** When true, never render API credential cards for this message */
  skipApiCards?: boolean;
}

<<<<<<< HEAD
export type IdeationGenerationSource = "v0" | "gemini" | "local_scaffold";
=======
export type IdeationGenerationSource = "gemini" | "local_scaffold";
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2

export interface IdeationAgentResponse {
  assistantReply: string;
  htmlPreview: string;
  recommendedApiIds: string[];
  generationSource?: IdeationGenerationSource;
  generationWarning?: string;
<<<<<<< HEAD
  /** v0 Platform chat id — pass back on iterative modifications */
  v0ChatId?: string;
  /** Same-origin proxy path for v0 live preview iframe */
  v0PreviewProxyPath?: string;
  codeBundle?: IdeationCodeBundle;
}

export interface V0IdeationGenerateRequest {
  prompt: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  envVars?: Record<string, string>;
  activeEnvKeys?: string[];
  mode?: IdeationChatMode;
  originalPrompt?: string;
  isApiConnected?: boolean;
  connectedApiIds?: string[];
}

export interface V0IdeationModifyRequest extends V0IdeationGenerateRequest {
  chatId: string;
}

export interface V0PlatformStatus {
  v0Configured: boolean;
  vercelTokenConfigured: boolean;
  message: string;
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
}

export type IdeationChatMode = "chat" | "wire_keys";

export interface IdeationChatRequest {
  prompt: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  activeEnvKeys: string[];
  envVars?: Record<string, string>;
  geminiApiKey?: string;
  mode?: IdeationChatMode;
  originalPrompt?: string;
  isApiConnected?: boolean;
  connectedApiIds?: string[];
<<<<<<< HEAD
  v0ChatId?: string;
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
}

export type IdeationPrototypeStatus = "draft" | "published";
export type IdeationMonetizationTier = "free" | "active";

export interface IdeationCodeBundle {
  format: "html" | "react";
  entry: string;
  files: Record<string, string>;
}

export interface IdeationPrototype {
  id: string;
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  title: string;
  description: string;
  html_preview: string;
  code_bundle: IdeationCodeBundle;
  env_vars: Record<string, string>;
  status: IdeationPrototypeStatus;
  monetization_tier: IdeationMonetizationTier;
  recommended_api_ids: string[];
  messages: IdeationMessage[];
  is_published: boolean;
  published_at: string | null;
  rating_sum: number;
  rating_count: number;
  created_at: string;
  updated_at: string;
}

export interface IdeationComment {
  id: string;
  prototype_id: string;
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  content: string;
  created_at: string;
}

export interface IdeationRating {
  id: string;
  prototype_id: string;
  user_id: string;
  rating: number;
  created_at: string;
}

export interface SaveIdeationPrototypeInput {
  id?: string;
  user_id: string;
  author_name: string;
  author_avatar?: string | null;
  title: string;
  description: string;
  html_preview: string;
  code_bundle?: IdeationCodeBundle;
  env_vars?: Record<string, string>;
  status?: IdeationPrototypeStatus;
  monetization_tier?: IdeationMonetizationTier;
  recommended_api_ids: string[];
  messages: IdeationMessage[];
}

export interface PublishIdeationPrototypeInput {
  id: string;
  title: string;
  description: string;
  code_bundle?: IdeationCodeBundle;
  env_vars?: Record<string, string>;
  monetization_tier?: IdeationMonetizationTier;
}
