import { registerAs } from '@nestjs/config';

interface GoogleAuthConfig {
  clientId: string | undefined;
  clientSecret: string | undefined;
  callbackURL: string | undefined;
}

export default registerAs(
  'googleAuth',
  (): GoogleAuthConfig => ({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL,
  }),
);
