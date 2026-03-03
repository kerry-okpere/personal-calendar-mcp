// This is the contract that both FileTokenStore and RedisTokenStore (later) must follow
// Your AuthService will only ever talk to this interface, never the implementation directly
// This is what makes swapping File → Redis painless later
export interface Token {
  scope?: string;
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expiry_date?: number;
  refresh_token_expires_in?: number;
}

export interface ITokenStore {
  save(tokens: Token): Promise<void>;
  load(): Promise<Token | null>;
  clear(): Promise<void>;
  exists(): Promise<boolean>;
}

// This is the injection token NestJS uses to resolve the correct implementation
// Think of it as the "name" NestJS uses to find the right class in its container
export const TOKEN_STORE = 'TOKEN_STORE';
