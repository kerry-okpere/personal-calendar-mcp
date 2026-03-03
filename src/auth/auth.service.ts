import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type ITokenStore,
  Token,
  TOKEN_STORE,
} from './token-store/token-store.interface';
import { Auth } from 'googleapis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private oauth2Client: Auth.OAuth2Client;
  private readonly SCOPES = [
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/calendar.events',
  ];

  constructor(
    @Inject(TOKEN_STORE) private readonly tokenStore: ITokenStore,
    private configService: ConfigService,
  ) {
    this.oauth2Client = new Auth.OAuth2Client(
      this.configService.get('googleAuth.clientId'),
      this.configService.get('googleAuth.clientSecret'),
      this.configService.get('googleAuth.callbackURL'),
    );
  }

  generateAuthURL(): string {
    return this.oauth2Client.generateAuthUrl({
      // offline = tells Google to include a refresh_token in the response
      // Without this you only get an access_token that expires in 1 hour
      access_type: 'offline',
      // consent = always show the approval screen
      // This guarantees Google sends the refresh_token every time
      // Without this Google skips sending refresh_token on repeat auths
      prompt: 'consent',
      scope: this.SCOPES,
    });
  }

  async exchangeCodeForTokens(code: string) {
    this.logger.log('Exchanging authorization code for tokens');

    const { tokens } = await this.oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      this.logger.warn(
        'No refresh_token received - user may need to re-authorize',
      );
    }

    await this.tokenStore.save(tokens as Token);
    this.logger.log('Tokens saved successfully');

    this.oauth2Client.setCredentials(tokens);
  }

  // Used by the /auth/status route to check if a token exists
  async isAuthenticated(): Promise<boolean> {
    return this.tokenStore.exists();
  }

  // Only called internally when the access_token has expired
  // Uses the refresh_token to get a new access_token without user interaction
  private async refreshAccessToken() {
    this.logger.log('Refreshing access token using refresh token');

    const { credentials } = await this.oauth2Client.refreshAccessToken();

    console.log('new credentials:::::::', credentials);

    const existingTokens = await this.tokenStore.load();

    const newTokens = {
      ...existingTokens,
      ...credentials,
      refresh_token:
        credentials.refresh_token ?? existingTokens?.refresh_token ?? '',
    } as Token;

    await this.tokenStore.save(newTokens);
    this.oauth2Client.setCredentials(newTokens);
    this.logger.log('Access token refreshed and saved successfully');
  }

  // This is the method your CalendarService will call before every API request
  // It loads the token, checks if it is expired, refreshes if needed
  // and returns a ready-to-use authenticated client
  async getAuthenticatedClient(): Promise<Auth.OAuth2Client> {
    const tokens = await this.tokenStore.load();

    if (!tokens) {
      throw new Error('NOT_AUTHENTICATED: Visit /auth/google to authorize');
    }

    // Load the saved tokens into the client
    this.oauth2Client.setCredentials(tokens);

    // Add a 5 minute buffer before actual expiry
    // This prevents a token expiring mid-request
    const fiveMinutesFromNow = Date.now() + 5 * 60 * 1000;
    const isExpired = tokens.expiry_date! < fiveMinutesFromNow;

    if (isExpired) {
      this.logger.log('Token expired - refreshing silently');
      await this.refreshAccessToken();
    }

    return this.oauth2Client;
  }

  async revokeAccess(): Promise<void> {
    // This will refresh the access_token if expired before we try to revoke it
    await this.getAuthenticatedClient();

    const tokens = await this.tokenStore.load();
    const tokenToRevoke = tokens?.refresh_token ?? tokens?.access_token;

    if (tokenToRevoke) {
      // Tell Google to invalidate this token on their side
      await this.oauth2Client.revokeToken(tokenToRevoke);
    }
    // Remove token.json from disk
    await this.tokenStore.clear();
    this.logger.log('Access revoked and token cleared');
  }
}
