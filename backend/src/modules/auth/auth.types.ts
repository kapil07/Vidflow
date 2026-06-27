export interface User {
  id:           string;
  email:        string;
  displayName:  string;
  avatarUrl:    string | null;
  storageUsed:  bigint;
  storageLimit: bigint;
  isVerified:   boolean;
  createdAt:    Date;
  updatedAt:    Date;
}

// What repository returns internally — includes passwordHash
// This NEVER leaves the auth module (never sent to client)
export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface RefreshToken {
  id:         string;
  userId:     string;
  tokenHash:  string;
  deviceInfo: Record<string, unknown> | null;
  expiresAt:  Date;
  revokedAt:  Date | null;
  createdAt:  Date;
}

export interface TokenPair {
  accessToken:  string;
  refreshToken: string;
}

export interface AuthResult {
  user:   User;
  tokens: TokenPair;
}

// Input shapes for repository methods
export interface CreateUserData {
  email:        string;
  passwordHash: string;
  displayName:  string;
}

export interface CreateRefreshTokenData {
  userId:      string;
  tokenHash:   string;
  expiresAt:   Date;
  deviceInfo?: Record<string, unknown>;
}
