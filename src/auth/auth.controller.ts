import { Controller, Get, HttpStatus, Query, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('google')
  redirectToGoogle(@Res() res: Response) {
    const authUrl = this.authService.generateAuthURL();

    // 302 = temporary redirect, browser follows this URL automatically
    return res.redirect(HttpStatus.FOUND, authUrl);
  }

  @Get('google/callback')
  async handleCallback(
    @Query('code') code: string,
    @Query('error') error: string,
    @Res() res: Response,
  ) {
    // User clicked deny on the Google consent screen
    if (error) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        message: 'Authorization was denied',
        error,
      });
    }

    // Callback was hit but Google did not send a code
    // Should not normally happen but worth guarding
    if (!code) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        message: 'No authorization code received from Google',
      });
    }

    await this.authService.exchangeCodeForTokens(code);

    // TODO: redirect back to the frontend app or just send a success message

    return res.status(HttpStatus.OK).json({
      message: 'Authentication successful - token saved',
    });
  }

  // Your LangChain app can call this before using any calendar tools
  // to check whether auth is needed
  @Get('google/status')
  async getStatus() {
    const authenticated = await this.authService.isAuthenticated();

    return {
      authenticated,
      message: authenticated
        ? 'Authenticated and ready'
        : 'Not authenticated - visit /auth/google',
    };
  }

  // Clears token.json so you can test the entire flow from scratch
  @Get('google/revoke')
  async revokeAccess() {
    await this.authService.revokeAccess();
    return { message: 'Token revoked - visit /auth/google to re-authenticate' };
  }
}
