import { Inject, Injectable } from '@nestjs/common';
import {
  type ITokenStore,
  Token,
  TOKEN_STORE,
} from './token-store/token-store.interface';

@Injectable()
export class AuthService {
  constructor(@Inject(TOKEN_STORE) private readonly tokenStore: ITokenStore) {}

  saveToken(token: Token) {
    return this.tokenStore.save(token);
  }
}
